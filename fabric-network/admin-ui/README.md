# Fabric Network Admin UI

A modern web-based administration interface for managing and monitoring Hyperledger Fabric networks.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green)
![License](https://img.shields.io/badge/license-Apache--2.0-orange)

---

## Features

### 📊 **Dashboard**
- Real-time network status monitoring
- Health check indicators
- Active component counts
- Quick action buttons

### 🌐 **Network Management**
- View all peers and orderers
- Check component status
- Monitor channels and organizations
- Container log access

### ⛓️ **Blockchain Explorer**
- Query blockchain metadata
- Retrieve blocks by number
- View transaction details
- Channel-specific exploration

### 💻 **Chaincode Operations**
- Query chaincode functions
- Invoke transactions
- Multi-channel support
- JSON-formatted responses

### 💾 **Backup Management**
- Create full network backups
- List available backups
- Automated retention policies
- Compression and verification

---

## Architecture

```
admin-ui/
├── server.js              # Express API server
├── package.json           # Node.js dependencies
├── public/
│   ├── index.html        # Main UI structure
│   ├── styles.css        # UI styling (SVG icons only)
│   └── app.js            # Frontend JavaScript
└── README.md             # This file
```

### Technology Stack

- **Backend:** Node.js + Express
- **Fabric SDK:** fabric-network 2.5.0
- **Frontend:** Vanilla HTML/CSS/JavaScript
- **Icons:** SVG (no emoji dependencies)
- **API Format:** RESTful JSON

---

## Installation

### Prerequisites

- Node.js 18.0.0 or higher
- Running Hyperledger Fabric network
- Network connection profile
- Admin wallet credentials

### Setup

1. **Install dependencies:**
```bash
cd fabric-network/admin-ui
npm install
```

2. **Configure connection profile:**
Ensure `connection-profiles/connection-treasury.json` exists and points to your network.

3. **Setup wallet:**
The admin identity will be automatically enrolled on first run.

---

## Usage

### Start the Server

```bash
npm start
```

The UI will be available at: **http://localhost:3001**

### Development Mode

For auto-restart on file changes:
```bash
npm run dev
```

### Access the UI

1. Open browser to `http://localhost:3001`
2. Dashboard loads automatically
3. Navigate using the sidebar tabs

---

## UI Guide

### Dashboard Tab

**Purpose:** Overview of network health and status

**Features:**
- Network status indicator (Running/Error)
- Health check status (Healthy/Unhealthy)
- Active peers count
- Active orderers count
- Quick restart button
- Quick backup button

**Actions:**
- Click "Refresh" to update all metrics
- Click "Restart Network" to perform graceful restart (requires confirmation)
- Click "Create Backup" to create immediate backup

---

### Network Tab

**Purpose:** View all network components and their status

**Components Displayed:**

**Peers (8 total):**
- peer0.treasury.bank.com
- peer1.treasury.bank.com
- peer2.treasury.bank.com
- peer0.branch.bank.com
- peer1.branch.bank.com
- peer2.branch.bank.com
- peer0.compliance.bank.com
- peer1.compliance.bank.com

**Orderers (3 total):**
- orderer0.bank.com
- orderer1.bank.com
- orderer2.bank.com

**Channels (3 total):**
- settlement-channel (TreasuryMSP, BranchMSP, ComplianceMSP)
- reconciliation-channel (TreasuryMSP, BranchMSP)
- audit-channel (TreasuryMSP, ComplianceMSP)

**Status Indicators:**
- 🟢 Running (green dot)
- 🔴 Stopped (red dot)

---

### Blockchain Tab

**Purpose:** Explore blockchain data and blocks

**Channel Information Section:**
1. Select channel from dropdown
2. Click "Get Info"
3. View: block height, current hash, previous hash

**Block Explorer Section:**
1. Enter block number (0-indexed)
2. Click "Get Block"
3. View: header, transactions, metadata

**Sample Query:**
- Channel: settlement-channel
- Block: 123
- Result: Full block data with all transactions

---

### Chaincode Tab

**Purpose:** Execute chaincode queries and transactions

#### Query Chaincode (Read-Only)

**Steps:**
1. Select channel (e.g., settlement-channel)
2. Select chaincode (e.g., token)
3. Enter function name (e.g., queryToken)
4. Enter arguments as JSON array (e.g., ["TOKEN001"])
5. Click "Query"

**Example - Query Token:**
```json
Channel: settlement-channel
Chaincode: token
Function: queryToken
Args: ["TOKEN001"]
```

**Response:**
```json
{
  "tokenId": "TOKEN001",
  "owner": "TreasuryMSP",
  "amount": 1000000,
  "currency": "USD",
  "status": "active"
}
```

#### Invoke Chaincode (Write Transaction)

**Steps:**
1. Select channel
2. Select chaincode
3. Enter function name
4. Enter arguments as JSON array
5. Click "Invoke"

**Example - Create Settlement:**
```json
Channel: settlement-channel
Chaincode: settlement
Function: createSettlement
Args: ["SETTLE001", "TreasuryMSP", "BranchMSP", "100000"]
```

**Response:**
```json
{
  "txId": "a1b2c3d4e5f6...",
  "status": "committed",
  "blockNumber": 246
}
```

**⚠️ Warning:** Invoke operations create permanent blockchain transactions.

---

### Backup Tab

**Purpose:** Manage network backups

**Create Backup:**
1. Click "Create New Backup"
2. Wait for completion (may take 30-60 seconds)
3. Backup appears in list

**View Backups:**
1. Click "Refresh List"
2. View all available backups with:
   - Filename
   - Size
   - Creation timestamp
   - Verification status

**Backup Naming:**
Format: `fabric-backup-YYYYMMDD-HHMMSS.tar.gz`

**Retention:**
Backups older than 30 days are automatically cleaned up.

---

## API Endpoints

The admin UI server exposes RESTful API endpoints. See full documentation: `/FABRIC_API_DOCUMENTATION.md`

### Quick Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/network/status` | GET | Network status |
| `/api/network/health` | GET | Health check |
| `/api/network/restart` | POST | Restart network |
| `/api/peers` | GET | All peers status |
| `/api/orderers` | GET | All orderers status |
| `/api/channels` | GET | All channels |
| `/api/blockchain/info/:channel` | GET | Blockchain info |
| `/api/blockchain/block/:channel/:num` | GET | Get block |
| `/api/chaincode/query` | POST | Query chaincode |
| `/api/chaincode/invoke` | POST | Invoke chaincode |
| `/api/backup/create` | POST | Create backup |
| `/api/backup/list` | GET | List backups |

---

## Configuration

### Server Port

Change port in `server.js`:
```javascript
const PORT = process.env.PORT || 3001;
```

Or set environment variable:
```bash
export PORT=8080
npm start
```

### Connection Profile

Edit `connection-profiles/connection-treasury.json` to match your network topology.

### Wallet Path

Default: `./wallet`

Change in `server.js`:
```javascript
const walletPath = path.join(__dirname, 'wallet');
```

---

## Security Considerations

### Production Deployment

1. **Enable HTTPS:**
```javascript
const https = require('https');
const fs = require('fs');

const options = {
    key: fs.readFileSync('private-key.pem'),
    cert: fs.readFileSync('certificate.pem')
};

https.createServer(options, app).listen(3001);
```

2. **Add Authentication:**
Implement JWT or session-based authentication:
```javascript
const jwt = require('jsonwebtoken');

app.use((req, res, next) => {
    const token = req.headers.authorization;
    // Verify token
    next();
});
```

3. **Rate Limiting:**
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

4. **Input Validation:**
```javascript
const { body, validationResult } = require('express-validator');

app.post('/api/chaincode/query',
    body('channel').notEmpty(),
    body('chaincode').notEmpty(),
    body('function').notEmpty(),
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        // Process request
    }
);
```

### Access Control

Implement role-based access control (RBAC):
- **Admin:** Full access to all operations
- **Operator:** Network monitoring and queries only
- **Auditor:** Read-only access to blockchain data

---

## Troubleshooting

### Server Won't Start

**Problem:** Port already in use
```
Error: listen EADDRINUSE :::3001
```

**Solution:**
```bash
# Find process using port
lsof -i :3001

# Kill process or change port
export PORT=3002
npm start
```

---

### Cannot Connect to Network

**Problem:** Gateway connection fails
```
Error: Failed to connect to network
```

**Solution:**
1. Check network is running: `docker ps`
2. Verify connection profile path
3. Check TLS certificates are valid
4. Ensure firewall allows connections

---

### Query/Invoke Errors

**Problem:** Chaincode errors
```
Error: Chaincode execution failed
```

**Solution:**
1. Verify chaincode is deployed: `peer lifecycle chaincode queryinstalled`
2. Check function name and arguments
3. Review chaincode logs: `docker logs peer0.treasury.bank.com`
4. Ensure proper endorsement policy

---

### Admin Enrollment Fails

**Problem:** CA enrollment error
```
Error: Failed to enroll admin user
```

**Solution:**
1. Check CA is running: `docker ps | grep ca`
2. Verify CA URL in connection profile
3. Check admin credentials (default: admin/adminpw)
4. Review CA logs: `docker logs ca.treasury.bank.com`

---

## Development

### Project Structure

```
admin-ui/
├── server.js              # Express server with Fabric SDK integration
├── package.json           # Dependencies and scripts
├── public/
│   ├── index.html        # UI layout with navigation
│   ├── styles.css        # Responsive CSS with variables
│   └── app.js            # Frontend API calls and DOM manipulation
└── README.md
```

### Adding New Features

1. **Add API Endpoint (server.js):**
```javascript
app.get('/api/custom/endpoint', async (req, res) => {
    try {
        // Your logic here
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});
```

2. **Add UI Element (index.html):**
```html
<div class="section">
    <h3>New Feature</h3>
    <button id="newFeatureBtn" class="btn btn-primary">Execute</button>
    <div id="newFeatureResult" class="result-box"></div>
</div>
```

3. **Add Event Handler (app.js):**
```javascript
async function executeNewFeature() {
    const data = await apiCall('/api/custom/endpoint');
    document.getElementById('newFeatureResult').innerHTML = 
        `<pre>${JSON.stringify(data, null, 2)}</pre>`;
}

document.getElementById('newFeatureBtn')
    .addEventListener('click', executeNewFeature);
```

### Code Style

- **JavaScript:** ES6+ with async/await
- **Error Handling:** Try-catch blocks with user feedback
- **UI Updates:** Always show loading states
- **Icons:** SVG only (no emoji)

---

## Performance

### Optimization Tips

1. **Connection Pooling:**
Reuse gateway connections instead of creating new ones for each request.

2. **Caching:**
Cache frequently accessed data (network status, channel list) with TTL.

3. **Pagination:**
For large result sets, implement pagination:
```javascript
app.get('/api/transactions', async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    // Implement pagination logic
});
```

4. **Async Operations:**
Use Promise.all for parallel operations:
```javascript
const [peers, orderers, channels] = await Promise.all([
    loadPeers(),
    loadOrderers(),
    loadChannels()
]);
```

---

## Contributing

This admin UI is part of the Hyperledger Fabric network implementation. Enhancements should maintain:

- Clean, maintainable code
- RESTful API design
- Responsive UI
- Comprehensive error handling
- SVG icons (no emoji)

---

## License

Apache License 2.0

---

## Support

For issues and questions:
- Review `/FABRIC_API_DOCUMENTATION.md` for API details
- Check `/fabric-network/README.md` for network configuration
- See `/fabric-network/monitoring/README.md` for monitoring setup

---

**Version:** 1.0.0  
**Author:** MiniMax Agent  
**Last Updated:** 2025-11-22
