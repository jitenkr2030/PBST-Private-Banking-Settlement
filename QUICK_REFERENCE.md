# PBST Banking System - Quick Reference Guide

## 📁 File Structure Overview

```
pbst-banking/
├── backend/                          # Node.js Backend (Phase 1-7)
│   ├── package.json
│   ├── .env.example
│   ├── Dockerfile
│   ├── interbank-bridge-chaincode.js
│   ├── interbank-bridge-service.js
│   ├── iso20022-handler.js
│   ├── cbdc-integration-service.js
│   ├── interbank-api.js
│   ├── swagger.js
│   └── migrations/
│       └── 008_interbank_cbdc.sql
│
├── frontend/                         # React Frontend
│   ├── package.json
│   ├── Dockerfile
│   ├── src/
│   │   ├── App.jsx
│   │   └── pages/
│   │       ├── Dashboard/Dashboard.jsx
│   │       ├── InterBank/InterbankSettlements.jsx
│   │       ├── CBDC/CBDCTransactions.jsx
│   │       ├── Loans/LoanManagement.jsx              # NEW
│   │       ├── Collateral/CollateralManagement.jsx   # NEW
│   │       ├── Compliance/KYCCompliance.jsx          # NEW
│   │       └── Analytics/Analytics.jsx               # NEW
│
├── mobile/                           # React Native Mobile App
│   ├── package.json
│   ├── src/
│   │   ├── App.js
│   │   ├── services/
│   │   │   └── api.js                                # Complete API client
│   │   ├── store/
│   │   │   ├── index.js
│   │   │   ├── authSlice.js
│   │   │   ├── dashboardSlice.js
│   │   │   ├── transactionsSlice.js
│   │   │   ├── loansSlice.js
│   │   │   └── notificationsSlice.js
│   │   └── screens/
│   │       ├── Auth/LoginScreen.js
│   │       └── Dashboard/DashboardScreen.js
│
├── deployment/                       # Cloud Deployment Configurations
│   ├── aws/
│   │   └── terraform/
│   │       └── main.tf               # AWS Infrastructure (821 lines)
│   ├── azure/
│   │   └── terraform/
│   │       └── main.tf               # Azure Infrastructure (590 lines)
│   └── gcp/
│       └── terraform/
│           └── main.tf               # GCP Infrastructure (664 lines)
│
├── k8s/                              # Kubernetes Manifests
│   ├── backend-deployment.yaml
│   └── config-secrets.yaml
│
├── .github/
│   └── workflows/
│       └── ci-cd.yml                 # GitHub Actions Pipeline (491 lines)
│
├── .gitlab-ci.yml                    # GitLab CI Pipeline (525 lines)
├── docker-compose.yml
├── deploy.sh
│
└── docs/                             # Documentation
    ├── MASTER_README.md              # Main project documentation
    ├── COMPLETE_ENHANCEMENT_SUMMARY.md
    ├── PBST_COMPLETE_IMPLEMENTATION_SUMMARY.md
    └── DEPLOYMENT_COMPLETE.md
```

---

## 🚀 Quick Commands Reference

### Development

```bash
# Backend Development
cd backend
npm install
npm run dev

# Frontend Development
cd frontend
npm install
npm start

# Mobile Development (iOS)
cd mobile
npm install
npx react-native run-ios

# Mobile Development (Android)
cd mobile
npm install
npx react-native run-android

# Full Stack with Docker
docker-compose up -d
```

### Deployment

```bash
# Docker Deploy Script
./deploy.sh deploy [environment]    # Deploy to environment
./deploy.sh start                   # Start all services
./deploy.sh stop                    # Stop all services
./deploy.sh restart                 # Restart all services
./deploy.sh logs [service]          # View logs
./deploy.sh status                  # Check service status
./deploy.sh cleanup                 # Remove all containers

# AWS Deployment (Terraform)
cd deployment/aws/terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan

# Azure Deployment (Terraform)
cd deployment/azure/terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan

# GCP Deployment (Terraform)
cd deployment/gcp/terraform
terraform init
terraform plan -out=tfplan
terraform apply tfplan

# Kubernetes Deployment
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/config-secrets.yaml
kubectl apply -f k8s/backend-deployment.yaml
```

### Testing

```bash
# Backend Tests
cd backend
npm test                    # Run all tests
npm run test:coverage       # Run with coverage
npm run test:integration    # Run integration tests

# Frontend Tests
cd frontend
npm test                    # Run all tests
npm run test:coverage       # Run with coverage

# E2E Tests (Cypress)
cd frontend
npm run cypress:open        # Open Cypress UI
npm run cypress:run         # Run headless
```

### Database

```bash
# Run Migrations
cd backend
npm run migrate

# Rollback Migration
npm run migrate:rollback

# Seed Database
npm run seed

# Connect to Database
psql -h localhost -U postgres -d pbst_banking
```

### CI/CD

```bash
# Trigger GitHub Actions
git push origin main        # Production deployment
git push origin staging     # Staging deployment
git push origin develop     # Development deployment

# Manually Trigger Workflow
gh workflow run ci-cd.yml

# View Workflow Status
gh run list
gh run view <run-id>
```

---

## 🔑 Environment Variables

### Backend (.env)

```env
# Server
NODE_ENV=development
PORT=5000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pbst_banking
DB_USER=postgres
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# Security
JWT_SECRET=your_jwt_secret_min_32_characters
JWT_EXPIRY=24h
REFRESH_TOKEN_EXPIRY=7d

# Blockchain
BLOCKCHAIN_NETWORK_ID=pbst-network
HYPERLEDGER_PEER_URL=grpc://localhost:7051
HYPERLEDGER_ORDERER_URL=grpc://localhost:7050

# Inter-Bank
INTERBANK_API_KEY=your_interbank_api_key
INTERBANK_WEBHOOK_SECRET=your_webhook_secret

# CBDC
CBDC_GATEWAY_URL=https://rbi-cbdc-gateway.gov.in
CBDC_API_KEY=your_cbdc_api_key
CBDC_MERCHANT_ID=your_merchant_id

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_email_password

# AWS (if deploying to AWS)
AWS_REGION=ap-south-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
S3_BUCKET=pbst-assets

# Monitoring
SENTRY_DSN=your_sentry_dsn
LOG_LEVEL=info
```

### Frontend (.env)

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_ENV=development
REACT_APP_VERSION=1.0.0
REACT_APP_SENTRY_DSN=your_sentry_dsn
```

### Mobile (.env)

```env
API_BASE_URL=http://10.0.2.2:5000/api
SENTRY_DSN=your_sentry_dsn
CODEPUSH_KEY=your_codepush_key
```

---

## 📦 Package Management

### Backend Dependencies

```bash
# Install production dependencies
npm ci --production

# Update dependencies
npm update

# Check for vulnerabilities
npm audit
npm audit fix

# Install specific version
npm install express@4.18.0
```

### Frontend Dependencies

```bash
# Install dependencies
npm ci

# Update React
npm update react react-dom

# Add new package
npm install @headlessui/react
```

### Mobile Dependencies

```bash
# Install dependencies
npm ci

# Install iOS pods (iOS only)
cd ios && pod install && cd ..

# Link native modules
npx react-native link
```

---

## 🐛 Debugging

### Backend Debugging

```bash
# Start with debugger
node --inspect backend/server.js

# Start with nodemon
npm run dev

# View logs
docker-compose logs -f backend

# Database queries
npm run db:query "SELECT * FROM transactions LIMIT 10"
```

### Frontend Debugging

```bash
# Enable React DevTools
# Install: chrome://extensions > React Developer Tools

# Enable Redux DevTools
# Already configured in store

# Bundle analysis
npm run build:analyze
```

### Mobile Debugging

```bash
# iOS Debugging
npx react-native log-ios

# Android Debugging
npx react-native log-android

# React Native Debugger
open "rndebugger://set-debugger-loc?host=localhost&port=8081"

# Flipper
# Download from: https://fbflipper.com/
```

---

## 📊 Monitoring & Logs

### View Logs

```bash
# Docker Compose
docker-compose logs -f [service]

# Kubernetes
kubectl logs -f deployment/pbst-backend -n pbst

# AWS CloudWatch
aws logs tail /ecs/pbst-backend --follow

# Azure
az monitor log-analytics query --workspace <id> --analytics-query "traces | take 100"

# GCP
gcloud logging read "resource.type=k8s_container" --limit 100
```

### Health Checks

```bash
# Backend Health
curl http://localhost:5000/api/health

# Database Health
pg_isready -h localhost -p 5432 -U postgres

# Redis Health
redis-cli ping

# Kubernetes Health
kubectl get pods -n pbst
```

---

## 🔐 Security Commands

### SSL/TLS Certificates

```bash
# Generate self-signed certificate (development)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout key.pem -out cert.pem

# Let's Encrypt (production)
certbot certonly --standalone -d pbst.example.com
```

### Secrets Management

```bash
# AWS Secrets Manager
aws secretsmanager create-secret --name pbst/db-password --secret-string "password"
aws secretsmanager get-secret-value --secret-id pbst/db-password

# Azure Key Vault
az keyvault secret set --vault-name pbst-kv --name db-password --value "password"
az keyvault secret show --vault-name pbst-kv --name db-password

# GCP Secret Manager
gcloud secrets create db-password --data-file=password.txt
gcloud secrets versions access latest --secret=db-password
```

### Container Scanning

```bash
# Scan Docker image with Trivy
trivy image pbst/backend:latest

# Scan for vulnerabilities
docker scan pbst/backend:latest
```

---

## 📈 Performance Monitoring

### Database Performance

```bash
# PostgreSQL stats
SELECT * FROM pg_stat_activity;
SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;

# Slow query log
EXPLAIN ANALYZE SELECT * FROM transactions WHERE user_id = 123;

# Database size
SELECT pg_size_pretty(pg_database_size('pbst_banking'));
```

### Redis Performance

```bash
# Redis stats
redis-cli info stats

# Monitor commands
redis-cli monitor

# Check memory usage
redis-cli info memory
```

### Application Metrics

```bash
# CPU and Memory
docker stats

# Kubernetes metrics
kubectl top pods -n pbst
kubectl top nodes

# Network traffic
iftop
nethogs
```

---

## 🆘 Troubleshooting

### Common Issues

**Backend won't start:**
```bash
# Check logs
npm run dev
# Verify database connection
npm run db:test
# Clear node_modules
rm -rf node_modules package-lock.json && npm install
```

**Database connection error:**
```bash
# Check if PostgreSQL is running
systemctl status postgresql
# Check connection
psql -h localhost -U postgres -c "SELECT 1"
# Restart database
systemctl restart postgresql
```

**Frontend build fails:**
```bash
# Clear build cache
rm -rf node_modules build
npm ci
npm run build
```

**Docker container issues:**
```bash
# Restart containers
docker-compose restart
# Rebuild containers
docker-compose up --build -d
# Remove and recreate
docker-compose down && docker-compose up -d
```

**Kubernetes pod not starting:**
```bash
# Check pod status
kubectl describe pod <pod-name> -n pbst
# Check logs
kubectl logs <pod-name> -n pbst
# Restart deployment
kubectl rollout restart deployment/pbst-backend -n pbst
```

---

## 📞 Support Contacts

### Internal Teams

- **Backend Team:** backend-team@pbst.example.com
- **Frontend Team:** frontend-team@pbst.example.com
- **DevOps Team:** devops-team@pbst.example.com
- **Security Team:** security-team@pbst.example.com

### External Support

- **AWS Support:** aws-support@amazon.com
- **Azure Support:** azure-support@microsoft.com
- **GCP Support:** gcp-support@google.com

### Emergency Contacts

- **On-Call Engineer:** +91-XXXX-XXXXXX
- **Security Incidents:** security@pbst.example.com
- **Production Issues:** production-alerts@pbst.example.com

---

## 📚 Additional Resources

### Documentation

- [Main README](MASTER_README.md)
- [Enhancement Summary](COMPLETE_ENHANCEMENT_SUMMARY.md)
- [Implementation Summary](PBST_COMPLETE_IMPLEMENTATION_SUMMARY.md)
- [Deployment Guide](DEPLOYMENT_COMPLETE.md)
- [API Documentation](http://localhost:5000/api-docs)

### Learning Resources

- [React Documentation](https://react.dev)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [Hyperledger Fabric Docs](https://hyperledger-fabric.readthedocs.io)
- [Kubernetes Documentation](https://kubernetes.io/docs)
- [Terraform Documentation](https://www.terraform.io/docs)

### Community

- [GitHub Discussions](https://github.com/your-org/pbst-banking/discussions)
- [Slack Channel](https://pbst.slack.com)
- [Stack Overflow Tag](https://stackoverflow.com/questions/tagged/pbst)

---

**Last Updated:** 2025-11-22  
**Version:** 1.0.0  
**Maintained by:** MiniMax Agent
