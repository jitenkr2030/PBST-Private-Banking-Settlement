/**
 * Real Hyperledger Fabric Gateway Implementation
 * PBST Private Banking Settlement Token System
 * 
 * This module implements actual Fabric SDK integration for production use.
 * Replaces the mock gateway with real blockchain interaction.
 */

const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const path = require('path');
const fs = require('fs');

// Configuration
const config = {
    channelNameSettlement: process.env.CHANNEL_SETTLEMENT || 'settlement-channel',
    channelNameReconciliation: process.env.CHANNEL_RECONCILIATION || 'reconciliation-channel',
    channelNameAudit: process.env.CHANNEL_AUDIT || 'audit-channel',
    connectionProfilePath: process.env.CONNECTION_PROFILE || './fabric-network/connection-treasury.json',
    walletPath: process.env.WALLET_PATH || './wallet',
    identity: process.env.FABRIC_IDENTITY || 'admin',
    mspId: process.env.MSP_ID || 'TreasuryMSP',
    caURL: process.env.CA_URL || 'https://localhost:7054',
    peerURL: process.env.PEER_URL || 'grpcs://localhost:7051',
    ordererURL: process.env.ORDERER_URL || 'grpcs://localhost:7050'
};

// Global gateway instance
let gateway = null;
let wallet = null;

/**
 * Initialize wallet with admin identity
 */
async function initializeWallet() {
    console.log('[FabricGateway] Initializing wallet...');
    
    // Create wallet instance
    wallet = await Wallets.newFileSystemWallet(config.walletPath);
    
    // Check if admin identity already exists
    const adminExists = await wallet.get(config.identity);
    if (adminExists) {
        console.log('[FabricGateway] Admin identity already exists in wallet');
        return;
    }
    
    // Enroll admin user if not exists
    try {
        console.log('[FabricGateway] Enrolling admin user...');
        
        // Load crypto material for admin
        const credPath = path.join(__dirname, '../fabric-network/crypto-config/peerOrganizations/treasury.pbst.com/users/Admin@treasury.pbst.com');
        const cert = fs.readFileSync(path.join(credPath, 'msp/signcerts/Admin@treasury.pbst.com-cert.pem')).toString();
        const key = fs.readFileSync(path.join(credPath, 'msp/keystore/priv_sk')).toString();
        
        const identity = {
            credentials: {
                certificate: cert,
                privateKey: key,
            },
            mspId: config.mspId,
            type: 'X.509',
        };
        
        await wallet.put(config.identity, identity);
        console.log('[FabricGateway] Admin identity enrolled successfully');
        
    } catch (error) {
        console.error(`[FabricGateway] Failed to enroll admin: ${error.message}`);
        throw error;
    }
}

/**
 * Connect to Fabric network
 */
async function connect() {
    try {
        console.log('[FabricGateway] Connecting to Hyperledger Fabric network...');
        
        // Initialize wallet
        await initializeWallet();
        
        // Load connection profile
        let connectionProfile;
        if (fs.existsSync(config.connectionProfilePath)) {
            const ccpJSON = fs.readFileSync(config.connectionProfilePath, 'utf8');
            connectionProfile = JSON.parse(ccpJSON);
        } else {
            // Use default connection profile if file not found
            connectionProfile = getDefaultConnectionProfile();
        }
        
        // Create gateway instance
        gateway = new Gateway();
        
        // Connection options
        const connectionOptions = {
            identity: config.identity,
            wallet: wallet,
            discovery: { enabled: true, asLocalhost: true }
        };
        
        // Connect to gateway
        await gateway.connect(connectionProfile, connectionOptions);
        
        console.log('[FabricGateway] Successfully connected to Fabric network');
        return true;
        
    } catch (error) {
        console.error(`[FabricGateway] Failed to connect: ${error.message}`);
        throw error;
    }
}

/**
 * Disconnect from Fabric network
 */
async function disconnect() {
    try {
        if (gateway) {
            await gateway.disconnect();
            gateway = null;
            console.log('[FabricGateway] Disconnected from Fabric network');
        }
        return true;
    } catch (error) {
        console.error(`[FabricGateway] Disconnect error: ${error.message}`);
        throw error;
    }
}

/**
 * Get contract instance
 */
async function getContract(channelName, chaincodeName) {
    if (!gateway) {
        throw new Error('Gateway not connected. Call connect() first.');
    }
    
    const network = await gateway.getNetwork(channelName);
    const contract = network.getContract(chaincodeName);
    
    return contract;
}

/**
 * Submit a transaction to the chaincode
 */
async function submitTransaction(chaincodeName, functionName, args, channelName = null) {
    try {
        console.log(`[FabricGateway] Submitting transaction: ${chaincodeName}.${functionName}`);
        console.log(`[FabricGateway] Arguments: ${JSON.stringify(args)}`);
        
        // Determine channel based on chaincode
        if (!channelName) {
            channelName = getChannelForChaincode(chaincodeName);
        }
        
        // Get contract
        const contract = await getContract(channelName, chaincodeName);
        
        // Submit transaction
        const result = await contract.submitTransaction(functionName, ...args);
        
        // Parse result
        let parsedResult;
        try {
            parsedResult = JSON.parse(result.toString());
        } catch (e) {
            parsedResult = result.toString();
        }
        
        console.log(`[FabricGateway] Transaction submitted successfully`);
        
        return {
            success: true,
            result: parsedResult,
            timestamp: new Date().toISOString()
        };
        
    } catch (error) {
        console.error(`[FabricGateway] Transaction failed: ${error.message}`);
        throw {
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

/**
 * Evaluate a transaction (query)
 */
async function evaluateTransaction(chaincodeName, functionName, args, channelName = null) {
    try {
        console.log(`[FabricGateway] Evaluating transaction: ${chaincodeName}.${functionName}`);
        
        // Determine channel based on chaincode
        if (!channelName) {
            channelName = getChannelForChaincode(chaincodeName);
        }
        
        // Get contract
        const contract = await getContract(channelName, chaincodeName);
        
        // Evaluate transaction
        const result = await contract.evaluateTransaction(functionName, ...args);
        
        // Parse result
        let parsedResult;
        try {
            parsedResult = JSON.parse(result.toString());
        } catch (e) {
            parsedResult = result.toString();
        }
        
        console.log(`[FabricGateway] Query executed successfully`);
        
        return {
            success: true,
            result: parsedResult,
            timestamp: new Date().toISOString()
        };
        
    } catch (error) {
        console.error(`[FabricGateway] Query failed: ${error.message}`);
        throw {
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

/**
 * Listen for chaincode events
 */
async function addContractListener(chaincodeName, eventName, callback, channelName = null) {
    try {
        // Determine channel based on chaincode
        if (!channelName) {
            channelName = getChannelForChaincode(chaincodeName);
        }
        
        const contract = await getContract(channelName, chaincodeName);
        
        await contract.addContractListener(async (event) => {
            if (event.eventName === eventName) {
                console.log(`[FabricGateway] Event received: ${eventName}`);
                callback(event);
            }
        });
        
        console.log(`[FabricGateway] Listener added for event: ${eventName}`);
        
    } catch (error) {
        console.error(`[FabricGateway] Failed to add listener: ${error.message}`);
        throw error;
    }
}

/**
 * Get channel name for chaincode
 */
function getChannelForChaincode(chaincodeName) {
    const channelMap = {
        'pbst_token': config.channelNameSettlement,
        'pbst_settlement': config.channelNameSettlement,
        'pbst_reconciliation': config.channelNameReconciliation,
        'pbst_audit': config.channelNameAudit
    };
    
    return channelMap[chaincodeName] || config.channelNameSettlement;
}

/**
 * Get default connection profile
 */
function getDefaultConnectionProfile() {
    return {
        name: 'pbst-network',
        version: '1.0.0',
        client: {
            organization: 'Treasury',
            connection: {
                timeout: {
                    peer: {
                        endorser: '300'
                    },
                    orderer: '300'
                }
            }
        },
        organizations: {
            Treasury: {
                mspid: 'TreasuryMSP',
                peers: ['peer0.treasury.pbst.com'],
                certificateAuthorities: ['ca.treasury.pbst.com']
            },
            Branch: {
                mspid: 'BranchMSP',
                peers: ['peer0.branch.pbst.com'],
                certificateAuthorities: ['ca.branch.pbst.com']
            },
            Compliance: {
                mspid: 'ComplianceMSP',
                peers: ['peer0.compliance.pbst.com'],
                certificateAuthorities: ['ca.compliance.pbst.com']
            }
        },
        peers: {
            'peer0.treasury.pbst.com': {
                url: 'grpcs://localhost:7051',
                tlsCACerts: {
                    path: './fabric-network/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt'
                },
                grpcOptions: {
                    'ssl-target-name-override': 'peer0.treasury.pbst.com',
                    'hostnameOverride': 'peer0.treasury.pbst.com'
                }
            },
            'peer0.branch.pbst.com': {
                url: 'grpcs://localhost:9051',
                tlsCACerts: {
                    path: './fabric-network/crypto-config/peerOrganizations/branch.pbst.com/peers/peer0.branch.pbst.com/tls/ca.crt'
                },
                grpcOptions: {
                    'ssl-target-name-override': 'peer0.branch.pbst.com',
                    'hostnameOverride': 'peer0.branch.pbst.com'
                }
            },
            'peer0.compliance.pbst.com': {
                url: 'grpcs://localhost:13051',
                tlsCACerts: {
                    path: './fabric-network/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer0.compliance.pbst.com/tls/ca.crt'
                },
                grpcOptions: {
                    'ssl-target-name-override': 'peer0.compliance.pbst.com',
                    'hostnameOverride': 'peer0.compliance.pbst.com'
                }
            }
        },
        orderers: {
            'orderer0.orderer.pbst.com': {
                url: 'grpcs://localhost:7050',
                tlsCACerts: {
                    path: './fabric-network/crypto-config/ordererOrganizations/orderer.pbst.com/orderers/orderer0.orderer.pbst.com/tls/ca.crt'
                },
                grpcOptions: {
                    'ssl-target-name-override': 'orderer0.orderer.pbst.com',
                    'hostnameOverride': 'orderer0.orderer.pbst.com'
                }
            }
        }
    };
}

/**
 * Create user identity
 */
async function registerUser(username, affiliation = 'treasury.department1') {
    try {
        console.log(`[FabricGateway] Registering user: ${username}`);
        
        // Check if user already exists
        const userExists = await wallet.get(username);
        if (userExists) {
            console.log(`[FabricGateway] User ${username} already exists in wallet`);
            return;
        }
        
        // Get admin identity
        const adminIdentity = await wallet.get(config.identity);
        if (!adminIdentity) {
            throw new Error('Admin identity not found in wallet');
        }
        
        // Register user with CA
        const ca = new FabricCAServices(config.caURL);
        const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
        const adminUser = await provider.getUserContext(adminIdentity, config.identity);
        
        const secret = await ca.register({
            affiliation: affiliation,
            enrollmentID: username,
            role: 'client'
        }, adminUser);
        
        // Enroll user
        const enrollment = await ca.enroll({
            enrollmentID: username,
            enrollmentSecret: secret
        });
        
        const userIdentity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: config.mspId,
            type: 'X.509',
        };
        
        await wallet.put(username, userIdentity);
        console.log(`[FabricGateway] User ${username} registered and enrolled successfully`);
        
    } catch (error) {
        console.error(`[FabricGateway] Failed to register user: ${error.message}`);
        throw error;
    }
}

module.exports = {
    connect,
    disconnect,
    submitTransaction,
    evaluateTransaction,
    addContractListener,
    registerUser,
    config
};
