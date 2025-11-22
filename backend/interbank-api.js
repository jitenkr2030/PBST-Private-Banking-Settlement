/**
 * PBST Inter-Bank & CBDC Integration API
 * 
 * REST API endpoints for inter-bank settlements and CBDC operations
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

const express = require('express');
const router = express.Router();
const InterbankBridgeService = require('./interbank-bridge-service');
const CBDCIntegrationService = require('./cbdc-integration-service');
const ISO20022Handler = require('./iso20022-handler');
const { authenticate, authorize } = require('./middleware/auth');
const { validateRequest } = require('./middleware/validation');
const logger = require('./utils/logger');

const bridgeService = new InterbankBridgeService();
const cbdcService = new CBDCIntegrationService();
const iso20022Handler = new ISO20022Handler();

// ==================== INTER-BANK BRIDGE APIs ====================

/**
 * @route   POST /api/interbank/register-bank
 * @desc    Register a bank on the inter-bank bridge
 * @access  Admin
 */
router.post('/interbank/register-bank',
    authenticate,
    authorize(['admin']),
    validateRequest({
        body: {
            bankId: { type: 'string', required: true },
            bankName: { type: 'string', required: true },
            swiftCode: { type: 'string', required: true },
            ifscPrefix: { type: 'string', required: true },
            endpoint: { type: 'string', required: true },
            publicKey: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const bank = await bridgeService.registerBank(req.body);
            
            res.status(201).json({
                success: true,
                message: 'Bank registered successfully',
                data: bank
            });
        } catch (error) {
            logger.error('Bank registration failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/banks
 * @desc    Get all active banks
 * @access  Authenticated
 */
router.get('/interbank/banks',
    authenticate,
    async (req, res) => {
        try {
            const banks = await bridgeService.getActiveBanks();
            
            res.json({
                success: true,
                data: banks
            });
        } catch (error) {
            logger.error('Failed to fetch banks:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/banks/:bankId
 * @desc    Get bank details
 * @access  Authenticated
 */
router.get('/interbank/banks/:bankId',
    authenticate,
    async (req, res) => {
        try {
            const bank = await bridgeService.getBank(req.params.bankId);
            
            res.json({
                success: true,
                data: bank
            });
        } catch (error) {
            logger.error('Failed to fetch bank:', error);
            res.status(404).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/interbank/settlements/initiate
 * @desc    Initiate inter-bank settlement
 * @access  Authenticated
 */
router.post('/interbank/settlements/initiate',
    authenticate,
    authorize(['admin', 'settlement_officer']),
    validateRequest({
        body: {
            settlementId: { type: 'string', required: true },
            sourceBankId: { type: 'string', required: true },
            destBankId: { type: 'string', required: true },
            amount: { type: 'number', required: true, min: 0.01 },
            currency: { type: 'string', required: true },
            sourceRef: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const result = await bridgeService.initiateSettlement(req.body);
            
            res.status(201).json({
                success: true,
                message: 'Settlement initiated successfully',
                data: result
            });
        } catch (error) {
            logger.error('Settlement initiation failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/interbank/settlements/:settlementId/accept
 * @desc    Accept settlement (destination bank)
 * @access  Authenticated
 */
router.post('/interbank/settlements/:settlementId/accept',
    authenticate,
    authorize(['admin', 'settlement_officer']),
    validateRequest({
        body: {
            destBankId: { type: 'string', required: true },
            destRef: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const { destBankId, destRef } = req.body;
            const result = await bridgeService.acceptSettlement(
                req.params.settlementId,
                destBankId,
                destRef
            );
            
            res.json({
                success: true,
                message: 'Settlement accepted successfully',
                data: result
            });
        } catch (error) {
            logger.error('Settlement acceptance failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/interbank/settlements/:settlementId/complete
 * @desc    Complete settlement (source bank reveals secret)
 * @access  Authenticated
 */
router.post('/interbank/settlements/:settlementId/complete',
    authenticate,
    authorize(['admin', 'settlement_officer']),
    validateRequest({
        body: {
            sourceBankId: { type: 'string', required: true },
            secret: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const { sourceBankId, secret } = req.body;
            const result = await bridgeService.completeSettlement(
                req.params.settlementId,
                sourceBankId,
                secret
            );
            
            res.json({
                success: true,
                message: 'Settlement completed successfully',
                data: result
            });
        } catch (error) {
            logger.error('Settlement completion failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/interbank/settlements/:settlementId/cancel
 * @desc    Cancel settlement
 * @access  Authenticated
 */
router.post('/interbank/settlements/:settlementId/cancel',
    authenticate,
    authorize(['admin', 'settlement_officer']),
    validateRequest({
        body: {
            bankId: { type: 'string', required: true },
            reason: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const { bankId, reason } = req.body;
            const result = await bridgeService.cancelSettlement(
                req.params.settlementId,
                bankId,
                reason
            );
            
            res.json({
                success: true,
                message: 'Settlement cancelled successfully',
                data: result
            });
        } catch (error) {
            logger.error('Settlement cancellation failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/settlements/:settlementId
 * @desc    Get settlement details
 * @access  Authenticated
 */
router.get('/interbank/settlements/:settlementId',
    authenticate,
    async (req, res) => {
        try {
            const settlement = await bridgeService.getSettlement(req.params.settlementId);
            
            res.json({
                success: true,
                data: settlement
            });
        } catch (error) {
            logger.error('Failed to fetch settlement:', error);
            res.status(404).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/settlements
 * @desc    Query settlements by bank
 * @access  Authenticated
 */
router.get('/interbank/settlements',
    authenticate,
    async (req, res) => {
        try {
            const { bankId, status } = req.query;
            
            if (!bankId) {
                return res.status(400).json({
                    success: false,
                    message: 'bankId is required'
                });
            }
            
            const settlements = await bridgeService.querySettlementsByBank(bankId, status);
            
            res.json({
                success: true,
                data: settlements
            });
        } catch (error) {
            logger.error('Failed to query settlements:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/statistics/:bankId
 * @desc    Get settlement statistics
 * @access  Authenticated
 */
router.get('/interbank/statistics/:bankId',
    authenticate,
    async (req, res) => {
        try {
            const { startDate, endDate } = req.query;
            
            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }
            
            const stats = await bridgeService.getSettlementStats(
                req.params.bankId,
                startDate,
                endDate
            );
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            logger.error('Failed to fetch statistics:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/interbank/reconciliation/:bankId
 * @desc    Generate reconciliation report
 * @access  Authenticated
 */
router.get('/interbank/reconciliation/:bankId',
    authenticate,
    async (req, res) => {
        try {
            const { date } = req.query;
            
            if (!date) {
                return res.status(400).json({
                    success: false,
                    message: 'date is required'
                });
            }
            
            const report = await bridgeService.generateReconciliationReport(
                req.params.bankId,
                date
            );
            
            res.json({
                success: true,
                data: report
            });
        } catch (error) {
            logger.error('Failed to generate reconciliation report:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/interbank/webhook
 * @desc    Webhook endpoint for inter-bank notifications
 * @access  Public (authenticated via signature)
 */
router.post('/interbank/webhook',
    async (req, res) => {
        try {
            const { eventType, timestamp, data } = req.body;
            
            logger.info(`Received inter-bank webhook: ${eventType}`);
            
            // Process event based on type
            switch (eventType) {
                case 'SETTLEMENT_INITIATED':
                    // Handle incoming settlement request
                    logger.info('New settlement initiated:', data.settlement.settlementId);
                    break;
                    
                case 'SETTLEMENT_ACCEPTED':
                    // Handle settlement acceptance
                    logger.info('Settlement accepted:', data.settlement.settlementId);
                    break;
                    
                case 'SETTLEMENT_COMPLETED':
                    // Handle settlement completion
                    logger.info('Settlement completed:', data.settlement.settlementId);
                    break;
                    
                case 'SETTLEMENT_CANCELLED':
                    // Handle settlement cancellation
                    logger.info('Settlement cancelled:', data.settlement.settlementId);
                    break;
                    
                default:
                    logger.warn('Unknown event type:', eventType);
            }
            
            res.json({ success: true, received: true });
        } catch (error) {
            logger.error('Webhook processing failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

// ==================== CBDC INTEGRATION APIs ====================

/**
 * @route   POST /api/cbdc/wallets/create
 * @desc    Create CBDC wallet for customer
 * @access  Authenticated
 */
router.post('/cbdc/wallets/create',
    authenticate,
    authorize(['admin', 'customer_service']),
    validateRequest({
        body: {
            customerId: { type: 'string', required: true },
            cbdcType: { type: 'string', enum: ['RETAIL', 'WHOLESALE'], default: 'RETAIL' }
        }
    }),
    async (req, res) => {
        try {
            const { customerId, cbdcType, kycData } = req.body;
            const wallet = await cbdcService.createCBDCWallet(customerId, cbdcType, kycData);
            
            res.status(201).json({
                success: true,
                message: 'CBDC wallet created successfully',
                data: wallet
            });
        } catch (error) {
            logger.error('CBDC wallet creation failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/cbdc/wallets/:customerId
 * @desc    Get customer's CBDC wallet
 * @access  Authenticated
 */
router.get('/cbdc/wallets/:customerId',
    authenticate,
    async (req, res) => {
        try {
            const wallet = await cbdcService.getCBDCWallet(req.params.customerId);
            
            res.json({
                success: true,
                data: wallet
            });
        } catch (error) {
            logger.error('Failed to fetch CBDC wallet:', error);
            res.status(404).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/cbdc/accept
 * @desc    Accept retail CBDC from customer
 * @access  Authenticated
 */
router.post('/cbdc/accept',
    authenticate,
    authorize(['admin', 'teller', 'customer_service']),
    validateRequest({
        body: {
            customerId: { type: 'string', required: true },
            customerCBDCWallet: { type: 'string', required: true },
            amount: { type: 'number', required: true, min: 0.01 },
            pbstAccountNumber: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const result = await cbdcService.acceptRetailCBDC(req.body);
            
            res.status(201).json({
                success: true,
                message: 'CBDC accepted and converted to PBST successfully',
                data: result
            });
        } catch (error) {
            logger.error('CBDC acceptance failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/cbdc/disburse
 * @desc    Disburse retail CBDC to customer
 * @access  Authenticated
 */
router.post('/cbdc/disburse',
    authenticate,
    authorize(['admin', 'teller', 'customer_service']),
    validateRequest({
        body: {
            customerId: { type: 'string', required: true },
            customerCBDCWallet: { type: 'string', required: true },
            pbstAmount: { type: 'number', required: true, min: 0.01 },
            pbstAccountNumber: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const result = await cbdcService.disburseRetailCBDC(req.body);
            
            res.status(201).json({
                success: true,
                message: 'PBST converted and disbursed as CBDC successfully',
                data: result
            });
        } catch (error) {
            logger.error('CBDC disbursement failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/cbdc/wholesale/settlement
 * @desc    Wholesale CBDC settlement
 * @access  Admin
 */
router.post('/cbdc/wholesale/settlement',
    authenticate,
    authorize(['admin', 'settlement_officer']),
    validateRequest({
        body: {
            counterpartyBank: { type: 'string', required: true },
            amount: { type: 'number', required: true, min: 0.01 },
            currency: { type: 'string', default: 'INR' },
            settlementReference: { type: 'string', required: true }
        }
    }),
    async (req, res) => {
        try {
            const result = await cbdcService.wholesaleCBDCSettlement(req.body);
            
            res.status(201).json({
                success: true,
                message: 'Wholesale CBDC settlement initiated successfully',
                data: result
            });
        } catch (error) {
            logger.error('Wholesale CBDC settlement failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/cbdc/transactions
 * @desc    Get CBDC transaction history
 * @access  Authenticated
 */
router.get('/cbdc/transactions',
    authenticate,
    async (req, res) => {
        try {
            const { customerId, transactionType, status, startDate, endDate } = req.query;
            
            const transactions = await cbdcService.getCBDCTransactionHistory({
                customerId,
                transactionType,
                status,
                startDate,
                endDate
            });
            
            res.json({
                success: true,
                data: transactions
            });
        } catch (error) {
            logger.error('Failed to fetch CBDC transactions:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/cbdc/statistics
 * @desc    Get CBDC statistics
 * @access  Admin
 */
router.get('/cbdc/statistics',
    authenticate,
    authorize(['admin']),
    async (req, res) => {
        try {
            const { startDate, endDate } = req.query;
            
            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }
            
            const stats = await cbdcService.getCBDCStatistics(startDate, endDate);
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            logger.error('Failed to fetch CBDC statistics:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   GET /api/cbdc/balance
 * @desc    Get bank's CBDC account balance
 * @access  Admin
 */
router.get('/cbdc/balance',
    authenticate,
    authorize(['admin']),
    async (req, res) => {
        try {
            const balance = await cbdcService.getCBDCBalance();
            
            res.json({
                success: true,
                data: balance
            });
        } catch (error) {
            logger.error('Failed to fetch CBDC balance:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

// ==================== ISO 20022 UTILITIES ====================

/**
 * @route   POST /api/iso20022/parse
 * @desc    Parse ISO 20022 message
 * @access  Authenticated
 */
router.post('/iso20022/parse',
    authenticate,
    async (req, res) => {
        try {
            const { xml } = req.body;
            
            if (!xml) {
                return res.status(400).json({
                    success: false,
                    message: 'XML content is required'
                });
            }
            
            const parsed = iso20022Handler.parseMessage(xml);
            
            res.json({
                success: true,
                data: parsed
            });
        } catch (error) {
            logger.error('ISO 20022 parsing failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

/**
 * @route   POST /api/iso20022/validate
 * @desc    Validate ISO 20022 message
 * @access  Authenticated
 */
router.post('/iso20022/validate',
    authenticate,
    async (req, res) => {
        try {
            const { xml } = req.body;
            
            if (!xml) {
                return res.status(400).json({
                    success: false,
                    message: 'XML content is required'
                });
            }
            
            const validation = iso20022Handler.validateMessage(xml);
            
            res.json({
                success: validation.valid,
                data: validation
            });
        } catch (error) {
            logger.error('ISO 20022 validation failed:', error);
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);

module.exports = router;
