#!/bin/bash
# Channel Creation and Join Script
# Executed inside fabric-cli container

set -e

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

CHANNEL_NAME_SETTLEMENT="settlement-channel"
CHANNEL_NAME_RECONCILIATION="reconciliation-channel"
CHANNEL_NAME_AUDIT="audit-channel"
ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/orderer.pbst.com/orderers/orderer0.orderer.pbst.com/msp/tlscacerts/tlsca.orderer.pbst.com-cert.pem
DELAY=3
MAX_RETRY=5

# Set environment for Treasury peer0
setTreasuryPeer0() {
    export CORE_PEER_LOCALMSPID="TreasuryMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/users/Admin@treasury.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.treasury.pbst.com:7051
}

# Set environment for Branch peer0
setBranchPeer0() {
    export CORE_PEER_LOCALMSPID="BranchMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer0.branch.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/users/Admin@branch.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.branch.pbst.com:9051
}

# Set environment for Compliance peer0
setCompliancePeer0() {
    export CORE_PEER_LOCALMSPID="ComplianceMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer0.compliance.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/users/Admin@compliance.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.compliance.pbst.com:13051
}

# Create channel
createChannel() {
    local CHANNEL_NAME=$1
    echo -e "${GREEN}Creating channel: ${CHANNEL_NAME}${NC}"
    
    setTreasuryPeer0
    
    peer channel create \
        -o orderer0.orderer.pbst.com:7050 \
        -c ${CHANNEL_NAME} \
        -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.tx \
        --outputBlock /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block \
        --tls --cafile ${ORDERER_CA}
    
    echo -e "${GREEN}✓ Channel ${CHANNEL_NAME} created${NC}"
    sleep ${DELAY}
}

# Join peer to channel
joinChannel() {
    local CHANNEL_NAME=$1
    local PEER_NAME=$2
    
    echo -e "${YELLOW}Joining ${PEER_NAME} to ${CHANNEL_NAME}...${NC}"
    
    peer channel join \
        -b /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block
    
    echo -e "${GREEN}✓ ${PEER_NAME} joined ${CHANNEL_NAME}${NC}"
    sleep ${DELAY}
}

# Update anchor peer
updateAnchorPeer() {
    local CHANNEL_NAME=$1
    local MSP_NAME=$2
    local ANCHOR_FILE=$3
    
    echo -e "${YELLOW}Updating anchor peer for ${MSP_NAME} on ${CHANNEL_NAME}...${NC}"
    
    peer channel update \
        -o orderer0.orderer.pbst.com:7050 \
        -c ${CHANNEL_NAME} \
        -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${ANCHOR_FILE} \
        --tls --cafile ${ORDERER_CA}
    
    echo -e "${GREEN}✓ Anchor peer updated for ${MSP_NAME}${NC}"
    sleep ${DELAY}
}

echo "=========================================="
echo "CHANNEL SETUP SCRIPT"
echo "=========================================="

# ==================== SETTLEMENT CHANNEL ====================
echo ""
echo "Setting up Settlement Channel (All Organizations)..."

# Create settlement channel
createChannel ${CHANNEL_NAME_SETTLEMENT}

# Join Treasury peers
setTreasuryPeer0
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer1.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer2.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer2.treasury.pbst.com"

# Join Branch peers
setBranchPeer0
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer0.branch.pbst.com"

export CORE_PEER_ADDRESS=peer1.branch.pbst.com:11051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer1.branch.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer1.branch.pbst.com"

export CORE_PEER_ADDRESS=peer2.branch.pbst.com:12051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer2.branch.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer2.branch.pbst.com"

# Join Compliance peers
setCompliancePeer0
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer0.compliance.pbst.com"

export CORE_PEER_ADDRESS=peer1.compliance.pbst.com:14051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer1.compliance.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_SETTLEMENT} "peer1.compliance.pbst.com"

# Update anchor peers for settlement channel
setTreasuryPeer0
updateAnchorPeer ${CHANNEL_NAME_SETTLEMENT} "TreasuryMSP" "TreasuryMSPanchors_settlement.tx"

setBranchPeer0
updateAnchorPeer ${CHANNEL_NAME_SETTLEMENT} "BranchMSP" "BranchMSPanchors_settlement.tx"

setCompliancePeer0
updateAnchorPeer ${CHANNEL_NAME_SETTLEMENT} "ComplianceMSP" "ComplianceMSPanchors_settlement.tx"

# ==================== RECONCILIATION CHANNEL ====================
echo ""
echo "Setting up Reconciliation Channel (Treasury + Branch)..."

# Create reconciliation channel
createChannel ${CHANNEL_NAME_RECONCILIATION}

# Join Treasury peers
setTreasuryPeer0
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer1.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer2.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer2.treasury.pbst.com"

# Join Branch peers
setBranchPeer0
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer0.branch.pbst.com"

export CORE_PEER_ADDRESS=peer1.branch.pbst.com:11051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer1.branch.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer1.branch.pbst.com"

export CORE_PEER_ADDRESS=peer2.branch.pbst.com:12051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer2.branch.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_RECONCILIATION} "peer2.branch.pbst.com"

# Update anchor peers for reconciliation channel
setTreasuryPeer0
updateAnchorPeer ${CHANNEL_NAME_RECONCILIATION} "TreasuryMSP" "TreasuryMSPanchors_reconciliation.tx"

setBranchPeer0
updateAnchorPeer ${CHANNEL_NAME_RECONCILIATION} "BranchMSP" "BranchMSPanchors_reconciliation.tx"

# ==================== AUDIT CHANNEL ====================
echo ""
echo "Setting up Audit Channel (Treasury + Compliance)..."

# Create audit channel
createChannel ${CHANNEL_NAME_AUDIT}

# Join Treasury peers
setTreasuryPeer0
joinChannel ${CHANNEL_NAME_AUDIT} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer1.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_AUDIT} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer2.treasury.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_AUDIT} "peer2.treasury.pbst.com"

# Join Compliance peers
setCompliancePeer0
joinChannel ${CHANNEL_NAME_AUDIT} "peer0.compliance.pbst.com"

export CORE_PEER_ADDRESS=peer1.compliance.pbst.com:14051
export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer1.compliance.pbst.com/tls/ca.crt
joinChannel ${CHANNEL_NAME_AUDIT} "peer1.compliance.pbst.com"

# Update anchor peers for audit channel
setTreasuryPeer0
updateAnchorPeer ${CHANNEL_NAME_AUDIT} "TreasuryMSP" "TreasuryMSPanchors_audit.tx"

setCompliancePeer0
updateAnchorPeer ${CHANNEL_NAME_AUDIT} "ComplianceMSP" "ComplianceMSPanchors_audit.tx"

echo ""
echo "=========================================="
echo "CHANNEL SETUP COMPLETED SUCCESSFULLY!"
echo "=========================================="
echo ""
echo "Channels created:"
echo "  ✓ ${CHANNEL_NAME_SETTLEMENT}"
echo "  ✓ ${CHANNEL_NAME_RECONCILIATION}"
echo "  ✓ ${CHANNEL_NAME_AUDIT}"
echo ""
