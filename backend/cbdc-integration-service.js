/**
 * PBST CBDC Integration Service
 * 
 * Central Bank Digital Currency (RBI Digital Rupee) Integration Layer
 * Features: CBDC gateway, PBST ↔ CBDC conversion, Retail/Wholesale CBDC support
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

const axios = require('axios');
const crypto = require('crypto');
const logger = require('./utils/logger');
const db = require('./database');

class CBDCIntegrationService {
    constructor() {
        this.config = {
            cbdcGatewayUrl: process.env.CBDC_GATEWAY_URL || 'https://cbdc.rbi.org.in/api/v1',
            cbdcApiKey: process.env.CBDC_API_KEY || '',
            cbdcSecretKey: process.env.CBDC_SECRET_KEY || '',
            bankId: process.env.BANK_ID || 'BANK001',
            bankCBDCAccount: process.env.BANK_CBDC_ACCOUNT || '',
            conversionFee: parseFloat(process.env.CBDC_CONVERSION_FEE || '0.001'), // 0.1%
            retailCBDCEnabled: process.env.RETAIL_CBDC_ENABLED === 'true',
            wholesaleCBDCEnabled: process.env.WHOLESALE_CBDC_ENABLED === 'true'
        };

        this.cbdcClient = axios.create({
            baseURL: this.config.cbdcGatewayUrl,
            timeout: 30000,
            headers: {
                'X-API-Key': this.config.cbdcApiKey,
                'Content-Type': 'application/json'
            }
        });
    }

    // ==================== INITIALIZATION ====================

    /**
     * Initialize CBDC integration and verify connectivity
     */
    async initialize() {
        try {
            logger.info('Initializing CBDC Integration Service...');

            // Verify CBDC gateway connectivity
            const healthCheck = await this.cbdcClient.get('/health');

            if (healthCheck.data.status !== 'healthy') {
                throw new Error('CBDC gateway is not healthy');
            }

            // Get bank's CBDC account balance
            const balance = await this.getCBDCBalance();
            logger.info(`CBDC account balance: ₹${balance.available}`);

            // Initialize database tables
            await this.initializeDatabase();

            logger.info('CBDC Integration Service initialized successfully');
            return true;
        } catch (error) {
            logger.error('Failed to initialize CBDC service:', error);
            throw error;
        }
    }

    /**
     * Initialize database tables
     */
    async initializeDatabase() {
        const queries = [
            `CREATE TABLE IF NOT EXISTS cbdc_transactions (
                id VARCHAR(50) PRIMARY KEY,
                transaction_type VARCHAR(20) NOT NULL,
                cbdc_type VARCHAR(20) NOT NULL,
                amount DECIMAL(15,2) NOT NULL,
                currency VARCHAR(3) DEFAULT 'INR',
                customer_id VARCHAR(50),
                customer_cbdc_account VARCHAR(100),
                bank_cbdc_account VARCHAR(100),
                pbst_reference VARCHAR(50),
                cbdc_reference VARCHAR(50),
                status VARCHAR(20) NOT NULL,
                conversion_rate DECIMAL(10,6) DEFAULT 1.000000,
                fee DECIMAL(10,2) DEFAULT 0.00,
                metadata JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_customer (customer_id),
                INDEX idx_status (status),
                INDEX idx_type (transaction_type),
                INDEX idx_created (created_at)
            )`,

            `CREATE TABLE IF NOT EXISTS cbdc_wallets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                customer_id VARCHAR(50) NOT NULL UNIQUE,
                cbdc_wallet_address VARCHAR(100) NOT NULL UNIQUE,
                cbdc_type VARCHAR(20) NOT NULL,
                balance DECIMAL(15,2) DEFAULT 0.00,
                status VARCHAR(20) DEFAULT 'ACTIVE',
                kyc_verified BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_customer (customer_id),
                INDEX idx_wallet (cbdc_wallet_address)
            )`,

            `CREATE TABLE IF NOT EXISTS cbdc_conversion_rates (
                id INT AUTO_INCREMENT PRIMARY KEY,
                from_currency VARCHAR(10) NOT NULL,
                to_currency VARCHAR(10) NOT NULL,
                rate DECIMAL(10,6) NOT NULL,
                effective_from TIMESTAMP NOT NULL,
                effective_to TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_currencies (from_currency, to_currency),
                INDEX idx_effective (effective_from, effective_to)
            )`
        ];

        for (const query of queries) {
            await db.query(query);
        }
    }

    // ==================== RETAIL CBDC OPERATIONS ====================

    /**
     * Accept retail CBDC from customer
     * Customer pays in CBDC → Convert to PBST in customer's account
     */
    async acceptRetailCBDC(data) {
        try {
            const {
                customerId,
                customerCBDCWallet,
                amount,
                pbstAccountNumber,
                metadata
            } = data;

            logger.info(`Accepting retail CBDC: ${amount} from customer ${customerId}`);

            // Generate transaction ID
            const transactionId = `RCBDC-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

            // Step 1: Request CBDC transfer from customer to bank
            const cbdcTransfer = await this.requestCBDCTransfer({
                from: customerCBDCWallet,
                to: this.config.bankCBDCAccount,
                amount,
                type: 'RETAIL',
                reference: transactionId
            });

            // Step 2: Record transaction
            await db.query(
                `INSERT INTO cbdc_transactions 
                (id, transaction_type, cbdc_type, amount, customer_id, customer_cbdc_account, 
                bank_cbdc_account, pbst_reference, cbdc_reference, status, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    transactionId,
                    'ACCEPT',
                    'RETAIL',
                    amount,
                    customerId,
                    customerCBDCWallet,
                    this.config.bankCBDCAccount,
                    pbstAccountNumber,
                    cbdcTransfer.transactionId,
                    'PENDING',
                    JSON.stringify(metadata || {})
                ]
            );

            // Step 3: Wait for CBDC confirmation
            const confirmed = await this.waitForCBDCConfirmation(cbdcTransfer.transactionId);

            if (!confirmed) {
                throw new Error('CBDC transfer not confirmed');
            }

            // Step 4: Convert to PBST and credit customer account
            const conversionRate = await this.getConversionRate('CBDC', 'PBST');
            const fee = amount * this.config.conversionFee;
            const pbstAmount = (amount - fee) * conversionRate;

            // Credit PBST to customer account
            await this.creditPBST(pbstAccountNumber, pbstAmount, {
                source: 'CBDC_CONVERSION',
                cbdcAmount: amount,
                fee,
                conversionRate,
                transactionId
            });

            // Update transaction status
            await db.query(
                `UPDATE cbdc_transactions 
                SET status = ?, conversion_rate = ?, fee = ?, updated_at = NOW()
                WHERE id = ?`,
                ['COMPLETED', conversionRate, fee, transactionId]
            );

            logger.info(`Retail CBDC accepted successfully: ${transactionId}`);

            return {
                transactionId,
                cbdcAmount: amount,
                pbstAmount,
                fee,
                conversionRate,
                status: 'COMPLETED',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Failed to accept retail CBDC:', error);
            throw error;
        }
    }

    /**
     * Disburse retail CBDC to customer
     * Debit PBST from customer account → Convert to CBDC and send to customer
     */
    async disburseRetailCBDC(data) {
        try {
            const {
                customerId,
                customerCBDCWallet,
                pbstAmount,
                pbstAccountNumber,
                metadata
            } = data;

            logger.info(`Disbursing retail CBDC: PBST ${pbstAmount} to customer ${customerId}`);

            // Generate transaction ID
            const transactionId = `DCBDC-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

            // Step 1: Debit PBST from customer account
            await this.debitPBST(pbstAccountNumber, pbstAmount, {
                purpose: 'CBDC_CONVERSION',
                transactionId
            });

            // Step 2: Calculate CBDC amount
            const conversionRate = await this.getConversionRate('PBST', 'CBDC');
            const fee = pbstAmount * this.config.conversionFee;
            const cbdcAmount = (pbstAmount - fee) * conversionRate;

            // Step 3: Transfer CBDC to customer
            const cbdcTransfer = await this.requestCBDCTransfer({
                from: this.config.bankCBDCAccount,
                to: customerCBDCWallet,
                amount: cbdcAmount,
                type: 'RETAIL',
                reference: transactionId
            });

            // Step 4: Record transaction
            await db.query(
                `INSERT INTO cbdc_transactions 
                (id, transaction_type, cbdc_type, amount, customer_id, customer_cbdc_account, 
                bank_cbdc_account, pbst_reference, cbdc_reference, status, conversion_rate, fee, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    transactionId,
                    'DISBURSE',
                    'RETAIL',
                    cbdcAmount,
                    customerId,
                    customerCBDCWallet,
                    this.config.bankCBDCAccount,
                    pbstAccountNumber,
                    cbdcTransfer.transactionId,
                    'PENDING',
                    conversionRate,
                    fee,
                    JSON.stringify(metadata || {})
                ]
            );

            // Step 5: Wait for confirmation
            const confirmed = await this.waitForCBDCConfirmation(cbdcTransfer.transactionId);

            if (!confirmed) {
                // Refund PBST if CBDC transfer failed
                await this.creditPBST(pbstAccountNumber, pbstAmount, {
                    source: 'CBDC_REFUND',
                    transactionId
                });
                throw new Error('CBDC transfer failed - PBST refunded');
            }

            // Update transaction status
            await db.query(
                `UPDATE cbdc_transactions SET status = ?, updated_at = NOW() WHERE id = ?`,
                ['COMPLETED', transactionId]
            );

            logger.info(`Retail CBDC disbursed successfully: ${transactionId}`);

            return {
                transactionId,
                pbstAmount,
                cbdcAmount,
                fee,
                conversionRate,
                status: 'COMPLETED',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Failed to disburse retail CBDC:', error);
            throw error;
        }
    }

    // ==================== WHOLESALE CBDC OPERATIONS ====================

    /**
     * Wholesale CBDC settlement (bank-to-bank via RBI)
     * Used for inter-bank settlements instead of RTGS
     */
    async wholesaleCBDCSettlement(data) {
        try {
            const {
                counterpartyBank,
                amount,
                currency,
                settlementReference,
                metadata
            } = data;

            logger.info(`Wholesale CBDC settlement: ${amount} to ${counterpartyBank}`);

            // Generate transaction ID
            const transactionId = `WCBDC-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

            // Step 1: Initiate wholesale CBDC transfer
            const cbdcTransfer = await this.cbdcClient.post('/wholesale/transfer', {
                from: this.config.bankCBDCAccount,
                to: counterpartyBank,
                amount,
                currency,
                reference: transactionId,
                settlementReference,
                metadata
            }, {
                headers: {
                    'X-Signature': this.generateSignature({
                        from: this.config.bankCBDCAccount,
                        to: counterpartyBank,
                        amount,
                        reference: transactionId
                    })
                }
            });

            // Step 2: Record transaction
            await db.query(
                `INSERT INTO cbdc_transactions 
                (id, transaction_type, cbdc_type, amount, currency, bank_cbdc_account, 
                cbdc_reference, status, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    transactionId,
                    'WHOLESALE_SETTLEMENT',
                    'WHOLESALE',
                    amount,
                    currency,
                    counterpartyBank,
                    cbdcTransfer.data.transactionId,
                    'PENDING',
                    JSON.stringify(metadata || {})
                ]
            );

            // Step 3: Monitor settlement
            const confirmed = await this.waitForCBDCConfirmation(cbdcTransfer.data.transactionId);

            if (!confirmed) {
                throw new Error('Wholesale CBDC settlement failed');
            }

            // Update status
            await db.query(
                `UPDATE cbdc_transactions SET status = ?, updated_at = NOW() WHERE id = ?`,
                ['COMPLETED', transactionId]
            );

            logger.info(`Wholesale CBDC settlement completed: ${transactionId}`);

            return {
                transactionId,
                amount,
                counterpartyBank,
                status: 'COMPLETED',
                cbdcReference: cbdcTransfer.data.transactionId,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Failed wholesale CBDC settlement:', error);
            throw error;
        }
    }

    // ==================== CBDC WALLET MANAGEMENT ====================

    /**
     * Create CBDC wallet for customer
     */
    async createCBDCWallet(customerId, cbdcType = 'RETAIL', kycData) {
        try {
            logger.info(`Creating CBDC wallet for customer ${customerId}`);

            // Request wallet creation from CBDC gateway
            const walletResponse = await this.cbdcClient.post('/wallets/create', {
                customerId,
                type: cbdcType,
                bankId: this.config.bankId,
                kycData
            });

            const { walletAddress, status } = walletResponse.data;

            // Store wallet information
            await db.query(
                `INSERT INTO cbdc_wallets 
                (customer_id, cbdc_wallet_address, cbdc_type, status, kyc_verified)
                VALUES (?, ?, ?, ?, ?)`,
                [customerId, walletAddress, cbdcType, status, !!kycData]
            );

            logger.info(`CBDC wallet created: ${walletAddress}`);

            return {
                customerId,
                walletAddress,
                cbdcType,
                status,
                createdAt: new Date().toISOString()
            };
        } catch (error) {
            logger.error('Failed to create CBDC wallet:', error);
            throw error;
        }
    }

    /**
     * Get customer's CBDC wallet
     */
    async getCBDCWallet(customerId) {
        const [wallet] = await db.query(
            `SELECT * FROM cbdc_wallets WHERE customer_id = ? AND status = 'ACTIVE'`,
            [customerId]
        );

        if (!wallet) {
            throw new Error(`No active CBDC wallet found for customer ${customerId}`);
        }

        // Get current balance from CBDC gateway
        const balanceResponse = await this.cbdcClient.get(`/wallets/${wallet.cbdc_wallet_address}/balance`);

        return {
            ...wallet,
            currentBalance: balanceResponse.data.balance
        };
    }

    // ==================== CBDC GATEWAY OPERATIONS ====================

    /**
     * Request CBDC transfer
     */
    async requestCBDCTransfer(data) {
        try {
            const { from, to, amount, type, reference } = data;

            const endpoint = type === 'RETAIL' ? '/retail/transfer' : '/wholesale/transfer';

            const response = await this.cbdcClient.post(endpoint, {
                from,
                to,
                amount,
                reference,
                timestamp: new Date().toISOString()
            }, {
                headers: {
                    'X-Signature': this.generateSignature({ from, to, amount, reference })
                }
            });

            return response.data;
        } catch (error) {
            logger.error('CBDC transfer request failed:', error);
            throw error;
        }
    }

    /**
     * Wait for CBDC transaction confirmation
     */
    async waitForCBDCConfirmation(cbdcTransactionId, maxWaitSeconds = 60) {
        const startTime = Date.now();
        const checkInterval = 2000; // 2 seconds

        while (Date.now() - startTime < maxWaitSeconds * 1000) {
            try {
                const response = await this.cbdcClient.get(`/transactions/${cbdcTransactionId}/status`);

                if (response.data.status === 'CONFIRMED') {
                    return true;
                }

                if (response.data.status === 'FAILED' || response.data.status === 'REJECTED') {
                    return false;
                }

                // Wait before next check
                await new Promise(resolve => setTimeout(resolve, checkInterval));
            } catch (error) {
                logger.warn('Error checking CBDC confirmation:', error.message);
            }
        }

        logger.warn(`CBDC confirmation timeout for transaction ${cbdcTransactionId}`);
        return false;
    }

    /**
     * Get CBDC account balance
     */
    async getCBDCBalance() {
        try {
            const response = await this.cbdcClient.get(`/accounts/${this.config.bankCBDCAccount}/balance`);
            return response.data;
        } catch (error) {
            logger.error('Failed to get CBDC balance:', error);
            throw error;
        }
    }

    // ==================== CONVERSION RATES ====================

    /**
     * Get conversion rate between PBST and CBDC
     */
    async getConversionRate(fromCurrency, toCurrency) {
        // In real implementation, PBST and CBDC should be 1:1
        // This allows for future flexibility if needed

        const [rate] = await db.query(
            `SELECT rate FROM cbdc_conversion_rates 
            WHERE from_currency = ? AND to_currency = ?
            AND effective_from <= NOW() 
            AND (effective_to IS NULL OR effective_to >= NOW())
            ORDER BY effective_from DESC LIMIT 1`,
            [fromCurrency, toCurrency]
        );

        return rate ? rate.rate : 1.0; // Default 1:1
    }

    /**
     * Update conversion rate
     */
    async updateConversionRate(fromCurrency, toCurrency, rate, effectiveFrom) {
        // Close previous rate
        await db.query(
            `UPDATE cbdc_conversion_rates 
            SET effective_to = ? 
            WHERE from_currency = ? AND to_currency = ? AND effective_to IS NULL`,
            [effectiveFrom, fromCurrency, toCurrency]
        );

        // Insert new rate
        await db.query(
            `INSERT INTO cbdc_conversion_rates (from_currency, to_currency, rate, effective_from)
            VALUES (?, ?, ?, ?)`,
            [fromCurrency, toCurrency, rate, effectiveFrom]
        );

        logger.info(`Conversion rate updated: ${fromCurrency}/${toCurrency} = ${rate}`);
    }

    // ==================== PBST INTEGRATION ====================

    /**
     * Credit PBST to account (called from CBDC conversion)
     */
    async creditPBST(accountNumber, amount, metadata) {
        // This would integrate with your existing PBST ledger system
        logger.info(`Crediting PBST ${amount} to account ${accountNumber}`, metadata);

        // Placeholder - integrate with actual PBST service
        return {
            accountNumber,
            amount,
            newBalance: 0, // Fetch from PBST ledger
            metadata
        };
    }

    /**
     * Debit PBST from account (called from CBDC conversion)
     */
    async debitPBST(accountNumber, amount, metadata) {
        // This would integrate with your existing PBST ledger system
        logger.info(`Debiting PBST ${amount} from account ${accountNumber}`, metadata);

        // Placeholder - integrate with actual PBST service
        return {
            accountNumber,
            amount,
            newBalance: 0, // Fetch from PBST ledger
            metadata
        };
    }

    // ==================== REPORTING & ANALYTICS ====================

    /**
     * Get CBDC transaction history
     */
    async getCBDCTransactionHistory(filters = {}) {
        let query = 'SELECT * FROM cbdc_transactions WHERE 1=1';
        const params = [];

        if (filters.customerId) {
            query += ' AND customer_id = ?';
            params.push(filters.customerId);
        }

        if (filters.transactionType) {
            query += ' AND transaction_type = ?';
            params.push(filters.transactionType);
        }

        if (filters.status) {
            query += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters.startDate) {
            query += ' AND created_at >= ?';
            params.push(filters.startDate);
        }

        if (filters.endDate) {
            query += ' AND created_at <= ?';
            params.push(filters.endDate);
        }

        query += ' ORDER BY created_at DESC LIMIT 1000';

        return await db.query(query, params);
    }

    /**
     * Get CBDC statistics
     */
    async getCBDCStatistics(startDate, endDate) {
        const [stats] = await db.query(
            `SELECT 
                cbdc_type,
                transaction_type,
                COUNT(*) as transaction_count,
                SUM(amount) as total_amount,
                SUM(fee) as total_fees,
                AVG(amount) as avg_amount
            FROM cbdc_transactions
            WHERE created_at BETWEEN ? AND ?
            AND status = 'COMPLETED'
            GROUP BY cbdc_type, transaction_type`,
            [startDate, endDate]
        );

        return stats;
    }

    // ==================== SECURITY ====================

    /**
     * Generate signature for CBDC API requests
     */
    generateSignature(data) {
        const payload = JSON.stringify(data);
        const hmac = crypto.createHmac('sha256', this.config.cbdcSecretKey);
        hmac.update(payload);
        return hmac.digest('hex');
    }

    /**
     * Verify CBDC webhook signature
     */
    verifyWebhookSignature(payload, signature) {
        const expectedSignature = this.generateSignature(payload);
        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(expectedSignature)
        );
    }
}

module.exports = CBDCIntegrationService;
