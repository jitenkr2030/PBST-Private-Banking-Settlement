# DigitalOcean Terraform Configuration for PBST Banking System
# Provider: DigitalOcean
# Services: Droplets, Managed PostgreSQL, Redis, Load Balancer, Spaces (S3)

terraform {
  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.34"
    }
  }
  required_version = ">= 1.0"
}

provider "digitalocean" {
  token = var.do_token
}

# Variables
variable "do_token" {
  description = "DigitalOcean API Token"
  type        = string
  sensitive   = true
}

variable "region" {
  description = "DigitalOcean region"
  type        = string
  default     = "nyc3"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "production"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "pbst-banking"
}

variable "droplet_size" {
  description = "Droplet size"
  type        = string
  default     = "s-2vcpu-4gb"
}

variable "db_size" {
  description = "Database cluster size"
  type        = string
  default     = "db-s-2vcpu-4gb"
}

variable "redis_size" {
  description = "Redis cluster size"
  type        = string
  default     = "db-s-1vcpu-2gb"
}

# SSH Key
resource "digitalocean_ssh_key" "pbst_key" {
  name       = "${var.project_name}-ssh-key"
  public_key = file("~/.ssh/id_rsa.pub")
}

# VPC Network
resource "digitalocean_vpc" "pbst_vpc" {
  name     = "${var.project_name}-vpc-${var.environment}"
  region   = var.region
  ip_range = "10.10.0.0/16"
}

# Project
resource "digitalocean_project" "pbst_project" {
  name        = var.project_name
  description = "PBST Banking System - ${var.environment}"
  purpose     = "Web Application"
  environment = var.environment
}

# PostgreSQL Database Cluster
resource "digitalocean_database_cluster" "pbst_postgres" {
  name       = "${var.project_name}-postgres-${var.environment}"
  engine     = "pg"
  version    = "16"
  size       = var.db_size
  region     = var.region
  node_count = 2

  private_network_uuid = digitalocean_vpc.pbst_vpc.id

  tags = ["${var.project_name}", var.environment, "database"]
}

# PostgreSQL Database
resource "digitalocean_database_db" "pbst_db" {
  cluster_id = digitalocean_database_cluster.pbst_postgres.id
  name       = "pbst_banking"
}

# Database User
resource "digitalocean_database_user" "pbst_db_user" {
  cluster_id = digitalocean_database_cluster.pbst_postgres.id
  name       = "pbst_admin"
}

# PostgreSQL Connection Pool
resource "digitalocean_database_connection_pool" "pbst_pool" {
  cluster_id = digitalocean_database_cluster.pbst_postgres.id
  name       = "pbst-pool"
  mode       = "transaction"
  size       = 20
  db_name    = digitalocean_database_db.pbst_db.name
  user       = digitalocean_database_user.pbst_db_user.name
}

# Redis Cluster
resource "digitalocean_database_cluster" "pbst_redis" {
  name       = "${var.project_name}-redis-${var.environment}"
  engine     = "redis"
  version    = "7"
  size       = var.redis_size
  region     = var.region
  node_count = 1

  private_network_uuid = digitalocean_vpc.pbst_vpc.id

  tags = ["${var.project_name}", var.environment, "cache"]
}

# Backend Droplets
resource "digitalocean_droplet" "backend" {
  count  = 3
  image  = "docker-20-04"
  name   = "${var.project_name}-backend-${count.index + 1}-${var.environment}"
  region = var.region
  size   = var.droplet_size

  ssh_keys = [digitalocean_ssh_key.pbst_key.id]
  vpc_uuid = digitalocean_vpc.pbst_vpc.id

  user_data = templatefile("${path.module}/user_data_backend.sh", {
    postgres_host     = digitalocean_database_cluster.pbst_postgres.private_host
    postgres_port     = digitalocean_database_cluster.pbst_postgres.port
    postgres_user     = digitalocean_database_user.pbst_db_user.name
    postgres_password = digitalocean_database_user.pbst_db_user.password
    postgres_db       = digitalocean_database_db.pbst_db.name
    redis_host        = digitalocean_database_cluster.pbst_redis.private_host
    redis_port        = digitalocean_database_cluster.pbst_redis.port
    redis_password    = digitalocean_database_cluster.pbst_redis.password
  })

  tags = ["${var.project_name}", var.environment, "backend", "app"]
}

# Frontend Droplets
resource "digitalocean_droplet" "frontend" {
  count  = 2
  image  = "docker-20-04"
  name   = "${var.project_name}-frontend-${count.index + 1}-${var.environment}"
  region = var.region
  size   = "s-1vcpu-2gb"

  ssh_keys = [digitalocean_ssh_key.pbst_key.id]
  vpc_uuid = digitalocean_vpc.pbst_vpc.id

  user_data = file("${path.module}/user_data_frontend.sh")

  tags = ["${var.project_name}", var.environment, "frontend", "app"]
}

# Load Balancer
resource "digitalocean_loadbalancer" "pbst_lb" {
  name   = "${var.project_name}-lb-${var.environment}"
  region = var.region

  vpc_uuid = digitalocean_vpc.pbst_vpc.id

  forwarding_rule {
    entry_port     = 443
    entry_protocol = "https"

    target_port     = 80
    target_protocol = "http"

    certificate_name = digitalocean_certificate.pbst_cert.name
  }

  forwarding_rule {
    entry_port     = 80
    entry_protocol = "http"

    target_port     = 80
    target_protocol = "http"
  }

  healthcheck {
    port     = 80
    protocol = "http"
    path     = "/health"
  }

  droplet_ids = concat(
    digitalocean_droplet.backend[*].id,
    digitalocean_droplet.frontend[*].id
  )

  algorithm = "round_robin"
}

# SSL Certificate (Let's Encrypt)
resource "digitalocean_certificate" "pbst_cert" {
  name = "${var.project_name}-cert-${var.environment}"
  type = "lets_encrypt"
  domains = [
    "pbst-banking.com",
    "www.pbst-banking.com",
    "api.pbst-banking.com"
  ]
}

# Spaces Bucket (S3-compatible object storage)
resource "digitalocean_spaces_bucket" "pbst_storage" {
  name   = "${var.project_name}-storage-${var.environment}"
  region = var.region
  acl    = "private"

  lifecycle_rule {
    id      = "delete-old-backups"
    enabled = true

    expiration {
      days = 90
    }

    noncurrent_version_expiration {
      days = 30
    }
  }

  versioning {
    enabled = true
  }
}

# Firewall Rules
resource "digitalocean_firewall" "pbst_firewall" {
  name = "${var.project_name}-firewall-${var.environment}"

  droplet_ids = concat(
    digitalocean_droplet.backend[*].id,
    digitalocean_droplet.frontend[*].id
  )

  # SSH
  inbound_rule {
    protocol         = "tcp"
    port_range       = "22"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # HTTP
  inbound_rule {
    protocol         = "tcp"
    port_range       = "80"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # HTTPS
  inbound_rule {
    protocol         = "tcp"
    port_range       = "443"
    source_addresses = ["0.0.0.0/0", "::/0"]
  }

  # Backend API
  inbound_rule {
    protocol         = "tcp"
    port_range       = "3000"
    source_addresses = [digitalocean_vpc.pbst_vpc.ip_range]
  }

  # Allow all outbound
  outbound_rule {
    protocol              = "tcp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }

  outbound_rule {
    protocol              = "udp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }

  outbound_rule {
    protocol              = "icmp"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }
}

# Monitoring Alert
resource "digitalocean_monitor_alert" "cpu_alert" {
  alerts {
    email = ["ops@pbst-banking.com"]
  }
  window      = "5m"
  type        = "v1/insights/droplet/cpu"
  compare     = "GreaterThan"
  value       = 80
  enabled     = true
  entities    = digitalocean_droplet.backend[*].id
  description = "Alert when CPU usage exceeds 80%"
}

resource "digitalocean_monitor_alert" "memory_alert" {
  alerts {
    email = ["ops@pbst-banking.com"]
  }
  window      = "5m"
  type        = "v1/insights/droplet/memory_utilization_percent"
  compare     = "GreaterThan"
  value       = 85
  enabled     = true
  entities    = digitalocean_droplet.backend[*].id
  description = "Alert when memory usage exceeds 85%"
}

# Domain Configuration
resource "digitalocean_domain" "pbst_domain" {
  name = "pbst-banking.com"
}

resource "digitalocean_record" "root" {
  domain = digitalocean_domain.pbst_domain.id
  type   = "A"
  name   = "@"
  value  = digitalocean_loadbalancer.pbst_lb.ip
}

resource "digitalocean_record" "www" {
  domain = digitalocean_domain.pbst_domain.id
  type   = "CNAME"
  name   = "www"
  value  = "@"
}

resource "digitalocean_record" "api" {
  domain = digitalocean_domain.pbst_domain.id
  type   = "A"
  name   = "api"
  value  = digitalocean_loadbalancer.pbst_lb.ip
}

# Container Registry
resource "digitalocean_container_registry" "pbst_registry" {
  name                   = "${var.project_name}registry"
  subscription_tier_slug = "professional"
  region                 = var.region
}

# Kubernetes Cluster (Alternative deployment option)
resource "digitalocean_kubernetes_cluster" "pbst_k8s" {
  name    = "${var.project_name}-k8s-${var.environment}"
  region  = var.region
  version = "1.28.2-do.0"

  node_pool {
    name       = "worker-pool"
    size       = "s-2vcpu-4gb"
    node_count = 3
    auto_scale = true
    min_nodes  = 2
    max_nodes  = 6

    tags = ["${var.project_name}", var.environment, "k8s-worker"]
  }

  vpc_uuid = digitalocean_vpc.pbst_vpc.id

  tags = ["${var.project_name}", var.environment, "kubernetes"]
}

# Outputs
output "load_balancer_ip" {
  description = "Load Balancer IP address"
  value       = digitalocean_loadbalancer.pbst_lb.ip
}

output "postgres_connection" {
  description = "PostgreSQL connection details"
  value = {
    host     = digitalocean_database_cluster.pbst_postgres.private_host
    port     = digitalocean_database_cluster.pbst_postgres.port
    database = digitalocean_database_db.pbst_db.name
    user     = digitalocean_database_user.pbst_db_user.name
  }
  sensitive = true
}

output "redis_connection" {
  description = "Redis connection details"
  value = {
    host = digitalocean_database_cluster.pbst_redis.private_host
    port = digitalocean_database_cluster.pbst_redis.port
  }
  sensitive = true
}

output "backend_droplets" {
  description = "Backend droplet IPs"
  value = {
    for idx, droplet in digitalocean_droplet.backend : idx => {
      id         = droplet.id
      name       = droplet.name
      ipv4       = droplet.ipv4_address
      private_ip = droplet.ipv4_address_private
    }
  }
}

output "frontend_droplets" {
  description = "Frontend droplet IPs"
  value = {
    for idx, droplet in digitalocean_droplet.frontend : idx => {
      id         = droplet.id
      name       = droplet.name
      ipv4       = droplet.ipv4_address
      private_ip = droplet.ipv4_address_private
    }
  }
}

output "spaces_bucket_endpoint" {
  description = "Spaces bucket endpoint"
  value       = digitalocean_spaces_bucket.pbst_storage.bucket_domain_name
}

output "container_registry_endpoint" {
  description = "Container registry endpoint"
  value       = digitalocean_container_registry.pbst_registry.endpoint
}

output "kubernetes_endpoint" {
  description = "Kubernetes cluster endpoint"
  value       = digitalocean_kubernetes_cluster.pbst_k8s.endpoint
  sensitive   = true
}

output "kubernetes_config" {
  description = "Kubernetes cluster config"
  value       = digitalocean_kubernetes_cluster.pbst_k8s.kube_config.0.raw_config
  sensitive   = true
}
