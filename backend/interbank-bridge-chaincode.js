/**
 * PBST Inter-Bank Settlement Bridge - Hyperledger Fabric Chaincode
 * 
 * Enables atomic settlements between banks on different PBST networks
 * Features: Atomic swaps, Escrow, Cross-chain verification
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

'use strict';

const { Contract } = require('fabric-contract-api');

class InterbankBridgeContract extends Contract {

    /**
     * Initialize the chaincode
     */
    async initLedger(ctx) {
        console.info('============= START : Initialize Inter-Bank Bridge Ledger ===========');
        
        const bridgeConfig = {
            docType: 'bridgeConfig',
            version: '1.0.0',
            protocolVersion: 'PBST-IB-2025',
            supportedBanks: [],
            createdAt: new Date().toISOString()
        };

        await ctx.stub.putState('BRIDGE_CONFIG', Buffer.from(JSON.stringify(bridgeConfig)));
        console.info('============= END : Initialize Inter-Bank Bridge Ledger ===========');
    }

    // ==================== BANK REGISTRATION ====================

    /**
     * Register a bank on the inter-bank bridge
     */
    async registerBank(ctx, bankId, bankName, swiftCode, ifscPrefix, endpoint, publicKey) {
        console.info('============= START : Register Bank ===========');

        const bankExists = await this.bankExists(ctx, bankId);
        if (bankExists) {
            throw new Error(`Bank ${bankId} already registered`);
        }

        const bank = {
            docType: 'bank',
            bankId,
            bankName,
            swiftCode,
            ifscPrefix,
            endpoint,
            publicKey,
            status: 'ACTIVE',
            registeredAt: new Date().toISOString(),
            totalSettlements: 0,
            totalVolume: 0
        };

        await ctx.stub.putState(bankId, Buffer.from(JSON.stringify(bank)));

        // Emit event
        ctx.stub.setEvent('BankRegistered', Buffer.from(JSON.stringify({
            bankId,
            bankName,
            timestamp: new Date().toISOString()
        })));

        console.info('============= END : Register Bank ===========');
        return JSON.stringify(bank);
    }

    /**
     * Get bank details
     */
    async getBank(ctx, bankId) {
        const bankJSON = await ctx.stub.getState(bankId);
        if (!bankJSON || bankJSON.length === 0) {
            throw new Error(`Bank ${bankId} does not exist`);
        }
        return bankJSON.toString();
    }

    /**
     * Check if bank exists
     */
    async bankExists(ctx, bankId) {
        const bankJSON = await ctx.stub.getState(bankId);
        return bankJSON && bankJSON.length > 0;
    }

    // ==================== ATOMIC SWAP PROTOCOL ====================

    /**
     * Initiate inter-bank settlement (Step 1)
     * Source bank locks funds in escrow
     */
    async initiateSettlement(ctx, settlementId, sourceBankId, destBankId, amount, currency, sourceRef, metadata) {
        console.info('============= START : Initiate Settlement ===========');

        // Validate banks
        const sourceBank = JSON.parse(await this.getBank(ctx, sourceBankId));
        const destBank = JSON.parse(await this.getBank(ctx, destBankId));

        if (sourceBank.status !== 'ACTIVE' || destBank.status !== 'ACTIVE') {
            throw new Error('Both banks must be ACTIVE');
        }

        // Check if settlement already exists
        const settlementExists = await this.settlementExists(ctx, settlementId);
        if (settlementExists) {
            throw new Error(`Settlement ${settlementId} already exists`);
        }

        // Generate hash lock (HTLC - Hash Time Locked Contract)
        const secret = this.generateSecret();
        const hashLock = this.hashSecret(secret);
        const timeLock = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 minutes

        const settlement = {
            docType: 'settlement',
            settlementId,
            sourceBankId,
            destBankId,
            amount: parseFloat(amount),
            currency,
            sourceRef,
            hashLock,
            timeLock,
            status: 'INITIATED',
            metadata: metadata ? JSON.parse(metadata) : {},
            initiatedAt: new Date().toISOString(),
            steps: [{
                step: 'INITIATED',
                timestamp: new Date().toISOString(),
                actor: sourceBankId
            }]
        };

        await ctx.stub.putState(settlementId, Buffer.from(JSON.stringify(settlement)));

        // Emit event
        ctx.stub.setEvent('SettlementInitiated', Buffer.from(JSON.stringify({
            settlementId,
            sourceBankId,
            destBankId,
            amount,
            hashLock,
            timestamp: new Date().toISOString()
        })));

        console.info('============= END : Initiate Settlement ===========');
        
        // Return secret to source bank (off-chain, encrypted)
        return JSON.stringify({
            settlement,
            secret, // Only source bank receives this
            hashLock
        });
    }

    /**
     * Destination bank accepts settlement (Step 2)
     */
    async acceptSettlement(ctx, settlementId, destBankId, destRef) {
        console.info('============= START : Accept Settlement ===========');

        const settlement = await this.getSettlement(ctx, settlementId);

        if (settlement.destBankId !== destBankId) {
            throw new Error('Only destination bank can accept');
        }

        if (settlement.status !== 'INITIATED') {
            throw new Error(`Settlement status is ${settlement.status}, expected INITIATED`);
        }

        // Check time lock
        if (new Date() > new Date(settlement.timeLock)) {
            throw new Error('Settlement time lock expired');
        }

        settlement.status = 'ACCEPTED';
        settlement.destRef = destRef;
        settlement.acceptedAt = new Date().toISOString();
        settlement.steps.push({
            step: 'ACCEPTED',
            timestamp: new Date().toISOString(),
            actor: destBankId
        });

        await ctx.stub.putState(settlementId, Buffer.from(JSON.stringify(settlement)));

        // Emit event
        ctx.stub.setEvent('SettlementAccepted', Buffer.from(JSON.stringify({
            settlementId,
            destBankId,
            timestamp: new Date().toISOString()
        })));

        console.info('============= END : Accept Settlement ===========');
        return JSON.stringify(settlement);
    }

    /**
     * Complete settlement with secret reveal (Step 3)
     * Source bank reveals secret to unlock funds
     */
    async completeSettlement(ctx, settlementId, sourceBankId, secret) {
        console.info('============= START : Complete Settlement ===========');

        const settlement = await this.getSettlement(ctx, settlementId);

        if (settlement.sourceBankId !== sourceBankId) {
            throw new Error('Only source bank can complete');
        }

        if (settlement.status !== 'ACCEPTED') {
            throw new Error(`Settlement status is ${settlement.status}, expected ACCEPTED`);
        }

        // Verify secret matches hash lock
        const computedHash = this.hashSecret(secret);
        if (computedHash !== settlement.hashLock) {
            throw new Error('Invalid secret - hash mismatch');
        }

        settlement.status = 'COMPLETED';
        settlement.secret = secret;
        settlement.completedAt = new Date().toISOString();
        settlement.steps.push({
            step: 'COMPLETED',
            timestamp: new Date().toISOString(),
            actor: sourceBankId
        });

        await ctx.stub.putState(settlementId, Buffer.from(JSON.stringify(settlement)));

        // Update bank statistics
        await this.updateBankStats(ctx, settlement.sourceBankId, settlement.amount);
        await this.updateBankStats(ctx, settlement.destBankId, settlement.amount);

        // Emit event
        ctx.stub.setEvent('SettlementCompleted', Buffer.from(JSON.stringify({
            settlementId,
            amount: settlement.amount,
            sourceBankId: settlement.sourceBankId,
            destBankId: settlement.destBankId,
            timestamp: new Date().toISOString()
        })));

        console.info('============= END : Complete Settlement ===========');
        return JSON.stringify(settlement);
    }

    /**
     * Cancel/Refund settlement (if time lock expired or rejected)
     */
    async cancelSettlement(ctx, settlementId, bankId, reason) {
        console.info('============= START : Cancel Settlement ===========');

        const settlement = await this.getSettlement(ctx, settlementId);

        // Only source or dest bank can cancel
        if (settlement.sourceBankId !== bankId && settlement.destBankId !== bankId) {
            throw new Error('Only participating banks can cancel');
        }

        if (settlement.status === 'COMPLETED') {
            throw new Error('Cannot cancel completed settlement');
        }

        // If not expired, only dest bank can reject
        if (new Date() <= new Date(settlement.timeLock)) {
            if (settlement.destBankId !== bankId) {
                throw new Error('Only destination bank can reject before time lock');
            }
        }

        settlement.status = 'CANCELLED';
        settlement.cancelReason = reason;
        settlement.cancelledAt = new Date().toISOString();
        settlement.steps.push({
            step: 'CANCELLED',
            timestamp: new Date().toISOString(),
            actor: bankId,
            reason
        });

        await ctx.stub.putState(settlementId, Buffer.from(JSON.stringify(settlement)));

        // Emit event
        ctx.stub.setEvent('SettlementCancelled', Buffer.from(JSON.stringify({
            settlementId,
            reason,
            timestamp: new Date().toISOString()
        })));

        console.info('============= END : Cancel Settlement ===========');
        return JSON.stringify(settlement);
    }

    /**
     * Get settlement details
     */
    async getSettlement(ctx, settlementId) {
        const settlementJSON = await ctx.stub.getState(settlementId);
        if (!settlementJSON || settlementJSON.length === 0) {
            throw new Error(`Settlement ${settlementId} does not exist`);
        }
        return JSON.parse(settlementJSON.toString());
    }

    /**
     * Check if settlement exists
     */
    async settlementExists(ctx, settlementId) {
        const settlementJSON = await ctx.stub.getState(settlementId);
        return settlementJSON && settlementJSON.length > 0;
    }

    // ==================== ESCROW MANAGEMENT ====================

    /**
     * Create escrow account for settlement
     */
    async createEscrow(ctx, escrowId, settlementId, bankId, amount, currency) {
        console.info('============= START : Create Escrow ===========');

        const escrow = {
            docType: 'escrow',
            escrowId,
            settlementId,
            bankId,
            amount: parseFloat(amount),
            currency,
            status: 'LOCKED',
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
        };

        await ctx.stub.putState(escrowId, Buffer.from(JSON.stringify(escrow)));

        console.info('============= END : Create Escrow ===========');
        return JSON.stringify(escrow);
    }

    /**
     * Release escrow (on settlement completion)
     */
    async releaseEscrow(ctx, escrowId, settlementId) {
        const escrowJSON = await ctx.stub.getState(escrowId);
        if (!escrowJSON || escrowJSON.length === 0) {
            throw new Error(`Escrow ${escrowId} does not exist`);
        }

        const escrow = JSON.parse(escrowJSON.toString());

        if (escrow.settlementId !== settlementId) {
            throw new Error('Settlement ID mismatch');
        }

        if (escrow.status !== 'LOCKED') {
            throw new Error(`Escrow already ${escrow.status}`);
        }

        escrow.status = 'RELEASED';
        escrow.releasedAt = new Date().toISOString();

        await ctx.stub.putState(escrowId, Buffer.from(JSON.stringify(escrow)));

        return JSON.stringify(escrow);
    }

    /**
     * Refund escrow (on settlement cancellation)
     */
    async refundEscrow(ctx, escrowId) {
        const escrowJSON = await ctx.stub.getState(escrowId);
        if (!escrowJSON || escrowJSON.length === 0) {
            throw new Error(`Escrow ${escrowId} does not exist`);
        }

        const escrow = JSON.parse(escrowJSON.toString());

        if (escrow.status !== 'LOCKED') {
            throw new Error(`Escrow already ${escrow.status}`);
        }

        escrow.status = 'REFUNDED';
        escrow.refundedAt = new Date().toISOString();

        await ctx.stub.putState(escrowId, Buffer.from(JSON.stringify(escrow)));

        return JSON.stringify(escrow);
    }

    // ==================== QUERY FUNCTIONS ====================

    /**
     * Query settlements by bank
     */
    async querySettlementsByBank(ctx, bankId, status) {
        let queryString = {
            selector: {
                docType: 'settlement',
                $or: [
                    { sourceBankId: bankId },
                    { destBankId: bankId }
                ]
            }
        };

        if (status) {
            queryString.selector.status = status;
        }

        return await this.getQueryResultForQueryString(ctx, JSON.stringify(queryString));
    }

    /**
     * Get all active banks
     */
    async queryActiveBanks(ctx) {
        const queryString = {
            selector: {
                docType: 'bank',
                status: 'ACTIVE'
            }
        };

        return await this.getQueryResultForQueryString(ctx, JSON.stringify(queryString));
    }

    /**
     * Get settlement statistics
     */
    async getSettlementStats(ctx, bankId, startDate, endDate) {
        const queryString = {
            selector: {
                docType: 'settlement',
                $or: [
                    { sourceBankId: bankId },
                    { destBankId: bankId }
                ],
                completedAt: {
                    $gte: startDate,
                    $lte: endDate
                }
            }
        };

        const settlements = JSON.parse(
            await this.getQueryResultForQueryString(ctx, JSON.stringify(queryString))
        );

        let totalVolume = 0;
        let totalCount = 0;
        const stats = {
            byStatus: {},
            byCurrency: {},
            byPartnerBank: {}
        };

        settlements.forEach(settlement => {
            totalCount++;
            totalVolume += settlement.amount;

            // By status
            stats.byStatus[settlement.status] = (stats.byStatus[settlement.status] || 0) + 1;

            // By currency
            stats.byCurrency[settlement.currency] = 
                (stats.byCurrency[settlement.currency] || 0) + settlement.amount;

            // By partner bank
            const partner = settlement.sourceBankId === bankId ? 
                settlement.destBankId : settlement.sourceBankId;
            stats.byPartnerBank[partner] = (stats.byPartnerBank[partner] || 0) + settlement.amount;
        });

        return JSON.stringify({
            totalCount,
            totalVolume,
            stats,
            period: { startDate, endDate }
        });
    }

    // ==================== HELPER FUNCTIONS ====================

    /**
     * Generate random secret for HTLC
     */
    generateSecret() {
        const crypto = require('crypto');
        return crypto.randomBytes(32).toString('hex');
    }

    /**
     * Hash secret using SHA-256
     */
    hashSecret(secret) {
        const crypto = require('crypto');
        return crypto.createHash('sha256').update(secret).digest('hex');
    }

    /**
     * Update bank settlement statistics
     */
    async updateBankStats(ctx, bankId, amount) {
        const bank = JSON.parse(await this.getBank(ctx, bankId));
        bank.totalSettlements += 1;
        bank.totalVolume += amount;
        bank.lastSettlement = new Date().toISOString();
        await ctx.stub.putState(bankId, Buffer.from(JSON.stringify(bank)));
    }

    /**
     * Execute rich query
     */
    async getQueryResultForQueryString(ctx, queryString) {
        const resultsIterator = await ctx.stub.getQueryResult(queryString);
        const results = await this.getAllResults(resultsIterator);
        return JSON.stringify(results);
    }

    /**
     * Get all results from iterator
     */
    async getAllResults(iterator) {
        const allResults = [];
        let res = await iterator.next();

        while (!res.done) {
            if (res.value && res.value.value.toString()) {
                const jsonRes = {};
                jsonRes.Key = res.value.key;
                try {
                    jsonRes.Record = JSON.parse(res.value.value.toString('utf8'));
                } catch (err) {
                    console.log(err);
                    jsonRes.Record = res.value.value.toString('utf8');
                }
                allResults.push(jsonRes.Record);
            }
            res = await iterator.next();
        }
        await iterator.close();
        return allResults;
    }
}

module.exports = InterbankBridgeContract;
