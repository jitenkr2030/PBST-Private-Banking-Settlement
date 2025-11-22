# PBST Fabric Network - Monitoring Guide

## Overview

This monitoring stack provides comprehensive observability for the PBST Hyperledger Fabric network using Prometheus and Grafana.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Monitoring Stack                       │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  Grafana (Port 3000)                                     │
│  └── Dashboards & Visualization                          │
│                                                           │
│  Prometheus (Port 9090)                                  │
│  ├── Metrics Collection (15s interval)                   │
│  ├── Alert Manager                                       │
│  └── Time Series Database (30 days retention)            │
│                                                           │
│  Node Exporter (Port 9100)                               │
│  └── System Metrics (CPU, Memory, Disk, Network)         │
│                                                           │
│  cAdvisor (Port 8080)                                    │
│  └── Container Metrics (Docker)                          │
│                                                           │
└─────────────────────────────────────────────────────────┘
         │
         │ Scrapes metrics every 15s
         ▼
┌─────────────────────────────────────────────────────────┐
│              PBST Fabric Network                         │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  Orderers (3)                                            │
│  └── Metrics endpoint: :9443/metrics                     │
│                                                           │
│  Peers (8)                                               │
│  └── Metrics endpoint: :9446-9453/metrics                │
│                                                           │
│  CouchDB (8)                                             │
│  └── Metrics endpoint: :5984/_node/_local/_stats         │
│                                                           │
└─────────────────────────────────────────────────────────┘
```

## Quick Start

### 1. Start Monitoring Stack

```bash
cd monitoring
docker-compose -f docker-compose-monitoring.yaml up -d
```

### 2. Access Dashboards

**Grafana**: http://localhost:3000
- Username: `admin`
- Password: `pbstadmin`

**Prometheus**: http://localhost:9090

**cAdvisor**: http://localhost:8080

**Node Exporter**: http://localhost:9100/metrics

### 3. View Pre-configured Dashboards

1. Open Grafana at http://localhost:3000
2. Navigate to Dashboards → Browse
3. Open "PBST Hyperledger Fabric Dashboard"

## Collected Metrics

### Fabric Network Metrics

#### Orderer Metrics
- `blockcutter_block_fill_duration` - Time to fill a block
- `broadcast_enqueue_duration` - Broadcast message processing time
- `broadcast_processed_count` - Number of processed broadcast messages
- `consensus_etcdraft_*` - Raft consensus metrics
- `consensus_normal_batches` - Number of batches in normal mode
- `deliver_*` - Block delivery metrics

#### Peer Metrics
- `ledger_blockchain_height` - Current blockchain height
- `ledger_blockstorage_commit_time` - Block commit duration
- `ledger_transaction_count` - Total transactions committed
- `endorser_proposal_duration` - Endorsement duration
- `endorser_proposals_received` - Number of proposals received
- `endorser_successful_proposals` - Number of successful endorsements
- `gossip_comm_*` - Gossip protocol metrics
- `chaincode_execute_timeouts` - Chaincode execution timeouts

#### CouchDB Metrics
- `couchdb_database_sizes_active_size_bytes` - Active database size
- `couchdb_httpd_requests` - HTTP request count
- `couchdb_httpd_status_codes` - HTTP response codes
- `couchdb_database_reads` - Database read operations
- `couchdb_database_writes` - Database write operations

### System Metrics

#### Node Exporter
- `node_cpu_seconds_total` - CPU usage
- `node_memory_MemAvailable_bytes` - Available memory
- `node_filesystem_avail_bytes` - Available disk space
- `node_network_receive_bytes_total` - Network RX
- `node_network_transmit_bytes_total` - Network TX

#### cAdvisor
- Container CPU usage
- Container memory usage
- Container network I/O
- Container filesystem I/O

## Dashboard Panels

### PBST Hyperledger Fabric Dashboard

1. **Overview Stats** (Top Row)
   - Active Peers
   - Active Orderers
   - Blockchain Height
   - Transaction Rate

2. **Transaction Throughput**
   - Real-time transaction rate by peer
   - 5-minute moving average

3. **Blockchain Height**
   - Height across all peers
   - Detect ledger divergence

4. **Transaction Latency**
   - p95 and p99 percentiles
   - Identify performance bottlenecks

5. **Ledger Storage**
   - Storage growth over time
   - Capacity planning

## Alerting Rules

### Critical Alerts

**OrdererDown**
- Condition: Orderer unavailable for > 1 minute
- Action: Immediate investigation required

**PeerDown**
- Condition: Peer unavailable for > 1 minute
- Action: Check peer logs and restart if needed

**CouchDBDown**
- Condition: CouchDB unavailable for > 1 minute
- Action: Check database health and restart

**LowDiskSpace**
- Condition: Disk space < 15%
- Action: Clean up or expand storage

### Warning Alerts

**OrdererHighLatency**
- Condition: Block creation time > 2 seconds for 5 minutes
- Action: Check network and orderer performance

**PeerLedgerHeightDivergence**
- Condition: Ledger height difference > 5 blocks
- Action: Check gossip protocol and network

**HighGossipLatency**
- Condition: Gossip latency > 1 second for 5 minutes
- Action: Check network connectivity

**TransactionThroughputDrop**
- Condition: Current throughput < 50% of average
- Action: Investigate chaincode or endorsement issues

**HighCPUUsage**
- Condition: CPU usage > 80% for 5 minutes
- Action: Scale resources or optimize workload

**HighMemoryUsage**
- Condition: Memory usage > 85%
- Action: Scale resources or investigate memory leaks

## Prometheus Queries

### Useful PromQL Queries

**Transaction throughput across all peers:**
```promql
sum(rate(endorser_successful_proposals[5m]))
```

**Average transaction latency (p95):**
```promql
histogram_quantile(0.95, rate(endorser_proposal_duration_bucket[5m]))
```

**Blockchain height by organization:**
```promql
ledger_blockchain_height{job="treasury-peers"}
```

**Endorsement failure rate:**
```promql
rate(endorser_proposals_received[5m]) - rate(endorser_successful_proposals[5m])
```

**Block commit time:**
```promql
rate(ledger_blockstorage_commit_time_sum[5m]) / rate(ledger_blockstorage_commit_time_count[5m])
```

**CouchDB request rate:**
```promql
sum(rate(couchdb_httpd_requests[5m])) by (instance)
```

## Maintenance

### Update Retention Period

Edit `prometheus.yaml`:
```yaml
command:
  - '--storage.tsdb.retention.time=30d'  # Change retention period
```

### Add New Metrics

1. Edit `prometheus.yaml`
2. Add new scrape target
3. Restart Prometheus:
   ```bash
   docker-compose -f docker-compose-monitoring.yaml restart prometheus
   ```

### Backup Metrics Data

```bash
# Stop Prometheus
docker-compose -f docker-compose-monitoring.yaml stop prometheus

# Backup data
docker run --rm -v prometheus_data:/data -v $(pwd):/backup ubuntu \
  tar czf /backup/prometheus_backup.tar.gz /data

# Start Prometheus
docker-compose -f docker-compose-monitoring.yaml start prometheus
```

### Clean Up Old Data

```bash
# Connect to Prometheus container
docker exec -it prometheus sh

# Clean up old data (keep last 7 days)
promtool tsdb create-blocks-from rules \
  --start $(date -d '7 days ago' +%s) \
  --end $(date +%s) \
  /prometheus
```

## Troubleshooting

### Metrics Not Appearing

**Check Prometheus targets:**
1. Open http://localhost:9090/targets
2. Verify all targets are "UP"
3. Check firewall rules for metrics ports

**Check Fabric metrics enabled:**
```bash
# Verify metrics endpoint
docker exec peer0.treasury.pbst.com curl http://localhost:9446/metrics
```

### High Memory Usage

**Reduce retention:**
```yaml
command:
  - '--storage.tsdb.retention.time=15d'  # Reduce from 30d
```

**Limit scrape frequency:**
```yaml
global:
  scrape_interval: 30s  # Increase from 15s
```

### Grafana Dashboard Not Loading

**Reload provisioning:**
```bash
docker-compose -f docker-compose-monitoring.yaml restart grafana
```

**Check logs:**
```bash
docker logs grafana
```

## Performance Tuning

### Optimize Query Performance

**Use recording rules** for frequently used queries:

Edit `prometheus.yaml`:
```yaml
rule_files:
  - "recording_rules.yml"
```

Create `recording_rules.yml`:
```yaml
groups:
  - name: fabric_aggregations
    interval: 30s
    rules:
      - record: job:endorser_successful_proposals:rate5m
        expr: sum(rate(endorser_successful_proposals[5m]))
```

### Reduce Cardinality

Limit labels in metrics to reduce storage:
```yaml
metric_relabel_configs:
  - source_labels: [__name__]
    regex: 'go_.*'
    action: drop  # Drop Go runtime metrics
```

## Security

### Change Default Passwords

**Grafana:**
```bash
docker exec -it grafana grafana-cli admin reset-admin-password <newpassword>
```

**Environment variables:**
```yaml
environment:
  - GF_SECURITY_ADMIN_PASSWORD=<secure_password>
```

### Enable HTTPS

Add TLS configuration to `docker-compose-monitoring.yaml`:
```yaml
grafana:
  environment:
    - GF_SERVER_PROTOCOL=https
    - GF_SERVER_CERT_FILE=/etc/grafana/certs/cert.pem
    - GF_SERVER_CERT_KEY=/etc/grafana/certs/key.pem
  volumes:
    - ./certs:/etc/grafana/certs:ro
```

## Integration with External Systems

### Export to External Prometheus

Configure remote write in `prometheus.yaml`:
```yaml
remote_write:
  - url: "https://prometheus.example.com/api/v1/write"
    basic_auth:
      username: user
      password: pass
```

### Send Alerts to Slack

Configure Alertmanager:
```yaml
receivers:
  - name: 'slack'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
        channel: '#fabric-alerts'
```

## Monitoring Checklist

- [ ] Monitoring stack running (4 containers)
- [ ] All Prometheus targets UP
- [ ] Grafana accessible
- [ ] Dashboards displaying data
- [ ] Alert rules configured
- [ ] Alert notifications working
- [ ] Retention period configured
- [ ] Backup strategy in place
- [ ] Security hardened (passwords changed)
- [ ] Performance optimized

## Additional Resources

- Prometheus documentation: https://prometheus.io/docs/
- Grafana documentation: https://grafana.com/docs/
- Fabric metrics reference: https://hyperledger-fabric.readthedocs.io/en/latest/metrics_reference.html
- Alert manager: https://prometheus.io/docs/alerting/latest/alertmanager/
