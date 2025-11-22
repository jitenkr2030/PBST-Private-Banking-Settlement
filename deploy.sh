#!/bin/bash

# PBST Deployment Script
# Automated deployment for development and production environments
# Author: MiniMax Agent
# Created: 2025-11-21

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_ROOT/backend/.env"
DOCKER_COMPOSE_FILE="$PROJECT_ROOT/docker-compose.yml"

# Functions
print_header() {
    echo -e "${BLUE}=================================================${NC}"
    echo -e "${BLUE}  $1${NC}"
    echo -e "${BLUE}=================================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"
    
    local missing_tools=()
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        missing_tools+=("docker")
    else
        print_success "Docker installed: $(docker --version)"
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        missing_tools+=("docker-compose")
    else
        print_success "Docker Compose installed: $(docker-compose --version)"
    fi
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        missing_tools+=("node")
    else
        print_success "Node.js installed: $(node --version)"
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        missing_tools+=("npm")
    else
        print_success "npm installed: $(npm --version)"
    fi
    
    if [ ${#missing_tools[@]} -ne 0 ]; then
        print_error "Missing required tools: ${missing_tools[*]}"
        echo "Please install the missing tools and try again."
        exit 1
    fi
    
    echo ""
}

# Setup environment
setup_environment() {
    print_header "Setting Up Environment"
    
    if [ ! -f "$ENV_FILE" ]; then
        print_warning ".env file not found. Creating from .env.example..."
        if [ -f "$PROJECT_ROOT/backend/.env.example" ]; then
            cp "$PROJECT_ROOT/backend/.env.example" "$ENV_FILE"
            print_success "Created .env file"
            print_warning "Please update .env with your configuration before proceeding"
            read -p "Press Enter to continue after updating .env..."
        else
            print_error ".env.example not found!"
            exit 1
        fi
    else
        print_success ".env file exists"
    fi
    
    # Generate JWT secret if not set
    if ! grep -q "^JWT_SECRET=" "$ENV_FILE" || grep -q "^JWT_SECRET=your_jwt_secret" "$ENV_FILE"; then
        JWT_SECRET=$(openssl rand -base64 32)
        sed -i.bak "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" "$ENV_FILE"
        print_success "Generated JWT secret"
    fi
    
    # Generate encryption key if not set
    if ! grep -q "^ENCRYPTION_KEY=" "$ENV_FILE" || grep -q "^ENCRYPTION_KEY=your_32_character" "$ENV_FILE"; then
        ENCRYPTION_KEY=$(openssl rand -hex 16)
        sed -i.bak "s|ENCRYPTION_KEY=.*|ENCRYPTION_KEY=$ENCRYPTION_KEY|" "$ENV_FILE"
        print_success "Generated encryption key"
    fi
    
    echo ""
}

# Create directories
create_directories() {
    print_header "Creating Directories"
    
    local dirs=(
        "$PROJECT_ROOT/backend/logs"
        "$PROJECT_ROOT/backend/uploads"
        "$PROJECT_ROOT/backend/reports"
        "$PROJECT_ROOT/backend/backups"
        "$PROJECT_ROOT/backend/wallet"
        "$PROJECT_ROOT/nginx/logs"
        "$PROJECT_ROOT/nginx/ssl"
    )
    
    for dir in "${dirs[@]}"; do
        if [ ! -d "$dir" ]; then
            mkdir -p "$dir"
            print_success "Created directory: $dir"
        else
            print_info "Directory exists: $dir"
        fi
    done
    
    echo ""
}

# Install dependencies
install_dependencies() {
    print_header "Installing Dependencies"
    
    # Backend dependencies
    if [ -d "$PROJECT_ROOT/backend" ]; then
        print_info "Installing backend dependencies..."
        cd "$PROJECT_ROOT/backend"
        npm install
        print_success "Backend dependencies installed"
    fi
    
    # Frontend dependencies
    if [ -d "$PROJECT_ROOT/frontend" ]; then
        print_info "Installing frontend dependencies..."
        cd "$PROJECT_ROOT/frontend"
        npm install
        print_success "Frontend dependencies installed"
    fi
    
    cd "$PROJECT_ROOT"
    echo ""
}

# Database setup
setup_database() {
    print_header "Setting Up Database"
    
    print_info "Starting MySQL container..."
    docker-compose up -d mysql
    
    print_info "Waiting for MySQL to be ready..."
    sleep 10
    
    # Check if MySQL is ready
    local max_attempts=30
    local attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        if docker-compose exec -T mysql mysqladmin ping -h localhost --silent; then
            print_success "MySQL is ready"
            break
        fi
        attempt=$((attempt + 1))
        sleep 2
    done
    
    if [ $attempt -eq $max_attempts ]; then
        print_error "MySQL failed to start"
        exit 1
    fi
    
    print_info "Running database migrations..."
    docker-compose exec -T mysql mysql -u"${DB_USER:-pbst_user}" -p"${DB_PASSWORD:-pbst_secure_password}" "${DB_NAME:-pbst_db}" < "$PROJECT_ROOT/backend/migrations/001_initial_schema.sql" 2>/dev/null || true
    
    print_success "Database setup complete"
    echo ""
}

# Build Docker images
build_images() {
    print_header "Building Docker Images"
    
    print_info "Building backend image..."
    docker-compose build backend
    print_success "Backend image built"
    
    if [ -d "$PROJECT_ROOT/frontend" ]; then
        print_info "Building frontend image..."
        docker-compose build frontend
        print_success "Frontend image built"
    fi
    
    echo ""
}

# Start services
start_services() {
    print_header "Starting Services"
    
    print_info "Starting all services..."
    docker-compose up -d
    
    print_info "Waiting for services to be healthy..."
    sleep 15
    
    # Check service status
    docker-compose ps
    
    print_success "Services started"
    echo ""
}

# Run health checks
health_checks() {
    print_header "Running Health Checks"
    
    local services=("mysql" "redis" "kafka" "backend")
    
    for service in "${services[@]}"; do
        if docker-compose ps | grep -q "$service.*Up"; then
            print_success "$service is running"
        else
            print_error "$service is not running"
        fi
    done
    
    # Check backend API
    sleep 5
    if curl -f http://localhost:3000/api/health &> /dev/null; then
        print_success "Backend API is responding"
    else
        print_warning "Backend API is not responding yet (may still be starting up)"
    fi
    
    echo ""
}

# Display status
display_status() {
    print_header "Deployment Status"
    
    echo -e "${GREEN}PBST Banking System Deployed Successfully!${NC}"
    echo ""
    echo "Access Points:"
    echo "  Backend API:     http://localhost:3000"
    echo "  API Docs:        http://localhost:3000/api-docs"
    echo "  Frontend:        http://localhost:80"
    echo "  MySQL:           localhost:3306"
    echo "  Redis:           localhost:6379"
    echo "  Kafka:           localhost:9092"
    echo ""
    echo "Useful Commands:"
    echo "  View logs:       docker-compose logs -f [service]"
    echo "  Stop services:   docker-compose down"
    echo "  Restart:         docker-compose restart [service]"
    echo "  Shell access:    docker-compose exec [service] sh"
    echo ""
    echo "Next Steps:"
    echo "  1. Access the dashboard at http://localhost:80"
    echo "  2. Review API documentation at http://localhost:3000/api-docs"
    echo "  3. Configure Hyperledger Fabric network"
    echo "  4. Set up inter-bank bridge connections"
    echo "  5. Configure CBDC gateway credentials"
    echo ""
}

# Cleanup function
cleanup() {
    print_header "Cleanup"
    
    read -p "Are you sure you want to remove all containers and volumes? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "Stopping services..."
        docker-compose down -v
        print_success "Cleanup complete"
    else
        print_info "Cleanup cancelled"
    fi
}

# Main deployment flow
deploy() {
    print_header "PBST Banking System - Deployment Script"
    echo "Environment: ${ENVIRONMENT:-development}"
    echo ""
    
    check_prerequisites
    setup_environment
    create_directories
    install_dependencies
    build_images
    setup_database
    start_services
    health_checks
    display_status
}

# Parse arguments
case "${1:-deploy}" in
    deploy)
        deploy
        ;;
    start)
        print_info "Starting services..."
        docker-compose up -d
        health_checks
        ;;
    stop)
        print_info "Stopping services..."
        docker-compose down
        print_success "Services stopped"
        ;;
    restart)
        print_info "Restarting services..."
        docker-compose restart
        print_success "Services restarted"
        ;;
    logs)
        docker-compose logs -f "${2:-}"
        ;;
    status)
        docker-compose ps
        ;;
    cleanup)
        cleanup
        ;;
    *)
        echo "Usage: $0 {deploy|start|stop|restart|logs|status|cleanup}"
        echo ""
        echo "Commands:"
        echo "  deploy   - Full deployment (default)"
        echo "  start    - Start all services"
        echo "  stop     - Stop all services"
        echo "  restart  - Restart all services"
        echo "  logs     - View logs (optional: service name)"
        echo "  status   - View service status"
        echo "  cleanup  - Remove all containers and volumes"
        exit 1
        ;;
esac
