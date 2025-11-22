#!/bin/bash
# User data script for Linode backend instances

set -e

# Update system
apt-get update
apt-get upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
rm get-docker.sh

# Install Docker Compose
curl -L "https://github.com/docker/compose/releases/download/v2.23.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose

# Create application directory
mkdir -p /opt/pbst-banking
cd /opt/pbst-banking

# Create environment file
cat <<EOF > .env
NODE_ENV=production
PORT=3000
INSTANCE_ID=${instance_index}

POSTGRES_HOST=${postgres_host}
POSTGRES_PORT=${postgres_port}
POSTGRES_USER=${postgres_user}
POSTGRES_PASSWORD=${postgres_password}
POSTGRES_DB=${postgres_db}
POSTGRES_SSL=true

REDIS_HOST=${redis_host}
REDIS_PORT=${redis_port}

JWT_SECRET=$(openssl rand -base64 32)
ENCRYPTION_KEY=$(openssl rand -base64 32)
EOF

# Create docker-compose file
cat <<EOF > docker-compose.yml
version: '3.8'

services:
  backend:
    image: pbst-banking/backend:latest
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
EOF

# Pull and start containers
docker-compose pull
docker-compose up -d

# Configure firewall
ufw allow 22/tcp
ufw allow 3000/tcp
ufw --force enable

echo "Linode backend deployment complete"
