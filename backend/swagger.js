/**
 * PBST Banking System - API Documentation (Swagger/OpenAPI)
 * 
 * Comprehensive API documentation for all endpoints
 * 
 * Author: MiniMax Agent
 * Created: 2025-11-21
 */

const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'PBST Banking System API',
            version: '2.0.0',
            description: `
# PBST (Private Bank Settlement Token) API Documentation

Enterprise-grade blockchain-based banking settlement system built on Hyperledger Fabric.

## Features

### Core Banking
- Internal settlements (branch-to-branch)
- Customer account management
- Transaction processing
- Balance inquiries

### Integration & Interoperability
- **CBS Integration:** Finacle, Flexcube, BaNCS, T24
- **Payment Channels:** UPI, IMPS, NEFT, RTGS
- **Payment Gateways:** Razorpay, Paytm, PhonePe, BBPS

### Security
- **Quantum-Resistant Cryptography:** CRYSTALS-Kyber, Dilithium, SPHINCS+
- **Hybrid Encryption:** Classical + Post-Quantum algorithms
- **JWT Authentication:** Secure token-based auth

### Analytics & BI
- **Predictive Analytics:** Settlement forecasting, ATM cash demand, anomaly detection
- **Report Builder:** 15+ pre-built templates, custom reports
- **AI/ML Models:** TensorFlow.js, Brain.js

### Inter-Bank & CBDC
- **Inter-Bank Bridge:** Atomic swaps, escrow-based settlement
- **CBDC Integration:** RBI Digital Rupee (Retail + Wholesale)
- **ISO 20022:** Standard financial messaging

## Authentication

All API endpoints (except public ones) require JWT authentication.

Include the JWT token in the Authorization header:
\`\`\`
Authorization: Bearer <your_jwt_token>
\`\`\`

## Base URL

- **Development:** http://localhost:3000/api
- **Production:** https://api.pbst.com/api

## Rate Limiting

- **Standard:** 100 requests per 15 minutes
- **Authenticated:** 1000 requests per 15 minutes

## Support

- **Email:** support@pbst.com
- **Documentation:** https://docs.pbst.com
- **GitHub:** https://github.com/pbst/backend
            `,
            contact: {
                name: 'PBST Support',
                email: 'support@pbst.com',
                url: 'https://pbst.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Development server'
            },
            {
                url: 'https://api.pbst.com',
                description: 'Production server'
            },
            {
                url: 'https://staging-api.pbst.com',
                description: 'Staging server'
            }
        ],
        tags: [
            {
                name: 'Authentication',
                description: 'User authentication and authorization'
            },
            {
                name: 'Accounts',
                description: 'Account management operations'
            },
            {
                name: 'Transactions',
                description: 'Transaction processing and history'
            },
            {
                name: 'Settlements',
                description: 'Settlement operations'
            },
            {
                name: 'Quantum Cryptography',
                description: 'Post-quantum cryptographic operations'
            },
            {
                name: 'Analytics',
                description: 'Predictive analytics and forecasting'
            },
            {
                name: 'Reports',
                description: 'Report generation and management'
            },
            {
                name: 'Inter-Bank',
                description: 'Inter-bank settlement bridge operations'
            },
            {
                name: 'CBDC',
                description: 'Central Bank Digital Currency integration'
            },
            {
                name: 'CBS Integration',
                description: 'Core Banking System integration'
            },
            {
                name: 'Payment Channels',
                description: 'UPI, IMPS, NEFT, RTGS operations'
            },
            {
                name: 'Payment Gateways',
                description: 'Payment gateway integrations'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Enter JWT token obtained from login endpoint'
                },
                apiKey: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'X-API-Key',
                    description: 'API Key for service-to-service authentication'
                }
            },
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Error message description'
                        },
                        code: {
                            type: 'string',
                            example: 'ERROR_CODE'
                        }
                    }
                },
                Success: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Operation completed successfully'
                        },
                        data: {
                            type: 'object'
                        }
                    }
                },
                User: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            example: 'user_123456'
                        },
                        username: {
                            type: 'string',
                            example: 'john.doe'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'john.doe@bank.com'
                        },
                        role: {
                            type: 'string',
                            enum: ['admin', 'teller', 'customer_service', 'settlement_officer', 'auditor'],
                            example: 'teller'
                        },
                        status: {
                            type: 'string',
                            enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
                            example: 'ACTIVE'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                },
                Account: {
                    type: 'object',
                    properties: {
                        accountNumber: {
                            type: 'string',
                            example: 'ACC1234567890'
                        },
                        accountType: {
                            type: 'string',
                            enum: ['SAVINGS', 'CURRENT', 'LOAN'],
                            example: 'SAVINGS'
                        },
                        balance: {
                            type: 'number',
                            format: 'decimal',
                            example: 50000.00
                        },
                        currency: {
                            type: 'string',
                            example: 'INR'
                        },
                        status: {
                            type: 'string',
                            enum: ['ACTIVE', 'FROZEN', 'CLOSED'],
                            example: 'ACTIVE'
                        },
                        customerId: {
                            type: 'string',
                            example: 'CUST123456'
                        },
                        branchCode: {
                            type: 'string',
                            example: 'BR001'
                        }
                    }
                },
                Transaction: {
                    type: 'object',
                    properties: {
                        transactionId: {
                            type: 'string',
                            example: 'TXN20251121123456'
                        },
                        type: {
                            type: 'string',
                            enum: ['DEBIT', 'CREDIT', 'TRANSFER'],
                            example: 'TRANSFER'
                        },
                        amount: {
                            type: 'number',
                            format: 'decimal',
                            example: 5000.00
                        },
                        currency: {
                            type: 'string',
                            example: 'INR'
                        },
                        fromAccount: {
                            type: 'string',
                            example: 'ACC1234567890'
                        },
                        toAccount: {
                            type: 'string',
                            example: 'ACC0987654321'
                        },
                        status: {
                            type: 'string',
                            enum: ['PENDING', 'COMPLETED', 'FAILED', 'REVERSED'],
                            example: 'COMPLETED'
                        },
                        timestamp: {
                            type: 'string',
                            format: 'date-time'
                        },
                        blockchainTxId: {
                            type: 'string',
                            example: '0x1234567890abcdef...'
                        }
                    }
                },
                Settlement: {
                    type: 'object',
                    properties: {
                        settlementId: {
                            type: 'string',
                            example: 'SET20251121001'
                        },
                        sourceBranch: {
                            type: 'string',
                            example: 'BR001'
                        },
                        destBranch: {
                            type: 'string',
                            example: 'BR002'
                        },
                        amount: {
                            type: 'number',
                            format: 'decimal',
                            example: 100000.00
                        },
                        status: {
                            type: 'string',
                            enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'],
                            example: 'COMPLETED'
                        },
                        initiatedAt: {
                            type: 'string',
                            format: 'date-time'
                        },
                        completedAt: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                },
                InterbankSettlement: {
                    type: 'object',
                    properties: {
                        settlementId: {
                            type: 'string',
                            example: 'IB-SET-20251121001'
                        },
                        sourceBankId: {
                            type: 'string',
                            example: 'BANK001'
                        },
                        destBankId: {
                            type: 'string',
                            example: 'BANK002'
                        },
                        amount: {
                            type: 'number',
                            format: 'decimal',
                            example: 1000000.00
                        },
                        currency: {
                            type: 'string',
                            example: 'INR'
                        },
                        status: {
                            type: 'string',
                            enum: ['INITIATED', 'ACCEPTED', 'COMPLETED', 'CANCELLED'],
                            example: 'COMPLETED'
                        },
                        hashLock: {
                            type: 'string',
                            example: '0x1234567890abcdef...'
                        },
                        timeLock: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                },
                CBDCTransaction: {
                    type: 'object',
                    properties: {
                        transactionId: {
                            type: 'string',
                            example: 'CBDC-20251121001'
                        },
                        transactionType: {
                            type: 'string',
                            enum: ['ACCEPT', 'DISBURSE', 'WHOLESALE_SETTLEMENT'],
                            example: 'ACCEPT'
                        },
                        cbdcType: {
                            type: 'string',
                            enum: ['RETAIL', 'WHOLESALE'],
                            example: 'RETAIL'
                        },
                        amount: {
                            type: 'number',
                            format: 'decimal',
                            example: 10000.00
                        },
                        customerId: {
                            type: 'string',
                            example: 'CUST123456'
                        },
                        cbdcWallet: {
                            type: 'string',
                            example: 'CBDC-WALLET-123456'
                        },
                        status: {
                            type: 'string',
                            enum: ['PENDING', 'COMPLETED', 'FAILED'],
                            example: 'COMPLETED'
                        },
                        conversionRate: {
                            type: 'number',
                            format: 'decimal',
                            example: 1.000000
                        },
                        fee: {
                            type: 'number',
                            format: 'decimal',
                            example: 10.00
                        }
                    }
                },
                QuantumKey: {
                    type: 'object',
                    properties: {
                        keyId: {
                            type: 'string',
                            example: 'QK-20251121001'
                        },
                        algorithm: {
                            type: 'string',
                            enum: ['KYBER-512', 'KYBER-768', 'KYBER-1024', 'DILITHIUM-2', 'DILITHIUM-3', 'DILITHIUM-5', 'SPHINCS-128', 'SPHINCS-256'],
                            example: 'KYBER-768'
                        },
                        keyType: {
                            type: 'string',
                            enum: ['ENCRYPTION', 'SIGNATURE'],
                            example: 'ENCRYPTION'
                        },
                        publicKey: {
                            type: 'string',
                            example: 'base64_encoded_public_key'
                        },
                        status: {
                            type: 'string',
                            enum: ['ACTIVE', 'ROTATED', 'REVOKED'],
                            example: 'ACTIVE'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time'
                        },
                        expiresAt: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                },
                PredictionResult: {
                    type: 'object',
                    properties: {
                        predictionId: {
                            type: 'string',
                            example: 'PRED-20251121001'
                        },
                        modelType: {
                            type: 'string',
                            enum: ['SETTLEMENT_FORECAST', 'ATM_DEMAND', 'ANOMALY_DETECTION', 'CHURN_PREDICTION'],
                            example: 'SETTLEMENT_FORECAST'
                        },
                        predictions: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    date: {
                                        type: 'string',
                                        format: 'date'
                                    },
                                    value: {
                                        type: 'number'
                                    },
                                    confidence: {
                                        type: 'number',
                                        format: 'decimal',
                                        example: 0.95
                                    }
                                }
                            }
                        },
                        accuracy: {
                            type: 'number',
                            format: 'decimal',
                            example: 0.92
                        },
                        generatedAt: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                },
                Report: {
                    type: 'object',
                    properties: {
                        reportId: {
                            type: 'string',
                            example: 'RPT-20251121001'
                        },
                        templateId: {
                            type: 'string',
                            example: 'DAILY_SETTLEMENT_SUMMARY'
                        },
                        title: {
                            type: 'string',
                            example: 'Daily Settlement Summary Report'
                        },
                        format: {
                            type: 'string',
                            enum: ['PDF', 'EXCEL', 'CSV', 'JSON'],
                            example: 'PDF'
                        },
                        status: {
                            type: 'string',
                            enum: ['PENDING', 'GENERATING', 'COMPLETED', 'FAILED'],
                            example: 'COMPLETED'
                        },
                        fileUrl: {
                            type: 'string',
                            example: '/reports/RPT-20251121001.pdf'
                        },
                        generatedAt: {
                            type: 'string',
                            format: 'date-time'
                        }
                    }
                }
            },
            responses: {
                UnauthorizedError: {
                    description: 'Access token is missing or invalid',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            },
                            example: {
                                success: false,
                                message: 'Unauthorized - Invalid or missing token',
                                code: 'UNAUTHORIZED'
                            }
                        }
                    }
                },
                ForbiddenError: {
                    description: 'User does not have permission to access this resource',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            },
                            example: {
                                success: false,
                                message: 'Forbidden - Insufficient permissions',
                                code: 'FORBIDDEN'
                            }
                        }
                    }
                },
                NotFoundError: {
                    description: 'Resource not found',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            },
                            example: {
                                success: false,
                                message: 'Resource not found',
                                code: 'NOT_FOUND'
                            }
                        }
                    }
                },
                ValidationError: {
                    description: 'Validation error',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            },
                            example: {
                                success: false,
                                message: 'Validation failed',
                                code: 'VALIDATION_ERROR',
                                errors: [
                                    {
                                        field: 'amount',
                                        message: 'Amount must be greater than 0'
                                    }
                                ]
                            }
                        }
                    }
                },
                ServerError: {
                    description: 'Internal server error',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            },
                            example: {
                                success: false,
                                message: 'Internal server error',
                                code: 'INTERNAL_ERROR'
                            }
                        }
                    }
                }
            }
        },
        security: [
            {
                bearerAuth: []
            }
        ]
    },
    apis: [
        './backend/**/*-api.js',
        './backend/routes/*.js',
        './backend/controllers/*.js'
    ]
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
