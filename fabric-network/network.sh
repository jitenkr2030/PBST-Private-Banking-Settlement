#!/bin/bash
# Hyperledger Fabric Network Bootstrap Script
# PBST Private Banking Settlement Token System
# This script initializes the entire Fabric network

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Network configuration
CHANNEL_NAME_SETTLEMENT="settlement-channel"
CHANNEL_NAME_RECONCILIATION="reconciliation-channel"
CHANNEL_NAME_AUDIT="audit-channel"
DELAY=3
MAX_RETRY=5
VERBOSE=false

# Print colored output
print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

# Print section header
print_header() {
    echo ""
    print_message "$BLUE" "=========================================="
    print_message "$BLUE" "$1"
    print_message "$BLUE" "=========================================="
}

# Check if network is already running
check_running_network() {
    print_header "Checking for running network..."
    
    if [ "$(docker ps -q -f name=peer0.treasury)" ]; then
        print_message "$YELLOW" "Network is already running!"
        read -p "Do you want to tear it down and restart? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            ./network.sh down
        else
            exit 0
        fi
    fi
}

# Generate cryptographic materials
generate_crypto() {
    print_header "Generating Cryptographic Materials"
    
    if [ -d "crypto-config" ]; then
        print_message "$YELLOW" "Removing existing crypto-config directory..."
        rm -rf crypto-config
    fi
    
    print_message "$GREEN" "Generating certificates using cryptogen..."
    
    which cryptogen
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "cryptogen tool not found. Please install Hyperledger Fabric binaries."
        exit 1
    fi
    
    cryptogen generate --config=./crypto-config.yaml --output=crypto-config
    
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "Failed to generate certificates"
        exit 1
    fi
    
    print_message "$GREEN" "✓ Crypto material generated successfully"
}

# Generate genesis block and channel configuration
generate_channel_artifacts() {
    print_header "Generating Channel Artifacts"
    
    if [ -d "channel-artifacts" ]; then
        rm -rf channel-artifacts
    fi
    mkdir -p channel-artifacts
    
    if [ -d "system-genesis-block" ]; then
        rm -rf system-genesis-block
    fi
    mkdir -p system-genesis-block
    
    which configtxgen
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "configtxgen tool not found. Please install Hyperledger Fabric binaries."
        exit 1
    fi
    
    # Generate genesis block
    print_message "$GREEN" "Generating genesis block for ordering service..."
    configtxgen -profile ThreeOrgsOrdererGenesis \
        -channelID system-channel \
        -outputBlock ./system-genesis-block/genesis.block \
        -configPath .
    
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "Failed to generate genesis block"
        exit 1
    fi
    
    # Generate Settlement Channel configuration
    print_message "$GREEN" "Generating Settlement Channel configuration..."
    configtxgen -profile SettlementChannel \
        -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME_SETTLEMENT}.tx \
        -channelID $CHANNEL_NAME_SETTLEMENT \
        -configPath .
    
    # Generate Settlement Channel anchor peer updates
    print_message "$GREEN" "Generating anchor peer updates for Settlement Channel..."
    configtxgen -profile SettlementChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/TreasuryMSPanchors_settlement.tx \
        -channelID $CHANNEL_NAME_SETTLEMENT \
        -asOrg TreasuryMSP \
        -configPath .
    
    configtxgen -profile SettlementChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/BranchMSPanchors_settlement.tx \
        -channelID $CHANNEL_NAME_SETTLEMENT \
        -asOrg BranchMSP \
        -configPath .
    
    configtxgen -profile SettlementChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/ComplianceMSPanchors_settlement.tx \
        -channelID $CHANNEL_NAME_SETTLEMENT \
        -asOrg ComplianceMSP \
        -configPath .
    
    # Generate Reconciliation Channel configuration
    print_message "$GREEN" "Generating Reconciliation Channel configuration..."
    configtxgen -profile ReconciliationChannel \
        -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME_RECONCILIATION}.tx \
        -channelID $CHANNEL_NAME_RECONCILIATION \
        -configPath .
    
    # Generate Reconciliation Channel anchor peer updates
    configtxgen -profile ReconciliationChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/TreasuryMSPanchors_reconciliation.tx \
        -channelID $CHANNEL_NAME_RECONCILIATION \
        -asOrg TreasuryMSP \
        -configPath .
    
    configtxgen -profile ReconciliationChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/BranchMSPanchors_reconciliation.tx \
        -channelID $CHANNEL_NAME_RECONCILIATION \
        -asOrg BranchMSP \
        -configPath .
    
    # Generate Audit Channel configuration
    print_message "$GREEN" "Generating Audit Channel configuration..."
    configtxgen -profile AuditChannel \
        -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME_AUDIT}.tx \
        -channelID $CHANNEL_NAME_AUDIT \
        -configPath .
    
    # Generate Audit Channel anchor peer updates
    configtxgen -profile AuditChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/TreasuryMSPanchors_audit.tx \
        -channelID $CHANNEL_NAME_AUDIT \
        -asOrg TreasuryMSP \
        -configPath .
    
    configtxgen -profile AuditChannel \
        -outputAnchorPeersUpdate ./channel-artifacts/ComplianceMSPanchors_audit.tx \
        -channelID $CHANNEL_NAME_AUDIT \
        -asOrg ComplianceMSP \
        -configPath .
    
    print_message "$GREEN" "✓ Channel artifacts generated successfully"
}

# Start the network
start_network() {
    print_header "Starting Hyperledger Fabric Network"
    
    print_message "$GREEN" "Starting Docker containers..."
    docker-compose -f docker-compose-fabric.yaml up -d
    
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "Failed to start network"
        exit 1
    fi
    
    print_message "$YELLOW" "Waiting for network to initialize..."
    sleep 10
    
    print_message "$GREEN" "✓ Network started successfully"
    
    # Show running containers
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep pbst
}

# Create and join channels
create_channels() {
    print_header "Creating and Joining Channels"
    
    # Execute channel creation script in CLI container
    docker exec fabric-cli bash -c "cd scripts && ./channel-setup.sh"
    
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "Failed to create/join channels"
        exit 1
    fi
    
    print_message "$GREEN" "✓ All channels created and peers joined successfully"
}

# Package and install chaincodes
deploy_chaincodes() {
    print_header "Deploying Chaincodes"
    
    # Execute chaincode deployment script in CLI container
    docker exec fabric-cli bash -c "cd scripts && ./chaincode-deploy.sh"
    
    if [ "$?" -ne 0 ]; then
        print_message "$RED" "Failed to deploy chaincodes"
        exit 1
    fi
    
    print_message "$GREEN" "✓ All chaincodes deployed successfully"
}

# Verify network health
verify_network() {
    print_header "Verifying Network Health"
    
    # Check orderers
    print_message "$YELLOW" "Checking orderers..."
    for i in 0 1 2; do
        if docker logs orderer${i}.orderer.pbst.com 2>&1 | grep -q "Beginning to serve requests"; then
            print_message "$GREEN" "  ✓ orderer${i}.orderer.pbst.com is healthy"
        else
            print_message "$RED" "  ✗ orderer${i}.orderer.pbst.com is not responding"
        fi
    done
    
    # Check Treasury peers
    print_message "$YELLOW" "Checking Treasury peers..."
    for i in 0 1 2; do
        if docker logs peer${i}.treasury.pbst.com 2>&1 | grep -q "Starting peer"; then
            print_message "$GREEN" "  ✓ peer${i}.treasury.pbst.com is healthy"
        else
            print_message "$RED" "  ✗ peer${i}.treasury.pbst.com is not responding"
        fi
    done
    
    # Check Branch peers
    print_message "$YELLOW" "Checking Branch peers..."
    for i in 0 1 2; do
        if docker logs peer${i}.branch.pbst.com 2>&1 | grep -q "Starting peer"; then
            print_message "$GREEN" "  ✓ peer${i}.branch.pbst.com is healthy"
        else
            print_message "$RED" "  ✗ peer${i}.branch.pbst.com is not responding"
        fi
    done
    
    # Check Compliance peers
    print_message "$YELLOW" "Checking Compliance peers..."
    for i in 0 1; do
        if docker logs peer${i}.compliance.pbst.com 2>&1 | grep -q "Starting peer"; then
            print_message "$GREEN" "  ✓ peer${i}.compliance.pbst.com is healthy"
        else
            print_message "$RED" "  ✗ peer${i}.compliance.pbst.com is not responding"
        fi
    done
    
    print_message "$GREEN" "✓ Network health check completed"
}

# Show network info
show_network_info() {
    print_header "Network Information"
    
    echo ""
    print_message "$BLUE" "=== ORDERERS ==="
    echo "  orderer0.orderer.pbst.com:7050"
    echo "  orderer1.orderer.pbst.com:8050"
    echo "  orderer2.orderer.pbst.com:9050"
    
    echo ""
    print_message "$BLUE" "=== TREASURY PEERS ==="
    echo "  peer0.treasury.pbst.com:7051"
    echo "  peer1.treasury.pbst.com:8051"
    echo "  peer2.treasury.pbst.com:10051"
    
    echo ""
    print_message "$BLUE" "=== BRANCH PEERS ==="
    echo "  peer0.branch.pbst.com:9051"
    echo "  peer1.branch.pbst.com:11051"
    echo "  peer2.branch.pbst.com:12051"
    
    echo ""
    print_message "$BLUE" "=== COMPLIANCE PEERS ==="
    echo "  peer0.compliance.pbst.com:13051"
    echo "  peer1.compliance.pbst.com:14051"
    
    echo ""
    print_message "$BLUE" "=== CHANNELS ==="
    echo "  ${CHANNEL_NAME_SETTLEMENT} (Treasury + Branch + Compliance)"
    echo "  ${CHANNEL_NAME_RECONCILIATION} (Treasury + Branch)"
    echo "  ${CHANNEL_NAME_AUDIT} (Treasury + Compliance)"
    
    echo ""
    print_message "$BLUE" "=== CHAINCODES ==="
    echo "  pbst_settlement_chaincode (Settlement Channel)"
    echo "  pbst_token_chaincode (Settlement Channel)"
    echo "  pbst_reconciliation_chaincode (Reconciliation Channel)"
    echo "  pbst_audit_chaincode (Audit Channel)"
    
    echo ""
}

# Main execution
main() {
    print_header "PBST Hyperledger Fabric Network Setup"
    print_message "$YELLOW" "This script will set up a complete 3-org Fabric network with:"
    echo "  - 3 Orderers (Raft consensus)"
    echo "  - 8 Peers across 3 organizations"
    echo "  - 8 CouchDB instances"
    echo "  - 3 Channels with 4 chaincodes"
    echo ""
    
    read -p "Do you want to proceed? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    # Step 1: Check for running network
    check_running_network
    
    # Step 2: Generate crypto material
    generate_crypto
    
    # Step 3: Generate channel artifacts
    generate_channel_artifacts
    
    # Step 4: Start network
    start_network
    
    # Step 5: Create channels
    create_channels
    
    # Step 6: Deploy chaincodes
    deploy_chaincodes
    
    # Step 7: Verify network
    verify_network
    
    # Step 8: Show network info
    show_network_info
    
    print_header "NETWORK SETUP COMPLETE!"
    print_message "$GREEN" "✓ Your Hyperledger Fabric network is now running"
    print_message "$YELLOW" "Next steps:"
    echo "  1. Test chaincodes: cd scripts && ./test-chaincodes.sh"
    echo "  2. View logs: docker logs -f peer0.treasury.pbst.com"
    echo "  3. Enter CLI: docker exec -it fabric-cli bash"
    echo "  4. Stop network: ./network.sh down"
    echo ""
}

# Run main function
main
