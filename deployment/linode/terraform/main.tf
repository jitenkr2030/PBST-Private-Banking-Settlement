# Linode Terraform Configuration for PBST Banking System
# Provider: Linode (Akamai Cloud Computing)
# Services: Linodes, NodeBalancers, PostgreSQL, Object Storage, LKE

terraform {
  required_providers {
    linode = {
      source  = "linode/linode"
      version = "~> 2.9"
    }
  }
  required_version = ">= 1.0"
}

provider "linode" {
  token = var.linode_token
}

# Variables
variable "linode_token" {
  description = "Linode API Token"
  type        = string
  sensitive   = true
}

variable "region" {
  description = "Linode region"
  type        = string
  default     = "us-east"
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

variable "linode_type" {
  description = "Linode instance type"
  type        = string
  default     = "g6-standard-2" # 2 CPU, 4GB RAM
}

variable "root_password" {
  description = "Root password for Linodes"
  type        = string
  sensitive   = true
}

# SSH Key
resource "linode_sshkey" "pbst_key" {
  label   = "${var.project_name}-ssh-key"
  ssh_key = chomp(file("~/.ssh/id_rsa.pub"))
}

# VLAN for private networking
locals {
  vlan_label = "${var.project_name}-vlan-${var.environment}"
}

# Backend Linodes
resource "linode_instance" "backend" {
  count           = 3
  label           = "${var.project_name}-backend-${count.index + 1}-${var.environment}"
  image           = "linode/ubuntu22.04"
  region          = var.region
  type            = "g6-standard-2"
  authorized_keys = [linode_sshkey.pbst_key.ssh_key]
  root_pass       = var.root_password

  # Private networking
  interface {
    purpose = "public"
  }

  interface {
    purpose = "vlan"
    label   = local.vlan_label
    ipam_address = "10.20.${count.index + 1}.1/24"
  }

  # User data for initialization
  metadata {
    user_data = base64encode(templatefile("${path.module}/user_data_backend.sh", {
      postgres_host     = linode_database_postgresql.pbst_postgres.host
      postgres_port     = 5432
      postgres_user     = "pbst_admin"
      postgres_password = linode_database_postgresql.pbst_postgres.root_password
      postgres_db       = "pbst_banking"
      redis_host        = linode_instance.redis.ip_address
      redis_port        = 6379
      instance_index    = count.index
    }))
  }

  tags = ["${var.project_name}", var.environment, "backend"]

  swap_size = 512
  private_ip = true
  backups_enabled = true
}

# Frontend Linodes
resource "linode_instance" "frontend" {
  count           = 2
  label           = "${var.project_name}-frontend-${count.index + 1}-${var.environment}"
  image           = "linode/ubuntu22.04"
  region          = var.region
  type            = "g6-standard-1" # 1 CPU, 2GB RAM
  authorized_keys = [linode_sshkey.pbst_key.ssh_key]
  root_pass       = var.root_password

  interface {
    purpose = "public"
  }

  interface {
    purpose = "vlan"
    label   = local.vlan_label
    ipam_address = "10.20.${count.index + 10}.1/24"
  }

  metadata {
    user_data = base64encode(file("${path.module}/user_data_frontend.sh"))
  }

  tags = ["${var.project_name}", var.environment, "frontend"]

  swap_size = 512
  private_ip = true
  backups_enabled = true
}

# PostgreSQL Managed Database
resource "linode_database_postgresql" "pbst_postgres" {
  label  = "${var.project_name}-postgres-${var.environment}"
  region = var.region
  engine_id = "postgresql/16.0"
  type   = "g6-dedicated-2" # 2 CPU, 4GB RAM

  cluster_size = 3 # High availability with 3 nodes

  allow_list = concat(
    [for instance in linode_instance.backend : instance.ip_address],
    ["0.0.0.0/0"] # Remove in production, only for testing
  )

  updates {
    day_of_week   = "sunday"
    duration      = 3
    frequency     = "weekly"
    hour_of_day   = 2
    week_of_month = null
  }

  ssl_connection = true
  encrypted = true
}

# Redis Linode (self-managed)
resource "linode_instance" "redis" {
  label           = "${var.project_name}-redis-${var.environment}"
  image           = "linode/ubuntu22.04"
  region          = var.region
  type            = "g6-dedicated-1"
  authorized_keys = [linode_sshkey.pbst_key.ssh_key]
  root_pass       = var.root_password

  interface {
    purpose = "public"
  }

  interface {
    purpose = "vlan"
    label   = local.vlan_label
    ipam_address = "10.20.100.1/24"
  }

  metadata {
    user_data = base64encode(<<-EOF
      #!/bin/bash
      apt-get update
      apt-get install -y redis-server
      
      # Configure Redis for production
      sed -i 's/bind 127.0.0.1/bind 0.0.0.0/g' /etc/redis/redis.conf
      sed -i 's/# requirepass foobared/requirepass ${random_password.redis_password.result}/g' /etc/redis/redis.conf
      sed -i 's/# maxmemory <bytes>/maxmemory 2gb/g' /etc/redis/redis.conf
      sed -i 's/# maxmemory-policy noeviction/maxmemory-policy allkeys-lru/g' /etc/redis/redis.conf
      
      systemctl enable redis-server
      systemctl restart redis-server
      
      # Configure firewall
      ufw allow 6379/tcp
      ufw allow 22/tcp
      ufw --force enable
    EOF
    )
  }

  tags = ["${var.project_name}", var.environment, "redis", "cache"]

  swap_size = 512
  private_ip = true
  backups_enabled = true
}

# Random password for Redis
resource "random_password" "redis_password" {
  length  = 32
  special = true
}

# NodeBalancer (Load Balancer)
resource "linode_nodebalancer" "pbst_lb" {
  label  = "${var.project_name}-lb-${var.environment}"
  region = var.region
  
  tags = ["${var.project_name}", var.environment, "loadbalancer"]
}

# NodeBalancer Config for HTTP
resource "linode_nodebalancer_config" "pbst_http" {
  nodebalancer_id = linode_nodebalancer.pbst_lb.id
  port            = 80
  protocol        = "http"
  check           = "http"
  check_path      = "/health"
  check_attempts  = 3
  check_timeout   = 10
  check_interval  = 30
  stickiness      = "http_cookie"
  algorithm       = "roundrobin"
}

# Backend nodes for HTTP config
resource "linode_nodebalancer_node" "backend_http" {
  count           = length(linode_instance.backend)
  nodebalancer_id = linode_nodebalancer.pbst_lb.id
  config_id       = linode_nodebalancer_config.pbst_http.id
  label           = "backend-${count.index + 1}"
  address         = "${linode_instance.backend[count.index].private_ip_address}:3000"
  weight          = 100
  mode            = "accept"
}

# Frontend nodes for HTTP config
resource "linode_nodebalancer_node" "frontend_http" {
  count           = length(linode_instance.frontend)
  nodebalancer_id = linode_nodebalancer.pbst_lb.id
  config_id       = linode_nodebalancer_config.pbst_http.id
  label           = "frontend-${count.index + 1}"
  address         = "${linode_instance.frontend[count.index].private_ip_address}:80"
  weight          = 100
  mode            = "accept"
}

# NodeBalancer Config for HTTPS
resource "linode_nodebalancer_config" "pbst_https" {
  nodebalancer_id = linode_nodebalancer.pbst_lb.id
  port            = 443
  protocol        = "https"
  check           = "http"
  check_path      = "/health"
  check_attempts  = 3
  check_timeout   = 10
  check_interval  = 30
  stickiness      = "http_cookie"
  algorithm       = "roundrobin"
  ssl_cert        = file("${path.module}/ssl/cert.pem")
  ssl_key         = file("${path.module}/ssl/key.pem")
}

# Object Storage Bucket
resource "linode_object_storage_bucket" "pbst_storage" {
  cluster = "${var.region}-1"
  label   = "${var.project_name}-storage-${var.environment}"
  acl     = "private"

  lifecycle_rule {
    id      = "delete-old-backups"
    enabled = true

    expiration {
      days = 90
    }
  }

  versioning = true
}

# Object Storage Access Key
resource "linode_object_storage_key" "pbst_storage_key" {
  label = "${var.project_name}-storage-key"

  bucket_access {
    bucket_name = linode_object_storage_bucket.pbst_storage.label
    cluster     = linode_object_storage_bucket.pbst_storage.cluster
    permissions = "read_write"
  }
}

# Firewall
resource "linode_firewall" "pbst_firewall" {
  label = "${var.project_name}-firewall-${var.environment}"

  inbound {
    label    = "allow-ssh"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "22"
    ipv4     = ["0.0.0.0/0"]
  }

  inbound {
    label    = "allow-http"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "80"
    ipv4     = ["0.0.0.0/0"]
  }

  inbound {
    label    = "allow-https"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "443"
    ipv4     = ["0.0.0.0/0"]
  }

  inbound {
    label    = "allow-backend-api"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "3000"
    ipv4     = ["10.20.0.0/16"]
  }

  inbound {
    label    = "allow-redis"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "6379"
    ipv4     = ["10.20.0.0/16"]
  }

  outbound {
    label    = "allow-all-outbound"
    action   = "ACCEPT"
    protocol = "TCP"
    ports    = "1-65535"
    ipv4     = ["0.0.0.0/0"]
  }

  outbound {
    label    = "allow-all-udp-outbound"
    action   = "ACCEPT"
    protocol = "UDP"
    ports    = "1-65535"
    ipv4     = ["0.0.0.0/0"]
  }

  linodes = concat(
    linode_instance.backend[*].id,
    linode_instance.frontend[*].id,
    [linode_instance.redis.id]
  )

  tags = ["${var.project_name}", var.environment, "firewall"]
}

# Domain (if using Linode DNS)
resource "linode_domain" "pbst_domain" {
  domain    = "pbst-banking.com"
  soa_email = "admin@pbst-banking.com"
  type      = "master"
  
  tags = ["${var.project_name}", var.environment]
}

resource "linode_domain_record" "root" {
  domain_id   = linode_domain.pbst_domain.id
  record_type = "A"
  name        = ""
  target      = linode_nodebalancer.pbst_lb.ipv4
  ttl_sec     = 300
}

resource "linode_domain_record" "www" {
  domain_id   = linode_domain.pbst_domain.id
  record_type = "CNAME"
  name        = "www"
  target      = "pbst-banking.com"
  ttl_sec     = 300
}

resource "linode_domain_record" "api" {
  domain_id   = linode_domain.pbst_domain.id
  record_type = "A"
  name        = "api"
  target      = linode_nodebalancer.pbst_lb.ipv4
  ttl_sec     = 300
}

# LKE (Linode Kubernetes Engine) - Alternative deployment
resource "linode_lke_cluster" "pbst_k8s" {
  label       = "${var.project_name}-k8s-${var.environment}"
  k8s_version = "1.28"
  region      = var.region

  pool {
    type  = "g6-standard-2"
    count = 3

    autoscaler {
      min = 2
      max = 6
    }
  }

  tags = ["${var.project_name}", var.environment, "kubernetes"]
}

# Outputs
output "load_balancer_ip" {
  description = "NodeBalancer IP address"
  value       = linode_nodebalancer.pbst_lb.ipv4
}

output "postgres_connection" {
  description = "PostgreSQL connection details"
  value = {
    host     = linode_database_postgresql.pbst_postgres.host
    port     = linode_database_postgresql.pbst_postgres.port
    database = "pbst_banking"
    ssl      = true
  }
  sensitive = true
}

output "redis_connection" {
  description = "Redis connection details"
  value = {
    host     = linode_instance.redis.ip_address
    port     = 6379
    password = random_password.redis_password.result
  }
  sensitive = true
}

output "backend_instances" {
  description = "Backend Linode instances"
  value = {
    for idx, instance in linode_instance.backend : idx => {
      id         = instance.id
      label      = instance.label
      ipv4       = instance.ip_address
      private_ip = instance.private_ip_address
    }
  }
}

output "frontend_instances" {
  description = "Frontend Linode instances"
  value = {
    for idx, instance in linode_instance.frontend : idx => {
      id         = instance.id
      label      = instance.label
      ipv4       = instance.ip_address
      private_ip = instance.private_ip_address
    }
  }
}

output "object_storage" {
  description = "Object storage details"
  value = {
    bucket_name = linode_object_storage_bucket.pbst_storage.label
    endpoint    = "https://${linode_object_storage_bucket.pbst_storage.cluster}.linodeobjects.com"
    access_key  = linode_object_storage_key.pbst_storage_key.access_key
  }
  sensitive = true
}

output "kubernetes_config" {
  description = "LKE cluster kubeconfig"
  value       = base64decode(linode_lke_cluster.pbst_k8s.kubeconfig)
  sensitive   = true
}
