#!/bin/bash
# Backup and Recovery Script for PBST Fabric Network
# Creates full backups of crypto material, ledger data, and configuration

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="pbst_fabric_backup_${TIMESTAMP}"

print_message() {
    echo -e "${1}${2}${NC}"
}

print_header() {
    echo ""
    print_message "$BLUE" "=========================================="
    print_message "$BLUE" "$1"
    print_message "$BLUE" "=========================================="
}

# Show usage
usage() {
    echo "Usage: $0 [COMMAND] [OPTIONS]"
    echo ""
    echo "Commands:"
    echo "  backup        Create a full backup"
    echo "  restore       Restore from a backup"
    echo "  list          List available backups"
    echo "  verify        Verify backup integrity"
    echo "  cleanup       Remove old backups (keep last N)"
    echo ""
    echo "Options:"
    echo "  --dir DIR     Backup directory (default: ./backups)"
    echo "  --name NAME   Backup name (for restore)"
    echo "  --keep N      Number of backups to keep (for cleanup)"
    echo ""
}

# Create backup directory structure
create_backup_dirs() {
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/crypto-config"
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/ledger-data"
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/couchdb-data"
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/config"
    mkdir -p "$BACKUP_DIR/$BACKUP_NAME/chaincode"
}

# Backup crypto material
backup_crypto() {
    print_message "$YELLOW" "Backing up crypto material..."
    
    if [ -d "./crypto-config" ]; then
        cp -r ./crypto-config/* "$BACKUP_DIR/$BACKUP_NAME/crypto-config/"
        print_message "$GREEN" "  Crypto material backed up"
    else
        print_message "$RED" "  Warning: crypto-config directory not found"
    fi
}

# Backup configuration files
backup_config() {
    print_message "$YELLOW" "Backing up configuration files..."
    
    for file in crypto-config.yaml configtx.yaml docker-compose-fabric.yaml network.sh; do
        if [ -f "./$file" ]; then
            cp "./$file" "$BACKUP_DIR/$BACKUP_NAME/config/"
        fi
    done
    
    if [ -d "./scripts" ]; then
        cp -r ./scripts "$BACKUP_DIR/$BACKUP_NAME/config/"
    fi
    
    if [ -d "./system-genesis-block" ]; then
        cp -r ./system-genesis-block "$BACKUP_DIR/$BACKUP_NAME/config/"
    fi
    
    if [ -d "./channel-artifacts" ]; then
        cp -r ./channel-artifacts "$BACKUP_DIR/$BACKUP_NAME/config/"
    fi
    
    print_message "$GREEN" "  Configuration files backed up"
}

# Backup ledger data from peer containers
backup_ledger_data() {
    print_message "$YELLOW" "Backing up ledger data from peers..."
    
    # List of peers to backup
    PEERS=(
        "peer0.treasury.pbst.com"
        "peer1.treasury.pbst.com"
        "peer2.treasury.pbst.com"
        "peer0.branch.pbst.com"
        "peer1.branch.pbst.com"
        "peer2.branch.pbst.com"
        "peer0.compliance.pbst.com"
        "peer1.compliance.pbst.com"
    )
    
    for peer in "${PEERS[@]}"; do
        if docker ps -q -f "name=$peer" | grep -q .; then
            print_message "$YELLOW" "  Backing up $peer..."
            mkdir -p "$BACKUP_DIR/$BACKUP_NAME/ledger-data/$peer"
            
            # Export ledger using docker cp
            docker cp "$peer:/var/hyperledger/production/ledgersData" \
                "$BACKUP_DIR/$BACKUP_NAME/ledger-data/$peer/" 2>/dev/null || \
                print_message "$RED" "    Warning: Could not backup ledger from $peer"
            
            print_message "$GREEN" "    Backed up"
        else
            print_message "$YELLOW" "  Skipping $peer (not running)"
        fi
    done
}

# Backup CouchDB data
backup_couchdb() {
    print_message "$YELLOW" "Backing up CouchDB data..."
    
    # List of CouchDB instances
    COUCHDBS=(
        "couchdb0-treasury:5984"
        "couchdb1-treasury:5984"
        "couchdb2-treasury:5984"
        "couchdb0-branch:5984"
        "couchdb1-branch:5984"
        "couchdb2-branch:5984"
        "couchdb0-compliance:5984"
        "couchdb1-compliance:5984"
    )
    
    for couchdb in "${COUCHDBS[@]}"; do
        container=$(echo $couchdb | cut -d: -f1)
        if docker ps -q -f "name=$container" | grep -q .; then
            print_message "$YELLOW" "  Backing up $container..."
            mkdir -p "$BACKUP_DIR/$BACKUP_NAME/couchdb-data/$container"
            
            # Get list of databases and export
            docker exec "$container" curl -s http://admin:adminpw@localhost:5984/_all_dbs 2>/dev/null | \
                jq -r '.[]' 2>/dev/null | while read db; do
                if [[ "$db" != "_"* ]]; then
                    docker exec "$container" curl -s "http://admin:adminpw@localhost:5984/$db/_all_docs?include_docs=true" \
                        > "$BACKUP_DIR/$BACKUP_NAME/couchdb-data/$container/${db}.json" 2>/dev/null
                fi
            done
            
            print_message "$GREEN" "    Backed up"
        else
            print_message "$YELLOW" "  Skipping $container (not running)"
        fi
    done
}

# Backup chaincode packages
backup_chaincode() {
    print_message "$YELLOW" "Backing up chaincode packages..."
    
    if [ -d "../chaincode" ]; then
        cp -r ../chaincode "$BACKUP_DIR/$BACKUP_NAME/chaincode/"
        print_message "$GREEN" "  Chaincode packages backed up"
    elif [ -d "./chaincode" ]; then
        cp -r ./chaincode "$BACKUP_DIR/$BACKUP_NAME/chaincode/"
        print_message "$GREEN" "  Chaincode packages backed up"
    else
        print_message "$YELLOW" "  No chaincode directory found"
    fi
    
    # Backup installed chaincode info
    if docker ps -q -f "name=peer0.treasury.pbst.com" | grep -q .; then
        docker exec peer0.treasury.pbst.com peer lifecycle chaincode queryinstalled 2>/dev/null \
            > "$BACKUP_DIR/$BACKUP_NAME/chaincode/installed_chaincodes.txt" || true
    fi
}

# Create backup manifest
create_manifest() {
    print_message "$YELLOW" "Creating backup manifest..."
    
    cat > "$BACKUP_DIR/$BACKUP_NAME/manifest.json" << EOF
{
    "backup_name": "$BACKUP_NAME",
    "timestamp": "$(date -Iseconds)",
    "fabric_version": "2.5",
    "network": "PBST Private Banking Settlement Token",
    "organizations": ["TreasuryMSP", "BranchMSP", "ComplianceMSP", "OrdererMSP"],
    "channels": ["settlement-channel", "reconciliation-channel", "audit-channel"],
    "chaincodes": ["pbst_token", "pbst_settlement", "pbst_reconciliation", "pbst_audit"],
    "contents": {
        "crypto_config": true,
        "configuration": true,
        "ledger_data": true,
        "couchdb_data": true,
        "chaincode": true
    }
}
EOF
    print_message "$GREEN" "  Manifest created"
}

# Compress backup
compress_backup() {
    print_message "$YELLOW" "Compressing backup..."
    
    cd "$BACKUP_DIR"
    tar -czf "${BACKUP_NAME}.tar.gz" "$BACKUP_NAME"
    rm -rf "$BACKUP_NAME"
    
    SIZE=$(du -h "${BACKUP_NAME}.tar.gz" | cut -f1)
    print_message "$GREEN" "  Backup compressed: ${BACKUP_NAME}.tar.gz ($SIZE)"
    cd - > /dev/null
}

# Full backup
do_backup() {
    print_header "Creating Full Backup"
    echo "Backup name: $BACKUP_NAME"
    echo "Backup directory: $BACKUP_DIR"
    echo ""
    
    create_backup_dirs
    backup_crypto
    backup_config
    backup_ledger_data
    backup_couchdb
    backup_chaincode
    create_manifest
    compress_backup
    
    print_header "Backup Complete"
    print_message "$GREEN" "Backup saved to: $BACKUP_DIR/${BACKUP_NAME}.tar.gz"
}

# Restore from backup
do_restore() {
    local backup_file=$1
    
    if [ -z "$backup_file" ]; then
        print_message "$RED" "Please specify backup file to restore"
        echo "Usage: $0 restore --name backup_name"
        exit 1
    fi
    
    if [ ! -f "$BACKUP_DIR/${backup_file}.tar.gz" ]; then
        print_message "$RED" "Backup file not found: $BACKUP_DIR/${backup_file}.tar.gz"
        exit 1
    fi
    
    print_header "Restoring from Backup"
    print_message "$YELLOW" "WARNING: This will overwrite current configuration!"
    read -p "Are you sure? (y/n): " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_message "$YELLOW" "Restore cancelled."
        exit 0
    fi
    
    # Stop network if running
    if docker ps -q -f "name=peer0.treasury" | grep -q .; then
        print_message "$YELLOW" "Stopping network..."
        docker-compose -f docker-compose-fabric.yaml down 2>/dev/null || true
    fi
    
    # Extract backup
    print_message "$YELLOW" "Extracting backup..."
    cd "$BACKUP_DIR"
    tar -xzf "${backup_file}.tar.gz"
    cd - > /dev/null
    
    # Restore crypto material
    print_message "$YELLOW" "Restoring crypto material..."
    rm -rf ./crypto-config
    cp -r "$BACKUP_DIR/$backup_file/crypto-config" ./
    
    # Restore configuration
    print_message "$YELLOW" "Restoring configuration..."
    cp -r "$BACKUP_DIR/$backup_file/config"/* ./ 2>/dev/null || true
    
    # Cleanup extracted backup
    rm -rf "$BACKUP_DIR/$backup_file"
    
    print_header "Restore Complete"
    print_message "$GREEN" "Configuration restored. Start network with ./network.sh"
}

# List backups
do_list() {
    print_header "Available Backups"
    
    if [ -d "$BACKUP_DIR" ]; then
        ls -lh "$BACKUP_DIR"/*.tar.gz 2>/dev/null | while read line; do
            file=$(echo "$line" | awk '{print $NF}')
            size=$(echo "$line" | awk '{print $5}')
            date=$(echo "$line" | awk '{print $6, $7, $8}')
            echo "  $(basename $file) - $size - $date"
        done
        
        if [ -z "$(ls -A $BACKUP_DIR/*.tar.gz 2>/dev/null)" ]; then
            print_message "$YELLOW" "No backups found in $BACKUP_DIR"
        fi
    else
        print_message "$YELLOW" "Backup directory does not exist: $BACKUP_DIR"
    fi
}

# Verify backup
do_verify() {
    local backup_file=$1
    
    if [ -z "$backup_file" ]; then
        print_message "$RED" "Please specify backup file to verify"
        exit 1
    fi
    
    print_header "Verifying Backup: $backup_file"
    
    if [ ! -f "$BACKUP_DIR/${backup_file}.tar.gz" ]; then
        print_message "$RED" "Backup file not found"
        exit 1
    fi
    
    # Test archive integrity
    print_message "$YELLOW" "Testing archive integrity..."
    if tar -tzf "$BACKUP_DIR/${backup_file}.tar.gz" > /dev/null 2>&1; then
        print_message "$GREEN" "  Archive integrity: OK"
    else
        print_message "$RED" "  Archive integrity: FAILED"
        exit 1
    fi
    
    # List contents
    print_message "$YELLOW" "Archive contents:"
    tar -tzf "$BACKUP_DIR/${backup_file}.tar.gz" | head -20
    echo "  ..."
    
    # Show manifest
    print_message "$YELLOW" "Backup manifest:"
    tar -xzf "$BACKUP_DIR/${backup_file}.tar.gz" -O "${backup_file}/manifest.json" 2>/dev/null || \
        print_message "$RED" "  Manifest not found"
    
    print_message "$GREEN" "Verification complete"
}

# Cleanup old backups
do_cleanup() {
    local keep=${1:-5}
    
    print_header "Cleaning Up Old Backups"
    print_message "$YELLOW" "Keeping last $keep backups..."
    
    if [ -d "$BACKUP_DIR" ]; then
        # Count backups
        count=$(ls -1 "$BACKUP_DIR"/*.tar.gz 2>/dev/null | wc -l)
        
        if [ "$count" -le "$keep" ]; then
            print_message "$GREEN" "No cleanup needed ($count backups exist)"
        else
            # Remove oldest backups
            to_remove=$((count - keep))
            print_message "$YELLOW" "Removing $to_remove old backup(s)..."
            
            ls -1t "$BACKUP_DIR"/*.tar.gz | tail -n $to_remove | while read file; do
                print_message "$YELLOW" "  Removing: $(basename $file)"
                rm -f "$file"
            done
            
            print_message "$GREEN" "Cleanup complete"
        fi
    else
        print_message "$YELLOW" "Backup directory does not exist"
    fi
}

# Parse arguments
COMMAND=""
BACKUP_NAME_ARG=""
KEEP_COUNT=5

while [[ $# -gt 0 ]]; do
    case $1 in
        backup|restore|list|verify|cleanup)
            COMMAND=$1
            shift
            ;;
        --dir)
            BACKUP_DIR=$2
            shift 2
            ;;
        --name)
            BACKUP_NAME_ARG=$2
            shift 2
            ;;
        --keep)
            KEEP_COUNT=$2
            shift 2
            ;;
        help|--help|-h)
            usage
            exit 0
            ;;
        *)
            print_message "$RED" "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

# Execute command
case $COMMAND in
    backup)
        do_backup
        ;;
    restore)
        do_restore "$BACKUP_NAME_ARG"
        ;;
    list)
        do_list
        ;;
    verify)
        do_verify "$BACKUP_NAME_ARG"
        ;;
    cleanup)
        do_cleanup "$KEEP_COUNT"
        ;;
    *)
        usage
        exit 1
        ;;
esac
