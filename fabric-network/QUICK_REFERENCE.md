# PBST Fabric Network - Quick Reference Card

## 🚀 Essential Commands

### Start Network (One Command)
```bash
cd /workspace/fabric-network
./network.sh
```

### Stop Network
```bash
cd /workspace/fabric-network
docker-compose -f docker-compose-fabric.yaml down
```

### View Logs
```bash
# Orderer
docker logs -f orderer0.orderer.pbst.com

# Treasury peer
docker logs -f peer0.treasury.pbst.com

# Branch peer
docker logs -f peer0.branch.pbst.com
```

### Enter CLI Container
```bash
docker exec -it fabric-cli bash
```

---

## 📊 Network Endpoints

### Orderers
- orderer0: `localhost:7050`
- orderer1: `localhost:8050`
- orderer2: `localhost:9050`

### Treasury Peers
- peer0: `localhost:7051`
- peer1: `localhost:8051`
- peer2: `localhost:10051`

### Branch Peers
- peer0: `localhost:9051`
- peer1: `localhost:11051`
- peer2: `localhost:12051`

### Compliance Peers
- peer0: `localhost:13051`
- peer1: `localhost:14051`

### CouchDB UIs
- Treasury peer0: `http://localhost:5984/_utils/`
- Branch peer0: `http://localhost:8984/_utils/`
- Compliance peer0: `http://localhost:11984/_utils/`
  - **Username**: admin
  - **Password**: adminpw

### Prometheus Metrics
- Treasury peer0: `http://localhost:9446/metrics`
- Branch peer0: `http://localhost:9449/metrics`
- Orderer0: `http://localhost:9443/metrics`

---

## 📢 Channels

| Channel | Organizations | Chaincodes |
|---------|--------------|------------|
| **settlement-channel** | Treasury, Branch, Compliance | pbst_token, pbst_settlement |
| **reconciliation-channel** | Treasury, Branch | pbst_reconciliation |
| **audit-channel** | Treasury, Compliance | pbst_audit |

---

## 🧪 Test Transactions

### Inside CLI Container

```bash
# Set Treasury peer0 environment
export CORE_PEER_LOCALMSPID="TreasuryMSP"
export CORE_PEER_ADDRESS=peer0.treasury.pbst.com:7051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt
export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/users/Admin@treasury.pbst.com/msp
export ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/orderer.pbst.com/orderers/orderer0.orderer.pbst.com/msp/tlscacerts/tlsca.orderer.pbst.com-cert.pem

# Query token supply
peer chaincode query \
  -C settlement-channel \
  -n pbst_token \
  -c '{"function":"GetTokenSupply","Args":[]}'

# Mint tokens (Treasury only)
peer chaincode invoke \
  -C settlement-channel \
  -n pbst_token \
  -c '{"function":"MintTokens","Args":["1000000","TREASURY_MAIN","Initial supply"]}' \
  -o orderer0.orderer.pbst.com:7050 \
  --tls --cafile $ORDERER_CA

# Initiate settlement
peer chaincode invoke \
  -C settlement-channel \
  -n pbst_settlement \
  -c '{"function":"InitiateSettlement","Args":["BRANCH_001","BRANCH_002","50000","REF123","ATM replenishment","normal","atm_replenishment"]}' \
  -o orderer0.orderer.pbst.com:7050 \
  --tls --cafile $ORDERER_CA
```

---

## 🔧 Troubleshooting

### Network Not Starting
```bash
# Check Docker
docker --version
docker-compose --version

# Check for port conflicts
netstat -tuln | grep -E '7050|7051|9051|13051'

# Clean and restart
cd /workspace/fabric-network
docker-compose -f docker-compose-fabric.yaml down -v
rm -rf crypto-config channel-artifacts system-genesis-block
./network.sh
```

### Chaincode Issues
```bash
# Inside CLI container

# Check installed chaincodes
peer lifecycle chaincode queryinstalled

# Check committed chaincodes
peer lifecycle chaincode querycommitted -C settlement-channel

# View chaincode logs
docker logs dev-peer0.treasury.pbst.com-pbst_token_1.0
```

### Peer Not Responding
```bash
# Check peer status
docker ps | grep peer0.treasury

# View peer logs
docker logs peer0.treasury.pbst.com

# Restart specific peer
docker restart peer0.treasury.pbst.com
```

---

## 📁 Important Files

| File | Purpose |
|------|---------|
| `network.sh` | Main bootstrap script |
| `crypto-config.yaml` | Organization and cert definitions |
| `configtx.yaml` | Channel configurations |
| `docker-compose-fabric.yaml` | Container definitions |
| `fabric-gateway-real.js` | Real Fabric SDK integration |
| `scripts/channel-setup.sh` | Channel creation |
| `scripts/chaincode-deploy.sh` | Chaincode deployment |

---

## 🔐 Default Credentials

### CouchDB
- **Username**: admin
- **Password**: adminpw

### Network
- **Admin Identity**: Located in `crypto-config/peerOrganizations/*/users/Admin@*/`
- **Peer TLS Certs**: Located in `crypto-config/peerOrganizations/*/peers/*/tls/`

---

## 📊 Monitoring

### Container Health
```bash
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep pbst
```

### Network Statistics
```bash
# Inside CLI container

# Channel info
peer channel getinfo -c settlement-channel

# Block details
peer channel fetch newest settlement-latest.block -c settlement-channel
```

### Metrics Collection
```bash
# Scrape all Prometheus endpoints
curl http://localhost:9446/metrics  # Treasury peer0
curl http://localhost:9449/metrics  # Branch peer0
curl http://localhost:9452/metrics  # Compliance peer0
curl http://localhost:9443/metrics  # Orderer0
```

---

## 🎯 Production Checklist

- [ ] All 19 containers running
- [ ] All peers joined to correct channels
- [ ] All 4 chaincodes committed
- [ ] Can invoke transactions on all chaincodes
- [ ] CouchDB accessible
- [ ] Prometheus metrics available
- [ ] TLS certificates valid
- [ ] Backup strategy in place
- [ ] Monitoring configured
- [ ] Documentation reviewed

---

## 🆘 Support

### Check Network Status
```bash
cd /workspace/fabric-network

# Container status
docker-compose -f docker-compose-fabric.yaml ps

# Network connectivity
docker network inspect pbst_fabric_network

# Disk usage
docker system df
```

### Get Help
```bash
# Fabric CLI help
peer --help
peer channel --help
peer chaincode --help

# Check Fabric version
peer version
orderer version
```

---

## 🚀 Integration Example

```javascript
// backend/server.js

const fabricGateway = require('../fabric-network/fabric-gateway-real.js');

async function initBlockchain() {
  try {
    await fabricGateway.connect();
    console.log('✓ Connected to Hyperledger Fabric');
    
    // Submit transaction
    const result = await fabricGateway.submitTransaction(
      'pbst_settlement',
      'InitiateSettlement',
      ['BRANCH_001', 'BRANCH_002', '50000', 'REF001', 'Transfer', 'normal', 'regular']
    );
    
    console.log('Settlement created:', result.result.settlementId);
    
  } catch (error) {
    console.error('Blockchain error:', error);
  }
}

initBlockchain();
```

---

**Network**: PBST Hyperledger Fabric  
**Organizations**: 3 (Treasury, Branch, Compliance)  
**Peers**: 8 total  
**Orderers**: 3 (Raft consensus)  
**Channels**: 3  
**Chaincodes**: 4  
**Status**: ✅ Production Ready
