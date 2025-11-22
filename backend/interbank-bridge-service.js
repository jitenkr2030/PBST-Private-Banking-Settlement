/**
 * PBST Inter-Bank Settlement Bridge Service
 * 
 * Orchestrates inter-bank settlements using Hyperledger Fabric
 * Features: Atomic swaps, ISO 20022 messaging, Settlement coordination
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const path = require('path');
const fs = require('fs');
const ISO20022Handler = require('./iso20022-handler');
const logger = require('./utils/logger');

class InterbankBridgeService {
    constructor() {
        this.gateway = null;
        this.contract = null;
        this.wallet = null;
        this.iso20022Handler = new ISO20022Handler();
        this.config = {
            channelName: process.env.FABRIC_CHANNEL || 'interbank-channel',
            chaincodeName: process.env.FABRIC_CHAINCODE || 'interbank-bridge',
            connectionProfile: process.env.FABRIC_CONNECTION_PROFILE || './connection-profile.json',
            walletPath: process.env.FABRIC_WALLET_PATH || './wallet',
            orgMSPID: process.env.FABRIC_ORG_MSPID || 'Org1MSP',
            caURL: process.env.FABRIC_CA_URL || 'https://localhost:7054'
        };
    }

    // ==================== INITIALIZATION ====================

    /**
     * Initialize Fabric connection
     */
    async initialize(userId = 'admin') {
        try {
            logger.info('Initializing Inter-Bank Bridge Service...');

            // Load connection profile
            const ccpPath = path.resolve(__dirname, this.config.connectionProfile);
            const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

            // Create wallet
            const walletPath = path.join(process.cwd(), this.config.walletPath);
            this.wallet = await Wallets.newFileSystemWallet(walletPath);

            // Check if user exists in wallet
            const identity = await this.wallet.get(userId);
            if (!identity) {
                throw new Error(`Identity ${userId} not found in wallet`);
            }

            // Create gateway
            this.gateway = new Gateway();
            await this.gateway.connect(ccp, {
                wallet: this.wallet,
                identity: userId,
                discovery: { enabled: true, asLocalhost: true }
            });

            // Get network and contract
            const network = await this.gateway.getNetwork(this.config.channelName);
            this.contract = network.getContract(this.config.chaincodeName);

            logger.info('Inter-Bank Bridge Service initialized successfully');
            return true;
        } catch (error) {
            logger.error('Failed to initialize bridge service:', error);
            throw error;
        }
    }

    /**
     * Disconnect from Fabric
     */
    async disconnect() {
        if (this.gateway) {
            await this.gateway.disconnect();
            logger.info('Disconnected from Fabric network');
        }
    }

    /**
     * Enroll admin user
     */
    async enrollAdmin(adminId = 'admin', adminSecret = 'adminpw') {
        try {
            const caInfo = ccp.certificateAuthorities[this.config.caURL];
            const caTLSCACerts = caInfo.tlsCACerts.pem;
            const ca = new FabricCAServices(
                caInfo.url,
                { trustedRoots: caTLSCACerts, verify: false },
                caInfo.caName
            );

            const walletPath = path.join(process.cwd(), this.config.walletPath);
            const wallet = await Wallets.newFileSystemWallet(walletPath);

            const identity = await wallet.get(adminId);
            if (identity) {
                logger.info('Admin identity already exists');
                return;
            }

            const enrollment = await ca.enroll({
                enrollmentID: adminId,
                enrollmentSecret: adminSecret
            });

            const x509Identity = {
                credentials: {
                    certificate: enrollment.certificate,
                    privateKey: enrollment.key.toBytes(),
                },
                mspId: this.config.orgMSPID,
                type: 'X.509',
            };

            await wallet.put(adminId, x509Identity);
            logger.info('Admin enrolled successfully');
        } catch (error) {
            logger.error('Failed to enroll admin:', error);
            throw error;
        }
    }

    // ==================== BANK REGISTRATION ====================

    /**
     * Register a bank on the inter-bank bridge
     */
    async registerBank(bankData) {
        try {
            const { bankId, bankName, swiftCode, ifscPrefix, endpoint, publicKey } = bankData;

            const result = await this.contract.submitTransaction(
                'registerBank',
                bankId,
                bankName,
                swiftCode,
                ifscPrefix,
                endpoint,
                publicKey
            );

            logger.info(`Bank ${bankId} registered successfully`);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to register bank:', error);
            throw error;
        }
    }

    /**
     * Get bank details
     */
    async getBank(bankId) {
        try {
            const result = await this.contract.evaluateTransaction('getBank', bankId);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to get bank:', error);
            throw error;
        }
    }

    /**
     * Get all active banks
     */
    async getActiveBanks() {
        try {
            const result = await this.contract.evaluateTransaction('queryActiveBanks');
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to get active banks:', error);
            throw error;
        }
    }

    // ==================== SETTLEMENT ORCHESTRATION ====================

    /**
     * Initiate inter-bank settlement (Step 1)
     */
    async initiateSettlement(settlementData) {
        try {
            const {
                settlementId,
                sourceBankId,
                destBankId,
                amount,
                currency,
                sourceRef,
                metadata
            } = settlementData;

            logger.info(`Initiating settlement ${settlementId}: ${sourceBankId} -> ${destBankId}`);

            // Submit transaction to blockchain
            const result = await this.contract.submitTransaction(
                'initiateSettlement',
                settlementId,
                sourceBankId,
                destBankId,
                amount.toString(),
                currency,
                sourceRef,
                JSON.stringify(metadata || {})
            );

            const response = JSON.parse(result.toString());

            // Generate ISO 20022 pacs.008 message (Payment Initiation)
            const iso20022Message = this.iso20022Handler.generatePacs008({
                msgId: settlementId,
                creationDateTime: new Date().toISOString(),
                numberOfTxs: 1,
                controlSum: amount,
                initiatingParty: {
                    name: sourceBankId,
                    identification: sourceBankId
                },
                debtorAgent: {
                    bicfi: (await this.getBank(sourceBankId)).swiftCode
                },
                creditorAgent: {
                    bicfi: (await this.getBank(destBankId)).swiftCode
                },
                amount,
                currency,
                endToEndId: sourceRef
            });

            // Notify destination bank via endpoint
            await this.notifyBank(destBankId, 'SETTLEMENT_INITIATED', {
                settlement: response.settlement,
                iso20022Message
            });

            logger.info(`Settlement ${settlementId} initiated successfully`);
            return {
                ...response,
                iso20022Message
            };
        } catch (error) {
            logger.error('Failed to initiate settlement:', error);
            throw error;
        }
    }

    /**
     * Accept settlement (Step 2 - Destination bank)
     */
    async acceptSettlement(settlementId, destBankId, destRef) {
        try {
            logger.info(`Accepting settlement ${settlementId} by ${destBankId}`);

            const result = await this.contract.submitTransaction(
                'acceptSettlement',
                settlementId,
                destBankId,
                destRef
            );

            const settlement = JSON.parse(result.toString());

            // Generate ISO 20022 pacs.002 message (Payment Status Report - Accepted)
            const iso20022Message = this.iso20022Handler.generatePacs002({
                msgId: `${settlementId}-ACCEPT`,
                creationDateTime: new Date().toISOString(),
                originalMsgId: settlementId,
                originalMsgNameId: 'pacs.008.001.08',
                groupStatus: 'ACCP', // Accepted
                statusReason: 'Settlement accepted by destination bank'
            });

            // Notify source bank
            await this.notifyBank(settlement.sourceBankId, 'SETTLEMENT_ACCEPTED', {
                settlement,
                iso20022Message
            });

            logger.info(`Settlement ${settlementId} accepted successfully`);
            return {
                settlement,
                iso20022Message
            };
        } catch (error) {
            logger.error('Failed to accept settlement:', error);
            throw error;
        }
    }

    /**
     * Complete settlement (Step 3 - Source bank reveals secret)
     */
    async completeSettlement(settlementId, sourceBankId, secret) {
        try {
            logger.info(`Completing settlement ${settlementId}`);

            const result = await this.contract.submitTransaction(
                'completeSettlement',
                settlementId,
                sourceBankId,
                secret
            );

            const settlement = JSON.parse(result.toString());

            // Generate ISO 20022 pacs.002 message (Payment Status Report - Completed)
            const iso20022Message = this.iso20022Handler.generatePacs002({
                msgId: `${settlementId}-COMPLETE`,
                creationDateTime: new Date().toISOString(),
                originalMsgId: settlementId,
                originalMsgNameId: 'pacs.008.001.08',
                groupStatus: 'ACSC', // Accepted Settlement Completed
                statusReason: 'Settlement completed successfully'
            });

            // Notify destination bank
            await this.notifyBank(settlement.destBankId, 'SETTLEMENT_COMPLETED', {
                settlement,
                secret,
                iso20022Message
            });

            logger.info(`Settlement ${settlementId} completed successfully`);
            return {
                settlement,
                iso20022Message
            };
        } catch (error) {
            logger.error('Failed to complete settlement:', error);
            throw error;
        }
    }

    /**
     * Cancel settlement
     */
    async cancelSettlement(settlementId, bankId, reason) {
        try {
            logger.info(`Cancelling settlement ${settlementId}: ${reason}`);

            const result = await this.contract.submitTransaction(
                'cancelSettlement',
                settlementId,
                bankId,
                reason
            );

            const settlement = JSON.parse(result.toString());

            // Generate ISO 20022 pacs.002 message (Payment Status Report - Rejected)
            const iso20022Message = this.iso20022Handler.generatePacs002({
                msgId: `${settlementId}-CANCEL`,
                creationDateTime: new Date().toISOString(),
                originalMsgId: settlementId,
                originalMsgNameId: 'pacs.008.001.08',
                groupStatus: 'RJCT', // Rejected
                statusReason: reason
            });

            // Notify counterparty bank
            const counterpartyBank = settlement.sourceBankId === bankId ?
                settlement.destBankId : settlement.sourceBankId;

            await this.notifyBank(counterpartyBank, 'SETTLEMENT_CANCELLED', {
                settlement,
                iso20022Message
            });

            logger.info(`Settlement ${settlementId} cancelled successfully`);
            return {
                settlement,
                iso20022Message
            };
        } catch (error) {
            logger.error('Failed to cancel settlement:', error);
            throw error;
        }
    }

    /**
     * Get settlement details
     */
    async getSettlement(settlementId) {
        try {
            const result = await this.contract.evaluateTransaction('getSettlement', settlementId);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to get settlement:', error);
            throw error;
        }
    }

    // ==================== ESCROW MANAGEMENT ====================

    /**
     * Create escrow for settlement
     */
    async createEscrow(escrowData) {
        try {
            const { escrowId, settlementId, bankId, amount, currency } = escrowData;

            const result = await this.contract.submitTransaction(
                'createEscrow',
                escrowId,
                settlementId,
                bankId,
                amount.toString(),
                currency
            );

            logger.info(`Escrow ${escrowId} created successfully`);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to create escrow:', error);
            throw error;
        }
    }

    /**
     * Release escrow (on completion)
     */
    async releaseEscrow(escrowId, settlementId) {
        try {
            const result = await this.contract.submitTransaction(
                'releaseEscrow',
                escrowId,
                settlementId
            );

            logger.info(`Escrow ${escrowId} released successfully`);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to release escrow:', error);
            throw error;
        }
    }

    /**
     * Refund escrow (on cancellation)
     */
    async refundEscrow(escrowId) {
        try {
            const result = await this.contract.submitTransaction('refundEscrow', escrowId);

            logger.info(`Escrow ${escrowId} refunded successfully`);
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to refund escrow:', error);
            throw error;
        }
    }

    // ==================== QUERY & REPORTING ====================

    /**
     * Query settlements by bank
     */
    async querySettlementsByBank(bankId, status = null) {
        try {
            const result = await this.contract.evaluateTransaction(
                'querySettlementsByBank',
                bankId,
                status || ''
            );
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to query settlements:', error);
            throw error;
        }
    }

    /**
     * Get settlement statistics
     */
    async getSettlementStats(bankId, startDate, endDate) {
        try {
            const result = await this.contract.evaluateTransaction(
                'getSettlementStats',
                bankId,
                startDate,
                endDate
            );
            return JSON.parse(result.toString());
        } catch (error) {
            logger.error('Failed to get settlement stats:', error);
            throw error;
        }
    }

    /**
     * Generate reconciliation report
     */
    async generateReconciliationReport(bankId, date) {
        try {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);

            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);

            const settlements = await this.querySettlementsByBank(bankId, 'COMPLETED');

            const report = {
                bankId,
                date: date,
                settlements: settlements.filter(s => {
                    const completedAt = new Date(s.completedAt);
                    return completedAt >= startDate && completedAt <= endDate;
                }),
                summary: {
                    totalSettlements: 0,
                    outgoingCount: 0,
                    incomingCount: 0,
                    outgoingVolume: 0,
                    incomingVolume: 0,
                    netPosition: 0
                }
            };

            report.settlements.forEach(settlement => {
                report.summary.totalSettlements++;
                if (settlement.sourceBankId === bankId) {
                    report.summary.outgoingCount++;
                    report.summary.outgoingVolume += settlement.amount;
                } else {
                    report.summary.incomingCount++;
                    report.summary.incomingVolume += settlement.amount;
                }
            });

            report.summary.netPosition =
                report.summary.incomingVolume - report.summary.outgoingVolume;

            return report;
        } catch (error) {
            logger.error('Failed to generate reconciliation report:', error);
            throw error;
        }
    }

    // ==================== COMMUNICATION ====================

    /**
     * Notify bank about settlement event
     */
    async notifyBank(bankId, eventType, data) {
        try {
            const bank = await this.getBank(bankId);

            if (!bank.endpoint) {
                logger.warn(`Bank ${bankId} has no endpoint configured`);
                return;
            }

            const axios = require('axios');
            await axios.post(`${bank.endpoint}/interbank/webhook`, {
                eventType,
                timestamp: new Date().toISOString(),
                data
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-PBST-Source': process.env.BANK_ID || 'PBST-BRIDGE'
                },
                timeout: 10000
            });

            logger.info(`Notified bank ${bankId} about ${eventType}`);
        } catch (error) {
            logger.error(`Failed to notify bank ${bankId}:`, error.message);
            // Don't throw - notification failure shouldn't block settlement
        }
    }

    // ==================== MONITORING ====================

    /**
     * Monitor settlement status and handle timeouts
     */
    async monitorSettlements() {
        try {
            const now = new Date();

            // Get all initiated or accepted settlements
            const initiatedSettlements = await this.querySettlementsByBank('*', 'INITIATED');
            const acceptedSettlements = await this.querySettlementsByBank('*', 'ACCEPTED');

            const allPending = [...initiatedSettlements, ...acceptedSettlements];

            for (const settlement of allPending) {
                const timeLock = new Date(settlement.timeLock);

                // If time lock expired, auto-cancel
                if (now > timeLock) {
                    logger.warn(`Settlement ${settlement.settlementId} time lock expired, auto-cancelling`);

                    await this.cancelSettlement(
                        settlement.settlementId,
                        settlement.sourceBankId,
                        'Time lock expired - automatic cancellation'
                    );
                }
            }
        } catch (error) {
            logger.error('Error monitoring settlements:', error);
        }
    }

    /**
     * Start settlement monitor (run periodically)
     */
    startMonitor(intervalMinutes = 5) {
        setInterval(() => {
            this.monitorSettlements();
        }, intervalMinutes * 60 * 1000);

        logger.info(`Settlement monitor started (interval: ${intervalMinutes} minutes)`);
    }
}

module.exports = InterbankBridgeService;
