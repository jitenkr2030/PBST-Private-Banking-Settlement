# Hyperledger Fabric Gateway SDK - API Documentation

**Version:** 1.0.0  
**Author:** MiniMax Agent  
**Last Updated:** 2025-11-22

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [API Endpoints](#api-endpoints)
   - [Network Management](#network-management)
   - [Blockchain Queries](#blockchain-queries)
   - [Chaincode Operations](#chaincode-operations)
   - [Component Status](#component-status)
   - [Backup Management](#backup-management)
4. [Request/Response Formats](#requestresponse-formats)
5. [Error Handling](#error-handling)
6. [Code Examples](#code-examples)
7. [SDK Integration](#sdk-integration)

---

## Overview

The Fabric Gateway SDK API provides RESTful endpoints for interacting with the Hyperledger Fabric network. It enables:

- Network monitoring and management
- Blockchain data queries
- Chaincode invocation and queries
- Component health checks
- Backup and restore operations

**Base URL:** `http://localhost:3001/api`

**Supported Formats:** JSON

---

## Authentication

### Wallet-Based Authentication

The API uses Hyperledger Fabric's wallet system for authentication. Identities are stored in the wallet and used to sign transactions.

**Default Identity:** `admin` (TreasuryMSP)

#### Enrollment Process

```javascript
const FabricCAServices = require('fabric-ca-client');
const { Wallets } = require('fabric-network');

// Enroll admin user
const ca = new FabricCAServices('https://ca.treasury.bank.com:7054');
const enrollment = await ca.enroll({
    enrollmentID: 'admin',
    enrollmentSecret: 'adminpw'
});

// Store identity in wallet
const wallet = await Wallets.newFileSystemWallet('./wallet');
const identity = {
    credentials: {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes()
    },
    mspId: 'TreasuryMSP',
    type: 'X.509'
};
await wallet.put('admin', identity);
```

### Connection Profile

Connection profiles define network topology and are required for SDK initialization.

**Location:** `connection-profiles/connection-treasury.json`

---

## API Endpoints

### Network Management

#### 1. Get Network Status

**Endpoint:** `GET /api/network/status`

**Description:** Retrieves the current operational status of the Fabric network.

**Request:**
```http
GET /api/network/status HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "status": "running",
    "details": "All 19 containers running"
}
```

**Status Codes:**
- `200 OK` - Network is operational
- `500 Internal Server Error` - Network error

---

#### 2. Check Network Health

**Endpoint:** `GET /api/network/health`

**Description:** Performs comprehensive health checks on all network components.

**Request:**
```http
GET /api/network/health HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "health": "healthy",
    "details": {
        "peers": 8,
        "orderers": 3,
        "couchdb": 8,
        "cas": 3
    }
}
```

**Health Indicators:**
- `healthy` - All components operational
- `degraded` - Some components down
- `unhealthy` - Critical components down

---

#### 3. Get Resource Usage

**Endpoint:** `GET /api/network/resources`

**Description:** Returns CPU, memory, and disk usage for all containers.

**Request:**
```http
GET /api/network/resources HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "resources": {
        "peer0.treasury.bank.com": {
            "cpu": "12.5%",
            "memory": "256MB / 2GB",
            "disk": "1.2GB"
        },
        "orderer0.bank.com": {
            "cpu": "8.3%",
            "memory": "128MB / 1GB",
            "disk": "512MB"
        }
    }
}
```

---

#### 4. Get Container Logs

**Endpoint:** `GET /api/network/logs/:container`

**Description:** Retrieves logs from a specific container.

**Parameters:**
- `container` (path) - Container name (e.g., `peer0.treasury.bank.com`)
- `lines` (query) - Number of lines to retrieve (default: 100)

**Request:**
```http
GET /api/network/logs/peer0.treasury.bank.com?lines=50 HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "logs": "2025-11-22 18:00:01.123 UTC [gossip.discovery] func1 -> INFO 001 Membership view has changed..."
}
```

---

#### 5. Restart Network

**Endpoint:** `POST /api/network/restart`

**Description:** Performs a graceful restart of the entire network.

**Request:**
```http
POST /api/network/restart HTTP/1.1
Host: localhost:3001
Content-Type: application/json
```

**Response:**
```json
{
    "success": true,
    "message": "Network restarted successfully",
    "details": "All components restarted in 45 seconds"
}
```

**⚠️ Warning:** This operation causes temporary network downtime (~30-60 seconds).

---

### Blockchain Queries

#### 6. Get Blockchain Information

**Endpoint:** `GET /api/blockchain/info/:channel`

**Description:** Retrieves blockchain metadata for a specific channel.

**Parameters:**
- `channel` (path) - Channel name (e.g., `settlement-channel`)

**Request:**
```http
GET /api/blockchain/info/settlement-channel HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "channel": "settlement-channel",
    "info": {
        "height": 245,
        "currentBlockHash": "a7f3c9d8e2b4...",
        "previousBlockHash": "b8e4d0c9f3a5..."
    }
}
```

**Blockchain Metadata:**
- `height` - Total number of blocks
- `currentBlockHash` - Hash of the latest block
- `previousBlockHash` - Hash of the previous block

---

#### 7. Get Block by Number

**Endpoint:** `GET /api/blockchain/block/:channel/:blockNumber`

**Description:** Retrieves detailed information about a specific block.

**Parameters:**
- `channel` (path) - Channel name
- `blockNumber` (path) - Block number (0-indexed)

**Request:**
```http
GET /api/blockchain/block/settlement-channel/123 HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "block": {
        "header": {
            "number": 123,
            "previousHash": "c9e5d1...",
            "dataHash": "d0f6e2..."
        },
        "data": {
            "transactions": [
                {
                    "txId": "a1b2c3d4...",
                    "timestamp": "2025-11-22T18:00:00Z",
                    "creator": "TreasuryMSP",
                    "endorsements": ["TreasuryMSP", "BranchMSP"]
                }
            ]
        },
        "metadata": {
            "transactionFilters": [0, 0, 0]
        }
    }
}
```

**Block Structure:**
- `header` - Block metadata
- `data` - Transaction payloads
- `metadata` - Validation results

---

### Chaincode Operations

#### 8. Query Chaincode

**Endpoint:** `POST /api/chaincode/query`

**Description:** Executes a read-only query against chaincode (does not create transaction).

**Request Body:**
```json
{
    "channel": "settlement-channel",
    "chaincode": "token",
    "function": "queryAllTokens",
    "args": []
}
```

**Request:**
```http
POST /api/chaincode/query HTTP/1.1
Host: localhost:3001
Content-Type: application/json

{
    "channel": "settlement-channel",
    "chaincode": "token",
    "function": "queryToken",
    "args": ["TOKEN001"]
}
```

**Response:**
```json
{
    "success": true,
    "result": {
        "tokenId": "TOKEN001",
        "owner": "TreasuryMSP",
        "amount": 1000000,
        "currency": "USD",
        "status": "active",
        "timestamp": "2025-11-22T10:30:00Z"
    }
}
```

**Query Characteristics:**
- Read-only operation
- No consensus required
- Returns current world state
- Fast execution (~10-50ms)

---

#### 9. Invoke Chaincode

**Endpoint:** `POST /api/chaincode/invoke`

**Description:** Submits a transaction to the blockchain (write operation).

**Request Body:**
```json
{
    "channel": "settlement-channel",
    "chaincode": "token",
    "function": "createToken",
    "args": [
        "TOKEN002",
        "TreasuryMSP",
        "500000",
        "USD"
    ]
}
```

**Request:**
```http
POST /api/chaincode/invoke HTTP/1.1
Host: localhost:3001
Content-Type: application/json

{
    "channel": "settlement-channel",
    "chaincode": "settlement",
    "function": "createSettlement",
    "args": [
        "SETTLE001",
        "TreasuryMSP",
        "BranchMSP",
        "100000"
    ]
}
```

**Response:**
```json
{
    "success": true,
    "result": {
        "txId": "f7a9c2d4e5b8...",
        "status": "committed",
        "blockNumber": 246
    }
}
```

**Transaction Lifecycle:**
1. **Propose** - Send to endorsing peers
2. **Endorse** - Peers simulate and sign
3. **Order** - Orderers sequence transaction
4. **Validate** - Peers validate and commit
5. **Confirm** - Transaction committed to ledger

**Typical Response Time:** 2-5 seconds

---

### Component Status

#### 10. Get Peers Status

**Endpoint:** `GET /api/peers`

**Description:** Returns status of all peer nodes in the network.

**Request:**
```http
GET /api/peers HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "peers": [
        {
            "name": "peer0.treasury.bank.com",
            "status": "running"
        },
        {
            "name": "peer1.treasury.bank.com",
            "status": "running"
        },
        {
            "name": "peer2.treasury.bank.com",
            "status": "running"
        },
        {
            "name": "peer0.branch.bank.com",
            "status": "running"
        },
        {
            "name": "peer1.branch.bank.com",
            "status": "running"
        },
        {
            "name": "peer2.branch.bank.com",
            "status": "running"
        },
        {
            "name": "peer0.compliance.bank.com",
            "status": "running"
        },
        {
            "name": "peer1.compliance.bank.com",
            "status": "running"
        }
    ]
}
```

**Peer Status Values:**
- `running` - Peer is operational
- `stopped` - Peer is not running
- `error` - Peer has errors

---

#### 11. Get Orderers Status

**Endpoint:** `GET /api/orderers`

**Description:** Returns status of all ordering service nodes.

**Request:**
```http
GET /api/orderers HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "orderers": [
        {
            "name": "orderer0.bank.com",
            "status": "running"
        },
        {
            "name": "orderer1.bank.com",
            "status": "running"
        },
        {
            "name": "orderer2.bank.com",
            "status": "running"
        }
    ]
}
```

**Raft Consensus:** Requires majority (2 out of 3) for operation.

---

#### 12. Get Channels

**Endpoint:** `GET /api/channels`

**Description:** Lists all channels and participating organizations.

**Request:**
```http
GET /api/channels HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "channels": [
        {
            "name": "settlement-channel",
            "organizations": ["TreasuryMSP", "BranchMSP", "ComplianceMSP"]
        },
        {
            "name": "reconciliation-channel",
            "organizations": ["TreasuryMSP", "BranchMSP"]
        },
        {
            "name": "audit-channel",
            "organizations": ["TreasuryMSP", "ComplianceMSP"]
        }
    ]
}
```

**Channel Configuration:**
- Each channel maintains separate ledger
- Organizations can participate in multiple channels
- Privacy achieved through channel segregation

---

### Backup Management

#### 13. Create Backup

**Endpoint:** `POST /api/backup/create`

**Description:** Creates a compressed backup of all network data.

**Request:**
```http
POST /api/backup/create HTTP/1.1
Host: localhost:3001
Content-Type: application/json
```

**Response:**
```json
{
    "success": true,
    "message": "Backup created successfully",
    "details": {
        "filename": "fabric-backup-20251122-180000.tar.gz",
        "size": "2.3GB",
        "location": "/opt/fabric-network/backups/"
    }
}
```

**Backup Contents:**
- Peer ledger data
- CouchDB state database
- Orderer data
- Channel configurations
- Chaincode packages

**Retention:** Automatic cleanup after 30 days

---

#### 14. List Backups

**Endpoint:** `GET /api/backup/list`

**Description:** Lists all available backups with metadata.

**Request:**
```http
GET /api/backup/list HTTP/1.1
Host: localhost:3001
```

**Response:**
```json
{
    "success": true,
    "backups": [
        {
            "filename": "fabric-backup-20251122-180000.tar.gz",
            "size": "2.3GB",
            "created": "2025-11-22T18:00:00Z",
            "verified": true
        },
        {
            "filename": "fabric-backup-20251121-180000.tar.gz",
            "size": "2.1GB",
            "created": "2025-11-21T18:00:00Z",
            "verified": true
        }
    ]
}
```

---

## Request/Response Formats

### Standard Response Structure

All API responses follow this structure:

```json
{
    "success": boolean,
    "data": object | array,
    "error": string (only on failure),
    "timestamp": "ISO 8601 datetime"
}
```

### Content Types

**Request:** `application/json`  
**Response:** `application/json`

### Date Format

All timestamps use ISO 8601 format: `2025-11-22T18:00:00Z`

---

## Error Handling

### Error Response Structure

```json
{
    "success": false,
    "error": "Detailed error message",
    "code": "ERROR_CODE",
    "timestamp": "2025-11-22T18:00:00Z"
}
```

### Common Error Codes

| Code | Description | HTTP Status |
|------|-------------|-------------|
| `NETWORK_DOWN` | Network components unavailable | 503 |
| `INVALID_CHANNEL` | Channel does not exist | 404 |
| `CHAINCODE_ERROR` | Chaincode execution failed | 500 |
| `ENDORSEMENT_FAILED` | Insufficient endorsements | 400 |
| `TIMEOUT` | Operation timed out | 408 |
| `INVALID_PARAMS` | Missing/invalid parameters | 400 |
| `AUTH_FAILED` | Authentication failed | 401 |
| `PERMISSION_DENIED` | Insufficient permissions | 403 |

### Error Examples

#### Missing Parameters
```json
{
    "success": false,
    "error": "Missing required parameters: channel, chaincode, function",
    "code": "INVALID_PARAMS"
}
```

#### Chaincode Error
```json
{
    "success": false,
    "error": "Token with ID TOKEN001 already exists",
    "code": "CHAINCODE_ERROR",
    "chaincode": "token",
    "function": "createToken"
}
```

#### Network Timeout
```json
{
    "success": false,
    "error": "Transaction timeout after 30 seconds",
    "code": "TIMEOUT",
    "txId": "a1b2c3d4..."
}
```

---

## Code Examples

### Node.js SDK Integration

#### Initialize Connection

```javascript
const { Gateway, Wallets } = require('fabric-network');
const fs = require('fs');
const path = require('path');

async function connectToFabric() {
    // Load connection profile
    const ccpPath = path.resolve(__dirname, 'connection-treasury.json');
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
    
    // Load wallet
    const walletPath = path.join(__dirname, 'wallet');
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    
    // Connect to gateway
    const gateway = new Gateway();
    await gateway.connect(ccp, {
        wallet,
        identity: 'admin',
        discovery: { enabled: true, asLocalhost: false }
    });
    
    return gateway;
}
```

#### Query Chaincode

```javascript
async function queryToken(tokenId) {
    const gateway = await connectToFabric();
    
    try {
        // Get network
        const network = await gateway.getNetwork('settlement-channel');
        
        // Get contract
        const contract = network.getContract('token');
        
        // Query
        const result = await contract.evaluateTransaction('queryToken', tokenId);
        const token = JSON.parse(result.toString());
        
        console.log('Token:', token);
        return token;
    } finally {
        gateway.disconnect();
    }
}

// Usage
queryToken('TOKEN001')
    .then(token => console.log('Retrieved token:', token))
    .catch(err => console.error('Error:', err));
```

#### Invoke Chaincode

```javascript
async function createToken(tokenId, owner, amount, currency) {
    const gateway = await connectToFabric();
    
    try {
        const network = await gateway.getNetwork('settlement-channel');
        const contract = network.getContract('token');
        
        // Submit transaction
        const result = await contract.submitTransaction(
            'createToken',
            tokenId,
            owner,
            amount.toString(),
            currency
        );
        
        console.log('Transaction committed:', result.toString());
        return result.toString();
    } finally {
        gateway.disconnect();
    }
}

// Usage
createToken('TOKEN002', 'TreasuryMSP', 500000, 'USD')
    .then(txId => console.log('Token created, txId:', txId))
    .catch(err => console.error('Error:', err));
```

#### Event Listening

```javascript
async function listenToEvents() {
    const gateway = await connectToFabric();
    const network = await gateway.getNetwork('settlement-channel');
    const contract = network.getContract('token');
    
    // Listen for all contract events
    const listener = async (event) => {
        console.log('Event received:', {
            eventName: event.eventName,
            payload: event.payload.toString(),
            txId: event.transactionId,
            blockNumber: event.blockNumber
        });
    };
    
    await contract.addContractListener(listener);
    
    // Keep connection alive
    console.log('Listening for events... Press Ctrl+C to stop');
}

// Usage
listenToEvents().catch(err => console.error('Error:', err));
```

### Python Integration (via REST API)

```python
import requests
import json

class FabricAPI:
    def __init__(self, base_url='http://localhost:3001/api'):
        self.base_url = base_url
        
    def query_chaincode(self, channel, chaincode, function, args=None):
        """Query chaincode"""
        url = f'{self.base_url}/chaincode/query'
        payload = {
            'channel': channel,
            'chaincode': chaincode,
            'function': function,
            'args': args or []
        }
        
        response = requests.post(url, json=payload)
        response.raise_for_status()
        return response.json()['result']
    
    def invoke_chaincode(self, channel, chaincode, function, args):
        """Invoke chaincode"""
        url = f'{self.base_url}/chaincode/invoke'
        payload = {
            'channel': channel,
            'chaincode': chaincode,
            'function': function,
            'args': args
        }
        
        response = requests.post(url, json=payload)
        response.raise_for_status()
        return response.json()['result']
    
    def get_network_status(self):
        """Get network status"""
        url = f'{self.base_url}/network/status'
        response = requests.get(url)
        response.raise_for_status()
        return response.json()

# Usage example
api = FabricAPI()

# Query token
token = api.query_chaincode(
    channel='settlement-channel',
    chaincode='token',
    function='queryToken',
    args=['TOKEN001']
)
print('Token:', token)

# Create settlement
result = api.invoke_chaincode(
    channel='settlement-channel',
    chaincode='settlement',
    function='createSettlement',
    args=['SETTLE001', 'TreasuryMSP', 'BranchMSP', '100000']
)
print('Settlement created:', result)
```

### cURL Examples

#### Query Token
```bash
curl -X POST http://localhost:3001/api/chaincode/query \
  -H "Content-Type: application/json" \
  -d '{
    "channel": "settlement-channel",
    "chaincode": "token",
    "function": "queryToken",
    "args": ["TOKEN001"]
  }'
```

#### Create Settlement
```bash
curl -X POST http://localhost:3001/api/chaincode/invoke \
  -H "Content-Type: application/json" \
  -d '{
    "channel": "settlement-channel",
    "chaincode": "settlement",
    "function": "createSettlement",
    "args": ["SETTLE001", "TreasuryMSP", "BranchMSP", "100000"]
  }'
```

#### Get Blockchain Info
```bash
curl http://localhost:3001/api/blockchain/info/settlement-channel
```

#### Create Backup
```bash
curl -X POST http://localhost:3001/api/backup/create
```

---

## SDK Integration

### Installation

```bash
npm install fabric-network fabric-ca-client
```

### Environment Setup

```bash
# Set Fabric binaries path
export PATH=$PATH:$HOME/fabric-samples/bin

# Set connection profile
export FABRIC_CONNECTION_PROFILE=/opt/fabric-network/connection-profiles/connection-treasury.json

# Set wallet path
export FABRIC_WALLET_PATH=/opt/fabric-network/wallet
```

### Complete Integration Example

```javascript
const express = require('express');
const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const fs = require('fs');
const path = require('path');

class FabricClient {
    constructor(ccpPath, walletPath) {
        this.ccpPath = ccpPath;
        this.walletPath = walletPath;
        this.gateway = null;
    }
    
    async initialize() {
        // Load connection profile
        this.ccp = JSON.parse(fs.readFileSync(this.ccpPath, 'utf8'));
        
        // Create wallet
        this.wallet = await Wallets.newFileSystemWallet(this.walletPath);
        
        // Enroll admin if not exists
        await this.enrollAdmin();
    }
    
    async enrollAdmin() {
        const identity = await this.wallet.get('admin');
        if (identity) {
            console.log('Admin already enrolled');
            return;
        }
        
        const caInfo = this.ccp.certificateAuthorities['ca.treasury.bank.com'];
        const ca = new FabricCAServices(caInfo.url);
        
        const enrollment = await ca.enroll({
            enrollmentID: 'admin',
            enrollmentSecret: 'adminpw'
        });
        
        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes()
            },
            mspId: 'TreasuryMSP',
            type: 'X.509'
        };
        
        await this.wallet.put('admin', x509Identity);
        console.log('Admin enrolled successfully');
    }
    
    async connect(channelName) {
        this.gateway = new Gateway();
        await this.gateway.connect(this.ccp, {
            wallet: this.wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: false }
        });
        
        return await this.gateway.getNetwork(channelName);
    }
    
    async disconnect() {
        if (this.gateway) {
            this.gateway.disconnect();
        }
    }
    
    async query(channel, chaincode, func, args = []) {
        const network = await this.connect(channel);
        const contract = network.getContract(chaincode);
        
        try {
            const result = await contract.evaluateTransaction(func, ...args);
            return JSON.parse(result.toString());
        } finally {
            await this.disconnect();
        }
    }
    
    async invoke(channel, chaincode, func, args = []) {
        const network = await this.connect(channel);
        const contract = network.getContract(chaincode);
        
        try {
            const result = await contract.submitTransaction(func, ...args);
            return result.toString();
        } finally {
            await this.disconnect();
        }
    }
}

// Express API wrapper
const app = express();
app.use(express.json());

const fabricClient = new FabricClient(
    './connection-profiles/connection-treasury.json',
    './wallet'
);

fabricClient.initialize().then(() => {
    console.log('Fabric client initialized');
    
    app.post('/api/query', async (req, res) => {
        try {
            const { channel, chaincode, function: func, args } = req.body;
            const result = await fabricClient.query(channel, chaincode, func, args);
            res.json({ success: true, result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    app.post('/api/invoke', async (req, res) => {
        try {
            const { channel, chaincode, function: func, args } = req.body;
            const result = await fabricClient.invoke(channel, chaincode, func, args);
            res.json({ success: true, result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    app.listen(3001, () => {
        console.log('API server running on port 3001');
    });
});
```

---

## Best Practices

### 1. Connection Management
- Reuse gateway connections when possible
- Always disconnect after operations
- Implement connection pooling for high-load scenarios

### 2. Error Handling
- Catch and handle all exceptions
- Implement retry logic for transient failures
- Log all errors with transaction context

### 3. Transaction Submission
- Use `evaluateTransaction` for queries (read-only)
- Use `submitTransaction` for state changes (write)
- Implement idempotency for critical operations

### 4. Performance Optimization
- Use event listening instead of polling
- Batch multiple queries when possible
- Enable discovery for dynamic peer selection

### 5. Security
- Store private keys securely (HSM for production)
- Rotate certificates regularly
- Use TLS for all communications
- Implement proper access control

---

## Support and Resources

**Documentation:** See `/fabric-network/README.md`  
**Network Management:** See `/fabric-network/QUICK_REFERENCE.md`  
**Monitoring:** See `/fabric-network/monitoring/README.md`

---

**Document Version:** 1.0.0  
**Last Updated:** 2025-11-22  
**Maintained By:** MiniMax Agent
