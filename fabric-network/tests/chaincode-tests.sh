#!/bin/bash
# Chaincode Integration Test Suite
# PBST Hyperledger Fabric Network
# Tests all chaincode functions across all channels

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
ORDERER_CA=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/orderer.pbst.com/orderers/orderer0.orderer.pbst.com/msp/tlscacerts/tlsca.orderer.pbst.com-cert.pem

PASSED=0
FAILED=0
TOTAL=0

print_message() {
    echo -e "${1}${2}${NC}"
}

print_header() {
    echo ""
    print_message "$BLUE" "=========================================="
    print_message "$BLUE" "$1"
    print_message "$BLUE" "=========================================="
}

run_test() {
    local test_name=$1
    local command=$2
    local expected_result=$3
    
    TOTAL=$((TOTAL + 1))
    echo -n "  Testing: $test_name ... "
    
    result=$(eval $command 2>&1)
    
    if echo "$result" | grep -q "$expected_result"; then
        print_message "$GREEN" "PASSED"
        PASSED=$((PASSED + 1))
        return 0
    else
        print_message "$RED" "FAILED"
        echo "    Expected: $expected_result"
        echo "    Got: $result"
        FAILED=$((FAILED + 1))
        return 1
    fi
}

# Set Treasury peer environment
setTreasuryEnv() {
    export CORE_PEER_LOCALMSPID="TreasuryMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/peers/peer0.treasury.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/treasury.pbst.com/users/Admin@treasury.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.treasury.pbst.com:7051
}

# Set Branch peer environment
setBranchEnv() {
    export CORE_PEER_LOCALMSPID="BranchMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/peers/peer0.branch.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/branch.pbst.com/users/Admin@branch.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.branch.pbst.com:9051
}

# Set Compliance peer environment
setComplianceEnv() {
    export CORE_PEER_LOCALMSPID="ComplianceMSP"
    export CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/peers/peer0.compliance.pbst.com/tls/ca.crt
    export CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/peerOrganizations/compliance.pbst.com/users/Admin@compliance.pbst.com/msp
    export CORE_PEER_ADDRESS=peer0.compliance.pbst.com:13051
}

# ==================== TOKEN CHAINCODE TESTS ====================
test_token_chaincode() {
    print_header "Testing PBST Token Chaincode"
    setTreasuryEnv
    
    # Test: Initialize token
    run_test "Initialize Token" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_token -c '{\"Args\":[\"Initialize\",\"PBST\",\"Private Banking Settlement Token\",\"8\"]}'" \
        "status:200"
    
    # Test: Get total supply
    run_test "Get Total Supply" \
        "peer chaincode query -C settlement-channel -n pbst_token -c '{\"Args\":[\"GetTotalSupply\"]}'" \
        ""
    
    # Test: Mint tokens
    run_test "Mint Tokens" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_token -c '{\"Args\":[\"Mint\",\"treasury_wallet_001\",\"1000000\"]}'" \
        "status:200"
    
    # Test: Get balance
    run_test "Get Balance" \
        "peer chaincode query -C settlement-channel -n pbst_token -c '{\"Args\":[\"GetBalance\",\"treasury_wallet_001\"]}'" \
        ""
    
    # Test: Transfer tokens
    run_test "Transfer Tokens" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_token -c '{\"Args\":[\"Transfer\",\"treasury_wallet_001\",\"branch_wallet_001\",\"50000\"]}'" \
        "status:200"
    
    # Test: Get token metadata
    run_test "Get Token Metadata" \
        "peer chaincode query -C settlement-channel -n pbst_token -c '{\"Args\":[\"GetMetadata\"]}'" \
        "PBST"
    
    # Test: Burn tokens
    run_test "Burn Tokens" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_token -c '{\"Args\":[\"Burn\",\"treasury_wallet_001\",\"10000\"]}'" \
        "status:200"
}

# ==================== SETTLEMENT CHAINCODE TESTS ====================
test_settlement_chaincode() {
    print_header "Testing PBST Settlement Chaincode"
    setTreasuryEnv
    
    # Test: Create settlement
    SETTLEMENT_ID="SETTLEMENT_$(date +%s)"
    run_test "Create Settlement" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"CreateSettlement\",\"$SETTLEMENT_ID\",\"treasury_wallet_001\",\"branch_wallet_001\",\"100000\",\"INTERNAL_TRANSFER\"]}'" \
        "status:200"
    
    sleep 2
    
    # Test: Get settlement
    run_test "Get Settlement" \
        "peer chaincode query -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"GetSettlement\",\"$SETTLEMENT_ID\"]}'" \
        "$SETTLEMENT_ID"
    
    # Test: Approve settlement (Treasury)
    run_test "Approve Settlement (Treasury)" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"ApproveSettlement\",\"$SETTLEMENT_ID\",\"TreasuryMSP\",\"treasury_approver_001\"]}'" \
        "status:200"
    
    sleep 2
    
    # Test: Approve settlement (Branch)
    setBranchEnv
    run_test "Approve Settlement (Branch)" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"ApproveSettlement\",\"$SETTLEMENT_ID\",\"BranchMSP\",\"branch_approver_001\"]}'" \
        "status:200"
    
    sleep 2
    
    # Test: Execute settlement
    setTreasuryEnv
    run_test "Execute Settlement" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"ExecuteSettlement\",\"$SETTLEMENT_ID\"]}'" \
        "status:200"
    
    # Test: Get settlement history
    run_test "Get Settlement History" \
        "peer chaincode query -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"GetSettlementHistory\",\"$SETTLEMENT_ID\"]}'" \
        ""
    
    # Test: Query settlements by status
    run_test "Query Settlements by Status" \
        "peer chaincode query -C settlement-channel -n pbst_settlement -c '{\"Args\":[\"QuerySettlementsByStatus\",\"COMPLETED\"]}'" \
        ""
}

# ==================== RECONCILIATION CHAINCODE TESTS ====================
test_reconciliation_chaincode() {
    print_header "Testing PBST Reconciliation Chaincode"
    setTreasuryEnv
    
    # Test: Create reconciliation
    RECON_ID="RECON_$(date +%s)"
    run_test "Create Reconciliation" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"CreateReconciliation\",\"$RECON_ID\",\"ATM_001\",\"2024-01-15\",\"5000000\",\"4995000\"]}'" \
        "status:200"
    
    sleep 2
    
    # Test: Get reconciliation
    run_test "Get Reconciliation" \
        "peer chaincode query -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"GetReconciliation\",\"$RECON_ID\"]}'" \
        "$RECON_ID"
    
    # Test: Update reconciliation status
    run_test "Update Reconciliation Status" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"UpdateReconciliationStatus\",\"$RECON_ID\",\"VERIFIED\"]}'" \
        "status:200"
    
    # Test: Get daily reconciliation summary
    run_test "Get Daily Summary" \
        "peer chaincode query -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"GetDailySummary\",\"2024-01-15\"]}'" \
        ""
    
    # Test: Close reconciliation
    run_test "Close Reconciliation" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"CloseReconciliation\",\"$RECON_ID\"]}'" \
        "status:200"
}

# ==================== AUDIT CHAINCODE TESTS ====================
test_audit_chaincode() {
    print_header "Testing PBST Audit Chaincode"
    setTreasuryEnv
    
    # Test: Create audit entry
    AUDIT_ID="AUDIT_$(date +%s)"
    run_test "Create Audit Entry" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C audit-channel -n pbst_audit -c '{\"Args\":[\"CreateAuditEntry\",\"$AUDIT_ID\",\"SETTLEMENT\",\"SETTLEMENT_123\",\"Settlement executed\",\"treasury_user_001\"]}'" \
        "status:200"
    
    sleep 2
    
    # Test: Get audit entry
    run_test "Get Audit Entry" \
        "peer chaincode query -C audit-channel -n pbst_audit -c '{\"Args\":[\"GetAuditEntry\",\"$AUDIT_ID\"]}'" \
        "$AUDIT_ID"
    
    # Test: Query audit by type
    run_test "Query Audit by Type" \
        "peer chaincode query -C audit-channel -n pbst_audit -c '{\"Args\":[\"QueryAuditByType\",\"SETTLEMENT\"]}'" \
        ""
    
    # Test: Query audit by date range
    run_test "Query Audit by Date Range" \
        "peer chaincode query -C audit-channel -n pbst_audit -c '{\"Args\":[\"QueryAuditByDateRange\",\"2024-01-01\",\"2024-12-31\"]}'" \
        ""
    
    # Test: Generate compliance report
    setComplianceEnv
    run_test "Generate Compliance Report" \
        "peer chaincode invoke -o orderer0.orderer.pbst.com:7050 --tls --cafile $ORDERER_CA -C audit-channel -n pbst_audit -c '{\"Args\":[\"GenerateComplianceReport\",\"2024-01-01\",\"2024-01-31\"]}'" \
        "status:200"
}

# ==================== CROSS-ORGANIZATION TESTS ====================
test_cross_org() {
    print_header "Testing Cross-Organization Transactions"
    
    # Test: Branch can query settlement channel
    setBranchEnv
    run_test "Branch queries settlement channel" \
        "peer chaincode query -C settlement-channel -n pbst_token -c '{\"Args\":[\"GetTotalSupply\"]}'" \
        ""
    
    # Test: Compliance can query audit channel
    setComplianceEnv
    run_test "Compliance queries audit channel" \
        "peer chaincode query -C audit-channel -n pbst_audit -c '{\"Args\":[\"QueryAuditByType\",\"SETTLEMENT\"]}'" \
        ""
    
    # Test: Treasury can query all channels
    setTreasuryEnv
    run_test "Treasury queries reconciliation channel" \
        "peer chaincode query -C reconciliation-channel -n pbst_reconciliation -c '{\"Args\":[\"GetDailySummary\",\"2024-01-15\"]}'" \
        ""
}

# ==================== MAIN ====================
main() {
    print_header "PBST Chaincode Integration Test Suite"
    echo "Starting test execution at $(date)"
    echo ""
    
    # Run all test suites
    test_token_chaincode
    test_settlement_chaincode
    test_reconciliation_chaincode
    test_audit_chaincode
    test_cross_org
    
    # Print summary
    print_header "Test Summary"
    echo "Total Tests: $TOTAL"
    print_message "$GREEN" "Passed: $PASSED"
    print_message "$RED" "Failed: $FAILED"
    
    if [ $FAILED -eq 0 ]; then
        print_message "$GREEN" "ALL TESTS PASSED!"
        exit 0
    else
        print_message "$RED" "SOME TESTS FAILED!"
        exit 1
    fi
}

# Execute main
main "$@"
