const express = require('express');
const path = require('path');
const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const { execSync } = require('child_process');
const fs = require('fs');
const yaml = require('js-yaml');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// CORS for development
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// Connection profile path
const ccpPath = path.resolve(__dirname, 'connection-profiles', 'connection-treasury.json');

// Wallet path
const walletPath = path.join(__dirname, 'wallet');

/**
 * Initialize wallet and enroll admin user
 */
async function initializeWallet() {
    try {
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        
        // Check if admin already exists
        const adminExists = await wallet.get('admin');
        if (adminExists) {
            console.log('Admin user already exists in wallet');
            return wallet;
        }

        // Load connection profile
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
        const caInfo = ccp.certificateAuthorities['ca.treasury.bank.com'];
        const ca = new FabricCAServices(caInfo.url);

        // Enroll admin
        const enrollment = await ca.enroll({
            enrollmentID: 'admin',
            enrollmentSecret: 'adminpw'
        });

        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: 'TreasuryMSP',
            type: 'X.509',
        };

        await wallet.put('admin', x509Identity);
        console.log('Successfully enrolled admin user');
        
        return wallet;
    } catch (error) {
        console.error(`Failed to initialize wallet: ${error}`);
        throw error;
    }
}

/**
 * Connect to Fabric Gateway
 */
async function connectToNetwork(channelName = 'settlement-channel') {
    try {
        const wallet = await initializeWallet();
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
        
        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: false }
        });

        const network = await gateway.getNetwork(channelName);
        return { gateway, network };
    } catch (error) {
        console.error(`Failed to connect to network: ${error}`);
        throw error;
    }
}

// ==================== API ENDPOINTS ====================

/**
 * GET /api/network/status - Get network status
 */
app.get('/api/network/status', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./network-manage.sh status', {
            encoding: 'utf8',
            timeout: 10000
        });
        
        res.json({
            success: true,
            status: 'running',
            details: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/network/health - Check network health
 */
app.get('/api/network/health', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./network-manage.sh health', {
            encoding: 'utf8',
            timeout: 10000
        });
        
        res.json({
            success: true,
            health: 'healthy',
            details: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            health: 'unhealthy',
            error: error.message
        });
    }
});

/**
 * GET /api/network/resources - Get resource usage
 */
app.get('/api/network/resources', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./network-manage.sh resources', {
            encoding: 'utf8',
            timeout: 10000
        });
        
        res.json({
            success: true,
            resources: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/network/logs/:container - Get container logs
 */
app.get('/api/network/logs/:container', async (req, res) => {
    try {
        const { container } = req.params;
        const lines = req.query.lines || 100;
        
        const result = execSync(
            `docker logs --tail ${lines} ${container}`,
            { encoding: 'utf8', timeout: 10000 }
        );
        
        res.json({
            success: true,
            logs: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/network/restart - Restart network
 */
app.post('/api/network/restart', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./network-manage.sh restart', {
            encoding: 'utf8',
            timeout: 60000
        });
        
        res.json({
            success: true,
            message: 'Network restarted successfully',
            details: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/blockchain/info/:channel - Get blockchain info
 */
app.get('/api/blockchain/info/:channel', async (req, res) => {
    try {
        const { channel } = req.params;
        const { gateway, network } = await connectToNetwork(channel);
        
        const contract = network.getContract('qscc');
        const resultBytes = await contract.evaluateTransaction('GetChainInfo', channel);
        const result = JSON.parse(resultBytes.toString());
        
        gateway.disconnect();
        
        res.json({
            success: true,
            channel,
            info: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/blockchain/block/:channel/:blockNumber - Get block by number
 */
app.get('/api/blockchain/block/:channel/:blockNumber', async (req, res) => {
    try {
        const { channel, blockNumber } = req.params;
        const { gateway, network } = await connectToNetwork(channel);
        
        const contract = network.getContract('qscc');
        const resultBytes = await contract.evaluateTransaction('GetBlockByNumber', channel, blockNumber);
        const result = JSON.parse(resultBytes.toString());
        
        gateway.disconnect();
        
        res.json({
            success: true,
            block: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/chaincode/invoke - Invoke chaincode
 */
app.post('/api/chaincode/invoke', async (req, res) => {
    try {
        const { channel, chaincode, function: funcName, args } = req.body;
        
        if (!channel || !chaincode || !funcName || !args) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters: channel, chaincode, function, args'
            });
        }
        
        const { gateway, network } = await connectToNetwork(channel);
        const contract = network.getContract(chaincode);
        
        const result = await contract.submitTransaction(funcName, ...args);
        
        gateway.disconnect();
        
        res.json({
            success: true,
            result: result.toString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/chaincode/query - Query chaincode
 */
app.post('/api/chaincode/query', async (req, res) => {
    try {
        const { channel, chaincode, function: funcName, args } = req.body;
        
        if (!channel || !chaincode || !funcName) {
            return res.status(400).json({
                success: false,
                error: 'Missing required parameters: channel, chaincode, function'
            });
        }
        
        const { gateway, network } = await connectToNetwork(channel);
        const contract = network.getContract(chaincode);
        
        const result = await contract.evaluateTransaction(funcName, ...(args || []));
        
        gateway.disconnect();
        
        res.json({
            success: true,
            result: JSON.parse(result.toString())
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/peers - Get all peers status
 */
app.get('/api/peers', async (req, res) => {
    try {
        const peers = [
            'peer0.treasury.bank.com',
            'peer1.treasury.bank.com',
            'peer2.treasury.bank.com',
            'peer0.branch.bank.com',
            'peer1.branch.bank.com',
            'peer2.branch.bank.com',
            'peer0.compliance.bank.com',
            'peer1.compliance.bank.com'
        ];
        
        const peerStatus = peers.map(peer => {
            try {
                execSync(`docker inspect ${peer}`, { encoding: 'utf8' });
                return { name: peer, status: 'running' };
            } catch {
                return { name: peer, status: 'stopped' };
            }
        });
        
        res.json({
            success: true,
            peers: peerStatus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/orderers - Get all orderers status
 */
app.get('/api/orderers', async (req, res) => {
    try {
        const orderers = [
            'orderer0.bank.com',
            'orderer1.bank.com',
            'orderer2.bank.com'
        ];
        
        const ordererStatus = orderers.map(orderer => {
            try {
                execSync(`docker inspect ${orderer}`, { encoding: 'utf8' });
                return { name: orderer, status: 'running' };
            } catch {
                return { name: orderer, status: 'stopped' };
            }
        });
        
        res.json({
            success: true,
            orderers: ordererStatus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/channels - Get all channels
 */
app.get('/api/channels', async (req, res) => {
    try {
        res.json({
            success: true,
            channels: [
                {
                    name: 'settlement-channel',
                    organizations: ['TreasuryMSP', 'BranchMSP', 'ComplianceMSP']
                },
                {
                    name: 'reconciliation-channel',
                    organizations: ['TreasuryMSP', 'BranchMSP']
                },
                {
                    name: 'audit-channel',
                    organizations: ['TreasuryMSP', 'ComplianceMSP']
                }
            ]
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/backup/create - Create backup
 */
app.post('/api/backup/create', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./backup-restore.sh backup', {
            encoding: 'utf8',
            timeout: 120000
        });
        
        res.json({
            success: true,
            message: 'Backup created successfully',
            details: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/backup/list - List all backups
 */
app.get('/api/backup/list', async (req, res) => {
    try {
        const result = execSync('cd /opt/fabric-network/scripts && ./backup-restore.sh list', {
            encoding: 'utf8',
            timeout: 10000
        });
        
        res.json({
            success: true,
            backups: result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Fabric Network Admin UI running on http://localhost:${PORT}`);
    console.log(`📊 API endpoints available at http://localhost:${PORT}/api`);
});

module.exports = app;
