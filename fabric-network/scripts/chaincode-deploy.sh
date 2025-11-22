#!/bin/bash
# Chaincode Deployment Script
# Deploys all PBST chaincodes using Fabric 2.x lifecycle

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

CHANNEL_NAME_SETTLEMENT="settlement-channel"
CHANNEL_NAME_RECONCILIATION="reconciliation-channel"
CHANNEL_NAME_AUDIT="audit-channel"
ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/orderer.pbst.com/orderers/orderer0.orderer.pbst.com/msp/tlscacerts/tlsca.orderer.pbst.com-cert.pem
CC_VERSION="1.0"
CC_SEQUENCE=1
DELAY=3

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

# Package chaincode
packageChaincode() {
    local CC_NAME=$1
    local CC_PATH=$2
    
    echo -e "${YELLOW}Packaging chaincode: ${CC_NAME}${NC}"
    
    peer lifecycle chaincode package ${CC_NAME}.tar.gz \
        --path ${CC_PATH} \
        --lang golang \
        --label ${CC_NAME}_${CC_VERSION}
    
    echo -e "${GREEN}✓ Chaincode ${CC_NAME} packaged${NC}"
}

# Install chaincode on peer
installChaincode() {
    local CC_NAME=$1
    local PEER_NAME=$2
    
    echo -e "${YELLOW}Installing ${CC_NAME} on ${PEER_NAME}...${NC}"
    
    peer lifecycle chaincode install ${CC_NAME}.tar.gz
    
    echo -e "${GREEN}✓ Chaincode installed on ${PEER_NAME}${NC}"
    sleep ${DELAY}
}

# Query installed chaincode and get package ID
queryInstalled() {
    local CC_NAME=$1
    
    peer lifecycle chaincode queryinstalled >&log.txt
    cat log.txt
    PACKAGE_ID=$(sed -n "/${CC_NAME}_${CC_VERSION}/{s/^Package ID: //; s/, Label:.*$//; p;}" log.txt)
    echo ${PACKAGE_ID}
}

# Approve chaincode for organization
approveChaincode() {
    local CC_NAME=$1
    local CHANNEL_NAME=$2
    local PACKAGE_ID=$3
    local MSP_NAME=$4
    local ENDORSEMENT_POLICY=$5
    
    echo -e "${YELLOW}Approving ${CC_NAME} for ${MSP_NAME} on ${CHANNEL_NAME}...${NC}"
    
    if [ -z "$ENDORSEMENT_POLICY" ]; then
        peer lifecycle chaincode approveformyorg \
            -o orderer0.orderer.pbst.com:7050 \
            --channelID ${CHANNEL_NAME} \
            --name ${CC_NAME} \
            --version ${CC_VERSION} \
            --package-id ${PACKAGE_ID} \
            --sequence ${CC_SEQUENCE} \
            --tls --cafile ${ORDERER_CA}
    else
        peer lifecycle chaincode approveformyorg \
            -o orderer0.orderer.pbst.com:7050 \
            --channelID ${CHANNEL_NAME} \
            --name ${CC_NAME} \
            --version ${CC_VERSION} \
            --package-id ${PACKAGE_ID} \
            --sequence ${CC_SEQUENCE} \
            --signature-policy "${ENDORSEMENT_POLICY}" \
            --tls --cafile ${ORDERER_CA}
    fi
    
    echo -e "${GREEN}✓ Chaincode approved for ${MSP_NAME}${NC}"
    sleep ${DELAY}
}

# Commit chaincode to channel
commitChaincode() {
    local CC_NAME=$1
    local CHANNEL_NAME=$2
    local PEER_ADDRESSES=$3
    local ENDORSEMENT_POLICY=$4
    
    echo -e "${YELLOW}Committing ${CC_NAME} to ${CHANNEL_NAME}...${NC}"
    
    if [ -z "$ENDORSEMENT_POLICY" ]; then
        peer lifecycle chaincode commit \
            -o orderer0.orderer.pbst.com:7050 \
            --channelID ${CHANNEL_NAME} \
            --name ${CC_NAME} \
            --version ${CC_VERSION} \
            --sequence ${CC_SEQUENCE} \
            ${PEER_ADDRESSES} \
            --tls --cafile ${ORDERER_CA}
    else
        peer lifecycle chaincode commit \
            -o orderer0.orderer.pbst.com:7050 \
            --channelID ${CHANNEL_NAME} \
            --name ${CC_NAME} \
            --version ${CC_VERSION} \
            --sequence ${CC_SEQUENCE} \
            --signature-policy "${ENDORSEMENT_POLICY}" \
            ${PEER_ADDRESSES} \
            --tls --cafile ${ORDERER_CA}
    fi
    
    echo -e "${GREEN}✓ Chaincode ${CC_NAME} committed to ${CHANNEL_NAME}${NC}"
    sleep ${DELAY}
}

echo "=========================================="
echo "CHAINCODE DEPLOYMENT SCRIPT"
echo "=========================================="

# ==================== PBST TOKEN CHAINCODE ====================
echo ""
echo "Deploying pbst_token_chaincode to Settlement Channel..."

CC_NAME="pbst_token"
CC_PATH="/opt/gopath/src/github.com/chaincodes/pbst_token_chaincode.go"

# Package chaincode
setTreasuryPeer0
packageChaincode ${CC_NAME} ${CC_PATH}

# Install on Treasury peers
installChaincode ${CC_NAME} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
installChaincode ${CC_NAME} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
installChaincode ${CC_NAME} "peer2.treasury.pbst.com"

# Install on Branch peers
setBranchPeer0
installChaincode ${CC_NAME} "peer0.branch.pbst.com"

export CORE_PEER_ADDRESS=peer1.branch.pbst.com:11051
installChaincode ${CC_NAME} "peer1.branch.pbst.com"

export CORE_PEER_ADDRESS=peer2.branch.pbst.com:12051
installChaincode ${CC_NAME} "peer2.branch.pbst.com"

# Get package ID
setTreasuryPeer0
PACKAGE_ID=$(queryInstalled ${CC_NAME})
echo "Package ID: ${PACKAGE_ID}"

# Approve for Treasury
approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "TreasuryMSP" ""

# Approve for Branch
setBranchPeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "BranchMSP" ""

# Approve for Compliance (no install, endorsement only)
setCompliancePeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "ComplianceMSP" ""

# Commit chaincode
setTreasuryPeer0
PEER_ADDRESSES="--peerAddresses peer0.treasury.pbst.com:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt --peerAddresses peer0.branch.pbst.com:9051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer0.branch.pbst.com/tls/ca.crt --peerAddresses peer0.compliance.pbst.com:13051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer0.compliance.pbst.com/tls/ca.crt"
commitChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} "${PEER_ADDRESSES}" ""

# ==================== PBST SETTLEMENT CHAINCODE ====================
echo ""
echo "Deploying pbst_settlement_chaincode to Settlement Channel..."

CC_NAME="pbst_settlement"
CC_PATH="/opt/gopath/src/github.com/chaincodes/pbst_settlement_chaincode.go"

# Package chaincode
setTreasuryPeer0
packageChaincode ${CC_NAME} ${CC_PATH}

# Install on Treasury peers
installChaincode ${CC_NAME} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
installChaincode ${CC_NAME} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
installChaincode ${CC_NAME} "peer2.treasury.pbst.com"

# Install on Branch peers
setBranchPeer0
installChaincode ${CC_NAME} "peer0.branch.pbst.com"

export CORE_PEER_ADDRESS=peer1.branch.pbst.com:11051
installChaincode ${CC_NAME} "peer1.branch.pbst.com"

export CORE_PEER_ADDRESS=peer2.branch.pbst.com:12051
installChaincode ${CC_NAME} "peer2.branch.pbst.com"

# Get package ID
setTreasuryPeer0
PACKAGE_ID=$(queryInstalled ${CC_NAME})
echo "Package ID: ${PACKAGE_ID}"

# Approve with endorsement policy: AND('TreasuryMSP.peer', 'BranchMSP.peer')
ENDORSEMENT_POLICY="AND('TreasuryMSP.peer','BranchMSP.peer')"

approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "TreasuryMSP" "${ENDORSEMENT_POLICY}"

setBranchPeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "BranchMSP" "${ENDORSEMENT_POLICY}"

setCompliancePeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} ${PACKAGE_ID} "ComplianceMSP" "${ENDORSEMENT_POLICY}"

# Commit chaincode
setTreasuryPeer0
commitChaincode ${CC_NAME} ${CHANNEL_NAME_SETTLEMENT} "${PEER_ADDRESSES}" "${ENDORSEMENT_POLICY}"

# ==================== PBST RECONCILIATION CHAINCODE ====================
echo ""
echo "Deploying pbst_reconciliation_chaincode to Reconciliation Channel..."

CC_NAME="pbst_reconciliation"
CC_PATH="/opt/gopath/src/github.com/chaincodes/pbst_reconciliation_chaincode.go"

# Package chaincode
setTreasuryPeer0
packageChaincode ${CC_NAME} ${CC_PATH}

# Install on Treasury peers
installChaincode ${CC_NAME} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
installChaincode ${CC_NAME} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
installChaincode ${CC_NAME} "peer2.treasury.pbst.com"

# Install on Branch peers
setBranchPeer0
installChaincode ${CC_NAME} "peer0.branch.pbst.com"

export CORE_PEER_ADDRESS=peer1.branch.pbst.com:11051
installChaincode ${CC_NAME} "peer1.branch.pbst.com"

export CORE_PEER_ADDRESS=peer2.branch.pbst.com:12051
installChaincode ${CC_NAME} "peer2.branch.pbst.com"

# Get package ID
setTreasuryPeer0
PACKAGE_ID=$(queryInstalled ${CC_NAME})
echo "Package ID: ${PACKAGE_ID}"

# Approve for both orgs
approveChaincode ${CC_NAME} ${CHANNEL_NAME_RECONCILIATION} ${PACKAGE_ID} "TreasuryMSP" ""

setBranchPeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_RECONCILIATION} ${PACKAGE_ID} "BranchMSP" ""

# Commit chaincode
setTreasuryPeer0
PEER_ADDRESSES_RECON="--peerAddresses peer0.treasury.pbst.com:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt --peerAddresses peer0.branch.pbst.com:9051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer0.branch.pbst.com/tls/ca.crt"
commitChaincode ${CC_NAME} ${CHANNEL_NAME_RECONCILIATION} "${PEER_ADDRESSES_RECON}" ""

# ==================== PBST AUDIT CHAINCODE ====================
echo ""
echo "Deploying pbst_audit_chaincode to Audit Channel..."

CC_NAME="pbst_audit"
CC_PATH="/opt/gopath/src/github.com/chaincodes/pbst_audit_chaincode.go"

# Package chaincode
setTreasuryPeer0
packageChaincode ${CC_NAME} ${CC_PATH}

# Install on Treasury peers
installChaincode ${CC_NAME} "peer0.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer1.treasury.pbst.com:8051
installChaincode ${CC_NAME} "peer1.treasury.pbst.com"

export CORE_PEER_ADDRESS=peer2.treasury.pbst.com:10051
installChaincode ${CC_NAME} "peer2.treasury.pbst.com"

# Install on Compliance peers
setCompliancePeer0
installChaincode ${CC_NAME} "peer0.compliance.pbst.com"

export CORE_PEER_ADDRESS=peer1.compliance.pbst.com:14051
installChaincode ${CC_NAME} "peer1.compliance.pbst.com"

# Get package ID
setTreasuryPeer0
PACKAGE_ID=$(queryInstalled ${CC_NAME})
echo "Package ID: ${PACKAGE_ID}"

# Approve with endorsement policy: AND('TreasuryMSP.peer', 'ComplianceMSP.peer')
ENDORSEMENT_POLICY="AND('TreasuryMSP.peer','ComplianceMSP.peer')"

approveChaincode ${CC_NAME} ${CHANNEL_NAME_AUDIT} ${PACKAGE_ID} "TreasuryMSP" "${ENDORSEMENT_POLICY}"

setCompliancePeer0
approveChaincode ${CC_NAME} ${CHANNEL_NAME_AUDIT} ${PACKAGE_ID} "ComplianceMSP" "${ENDORSEMENT_POLICY}"

# Commit chaincode
setTreasuryPeer0
PEER_ADDRESSES_AUDIT="--peerAddresses peer0.treasury.pbst.com:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt --peerAddresses peer0.compliance.pbst.com:13051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer0.compliance.pbst.com/tls/ca.crt"
commitChaincode ${CC_NAME} ${CHANNEL_NAME_AUDIT} "${PEER_ADDRESSES_AUDIT}" "${ENDORSEMENT_POLICY}"

echo ""
echo "=========================================="
echo "CHAINCODE DEPLOYMENT COMPLETED!"
echo "=========================================="
echo ""
echo "Chaincodes deployed:"
echo "  ✓ pbst_token on ${CHANNEL_NAME_SETTLEMENT}"
echo "  ✓ pbst_settlement on ${CHANNEL_NAME_SETTLEMENT}"
echo "  ✓ pbst_reconciliation on ${CHANNEL_NAME_RECONCILIATION}"
echo "  ✓ pbst_audit on ${CHANNEL_NAME_AUDIT}"
echo ""
