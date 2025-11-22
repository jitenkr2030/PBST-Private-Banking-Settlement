#!/bin/bash
# Network Teardown and Cleanup Script
# PBST Hyperledger Fabric Network
# This script safely stops and cleans up the network

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_message() {
    local color=$1
    local message=$2
    echo -e "${color}${message}${NC}"
}

print_header() {
    echo ""
    print_message "$BLUE" "=========================================="
    print_message "$BLUE" "$1"
    print_message "$BLUE" "=========================================="
}

# Show usage
usage() {
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  stop       Stop all containers (preserves data)"
    echo "  down       Stop and remove containers (preserves volumes)"
    echo "  clean      Full cleanup (removes containers, volumes, crypto)"
    echo "  logs       Show recent logs from all containers"
    echo "  status     Show network status"
    echo "  help       Show this help message"
    echo ""
}

# Check if network is running
check_network() {
    if [ "$(docker ps -q -f name=peer0.treasury)" ]; then
        return 0
    else
        return 1
    fi
}

# Stop all containers
stop_network() {
    print_header "Stopping PBST Fabric Network"
    
    if check_network; then
        docker-compose -f docker-compose-fabric.yaml stop
        print_message "$GREEN" "Network stopped successfully. Data preserved."
    else
        print_message "$YELLOW" "Network is not running."
    fi
}

# Stop and remove containers (preserve volumes)
down_network() {
    print_header "Removing PBST Fabric Network Containers"
    
    docker-compose -f docker-compose-fabric.yaml down
    print_message "$GREEN" "Containers removed. Volumes preserved for restart."
}

# Full cleanup
clean_network() {
    print_header "Full Network Cleanup"
    
    print_message "$YELLOW" "WARNING: This will remove all containers, volumes, and crypto material!"
    read -p "Are you sure? (y/n): " -n 1 -r
    echo
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_message "$YELLOW" "Stopping containers..."
        docker-compose -f docker-compose-fabric.yaml down -v --remove-orphans 2>/dev/null || true
        
        print_message "$YELLOW" "Removing crypto material..."
        rm -rf ./crypto-config
        rm -rf ./system-genesis-block
        rm -rf ./channel-artifacts
        
        print_message "$YELLOW" "Removing chaincode packages..."
        rm -rf ./chaincode-packages
        rm -f *.tar.gz
        
        print_message "$YELLOW" "Removing wallet..."
        rm -rf ../wallet
        
        print_message "$YELLOW" "Pruning Docker resources..."
        docker volume prune -f 2>/dev/null || true
        docker network prune -f 2>/dev/null || true
        
        # Remove specific volumes
        docker volume rm $(docker volume ls -q -f name=pbst) 2>/dev/null || true
        
        print_message "$GREEN" "Full cleanup completed."
    else
        print_message "$YELLOW" "Cleanup cancelled."
    fi
}

# Show logs
show_logs() {
    print_header "Network Logs (last 50 lines per container)"
    
    if check_network; then
        echo ""
        print_message "$YELLOW" "=== Orderer Logs ==="
        docker logs --tail 10 orderer0.orderer.pbst.com 2>&1 | head -15
        
        echo ""
        print_message "$YELLOW" "=== Treasury Peer Logs ==="
        docker logs --tail 10 peer0.treasury.pbst.com 2>&1 | head -15
        
        echo ""
        print_message "$YELLOW" "=== Branch Peer Logs ==="
        docker logs --tail 10 peer0.branch.pbst.com 2>&1 | head -15
        
        echo ""
        print_message "$YELLOW" "=== Compliance Peer Logs ==="
        docker logs --tail 10 peer0.compliance.pbst.com 2>&1 | head -15
        
        echo ""
        print_message "$GREEN" "Use 'docker logs -f <container_name>' for live logs"
    else
        print_message "$RED" "Network is not running."
    fi
}

# Show network status
show_status() {
    print_header "PBST Fabric Network Status"
    
    echo ""
    print_message "$YELLOW" "=== Running Containers ==="
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" --filter "network=pbst_fabric_network"
    
    echo ""
    print_message "$YELLOW" "=== Container Count ==="
    RUNNING=$(docker ps -q --filter "network=pbst_fabric_network" | wc -l)
    print_message "$GREEN" "Running containers: $RUNNING / 19"
    
    echo ""
    print_message "$YELLOW" "=== Volume Status ==="
    docker volume ls --filter "name=pbst" --format "table {{.Name}}\t{{.Driver}}"
    
    echo ""
    print_message "$YELLOW" "=== Network Status ==="
    docker network inspect pbst_fabric_network --format '{{.Name}}: {{len .Containers}} containers' 2>/dev/null || print_message "$RED" "Network not found"
    
    if check_network; then
        echo ""
        print_message "$YELLOW" "=== Peer Channel Status ==="
        docker exec peer0.treasury.pbst.com peer channel list 2>/dev/null || print_message "$RED" "Cannot query peer"
        
        echo ""
        print_message "$YELLOW" "=== Chaincode Status ==="
        docker exec peer0.treasury.pbst.com peer lifecycle chaincode queryinstalled 2>/dev/null | head -20 || print_message "$RED" "Cannot query chaincode"
    fi
}

# Resource usage
show_resources() {
    print_header "Resource Usage"
    
    if check_network; then
        docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}" \
            $(docker ps -q --filter "network=pbst_fabric_network")
    else
        print_message "$RED" "Network is not running."
    fi
}

# Restart specific component
restart_component() {
    local component=$1
    print_header "Restarting: $component"
    
    docker restart $component
    sleep 3
    docker logs --tail 5 $component
    print_message "$GREEN" "$component restarted successfully."
}

# Health check
health_check() {
    print_header "Network Health Check"
    
    echo ""
    print_message "$YELLOW" "Checking Orderers..."
    for orderer in orderer0 orderer1 orderer2; do
        if docker ps -q -f "name=${orderer}.orderer.pbst.com" | grep -q .; then
            print_message "$GREEN" "  [OK] ${orderer}.orderer.pbst.com"
        else
            print_message "$RED" "  [FAIL] ${orderer}.orderer.pbst.com"
        fi
    done
    
    echo ""
    print_message "$YELLOW" "Checking Treasury Peers..."
    for peer in peer0 peer1 peer2; do
        if docker ps -q -f "name=${peer}.treasury.pbst.com" | grep -q .; then
            print_message "$GREEN" "  [OK] ${peer}.treasury.pbst.com"
        else
            print_message "$RED" "  [FAIL] ${peer}.treasury.pbst.com"
        fi
    done
    
    echo ""
    print_message "$YELLOW" "Checking Branch Peers..."
    for peer in peer0 peer1 peer2; do
        if docker ps -q -f "name=${peer}.branch.pbst.com" | grep -q .; then
            print_message "$GREEN" "  [OK] ${peer}.branch.pbst.com"
        else
            print_message "$RED" "  [FAIL] ${peer}.branch.pbst.com"
        fi
    done
    
    echo ""
    print_message "$YELLOW" "Checking Compliance Peers..."
    for peer in peer0 peer1; do
        if docker ps -q -f "name=${peer}.compliance.pbst.com" | grep -q .; then
            print_message "$GREEN" "  [OK] ${peer}.compliance.pbst.com"
        else
            print_message "$RED" "  [FAIL] ${peer}.compliance.pbst.com"
        fi
    done
    
    echo ""
    print_message "$YELLOW" "Checking CouchDB Instances..."
    for i in 0 1 2; do
        for org in treasury branch; do
            if docker ps -q -f "name=couchdb${i}-${org}" | grep -q .; then
                print_message "$GREEN" "  [OK] couchdb${i}-${org}"
            else
                print_message "$RED" "  [FAIL] couchdb${i}-${org}"
            fi
        done
    done
    for i in 0 1; do
        if docker ps -q -f "name=couchdb${i}-compliance" | grep -q .; then
            print_message "$GREEN" "  [OK] couchdb${i}-compliance"
        else
            print_message "$RED" "  [FAIL] couchdb${i}-compliance"
        fi
    done
    
    echo ""
    print_message "$YELLOW" "Checking Certificate Authorities..."
    for org in treasury branch compliance; do
        if docker ps -q -f "name=ca.${org}.pbst.com" | grep -q .; then
            print_message "$GREEN" "  [OK] ca.${org}.pbst.com"
        else
            print_message "$RED" "  [FAIL] ca.${org}.pbst.com"
        fi
    done
}

# Main
case "$1" in
    stop)
        stop_network
        ;;
    down)
        down_network
        ;;
    clean)
        clean_network
        ;;
    logs)
        show_logs
        ;;
    status)
        show_status
        ;;
    resources)
        show_resources
        ;;
    health)
        health_check
        ;;
    restart)
        if [ -z "$2" ]; then
            print_message "$RED" "Please specify component to restart."
            echo "Example: $0 restart peer0.treasury.pbst.com"
        else
            restart_component $2
        fi
        ;;
    help|--help|-h)
        usage
        ;;
    *)
        print_message "$RED" "Invalid option: $1"
        usage
        exit 1
        ;;
esac
