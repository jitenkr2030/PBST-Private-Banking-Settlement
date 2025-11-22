#!/bin/bash

# Fabric Network Admin UI Startup Script
# Author: MiniMax Agent
# Version: 1.0.0

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ADMIN_UI_DIR="$SCRIPT_DIR"

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     Fabric Network Admin UI - Startup Script          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js is not installed${NC}"
    echo -e "${YELLOW}  Please install Node.js 18.0.0 or higher${NC}"
    echo -e "${YELLOW}  Visit: https://nodejs.org/${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}✗ Node.js version $NODE_VERSION is too old${NC}"
    echo -e "${YELLOW}  Please upgrade to Node.js 18.0.0 or higher${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js $(node -v) detected${NC}"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo -e "${RED}✗ npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm $(npm -v) detected${NC}"
echo ""

# Check if dependencies are installed
if [ ! -d "$ADMIN_UI_DIR/node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    cd "$ADMIN_UI_DIR"
    npm install
    echo -e "${GREEN}✓ Dependencies installed${NC}"
    echo ""
else
    echo -e "${GREEN}✓ Dependencies already installed${NC}"
    echo ""
fi

# Check if Fabric network is running
echo -e "${BLUE}Checking Fabric network status...${NC}"

PEER_COUNT=$(docker ps --filter "name=peer" --filter "status=running" --format "{{.Names}}" | wc -l)
ORDERER_COUNT=$(docker ps --filter "name=orderer" --filter "status=running" --format "{{.Names}}" | wc -l)

if [ "$PEER_COUNT" -eq 0 ] || [ "$ORDERER_COUNT" -eq 0 ]; then
    echo -e "${YELLOW}⚠ Warning: Fabric network does not appear to be running${NC}"
    echo -e "${YELLOW}  Expected: 8 peers and 3 orderers${NC}"
    echo -e "${YELLOW}  Found: $PEER_COUNT peers and $ORDERER_COUNT orderers${NC}"
    echo ""
    echo -e "${YELLOW}  To start the network, run:${NC}"
    echo -e "${YELLOW}    cd ../fabric-network${NC}"
    echo -e "${YELLOW}    ./network.sh up${NC}"
    echo ""
    read -p "Continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${RED}Startup cancelled${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✓ Fabric network is running${NC}"
    echo -e "${GREEN}  • $PEER_COUNT peers${NC}"
    echo -e "${GREEN}  • $ORDERER_COUNT orderers${NC}"
fi

echo ""

# Check if connection profile exists
CONNECTION_PROFILE="$SCRIPT_DIR/../connection-profiles/connection-treasury.json"
if [ ! -f "$CONNECTION_PROFILE" ]; then
    echo -e "${YELLOW}⚠ Warning: Connection profile not found${NC}"
    echo -e "${YELLOW}  Expected: $CONNECTION_PROFILE${NC}"
    echo ""
fi

# Check if port 3001 is available
if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo -e "${RED}✗ Port 3001 is already in use${NC}"
    echo ""
    PID=$(lsof -Pi :3001 -sTCP:LISTEN -t)
    echo -e "${YELLOW}  Process using port 3001: PID $PID${NC}"
    echo ""
    read -p "Kill process and continue? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        kill -9 $PID
        echo -e "${GREEN}✓ Process killed${NC}"
    else
        echo -e "${RED}Startup cancelled${NC}"
        echo -e "${YELLOW}  You can change the port by setting: export PORT=3002${NC}"
        exit 1
    fi
fi

echo ""
echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║              Starting Admin UI Server...              ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Start the server
cd "$ADMIN_UI_DIR"
export NODE_ENV=production

echo -e "${GREEN}🚀 Starting server...${NC}"
echo ""

# Run server
node server.js

# This will only execute if server crashes
echo ""
echo -e "${RED}✗ Server stopped unexpectedly${NC}"
echo -e "${YELLOW}  Check logs above for errors${NC}"
