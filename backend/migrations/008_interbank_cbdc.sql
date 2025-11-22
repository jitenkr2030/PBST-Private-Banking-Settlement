-- Migration 008: Inter-Bank Settlement & CBDC Integration
-- Author: MiniMax Agent
-- Created: 2025-11-21

-- ==================== INTER-BANK BRIDGE TABLES ====================

-- Note: Core inter-bank data is stored on Hyperledger Fabric blockchain
-- These tables are for local caching and reference

CREATE TABLE IF NOT EXISTS interbank_bridge_banks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bank_id VARCHAR(50) NOT NULL UNIQUE,
    bank_name VARCHAR(200) NOT NULL,
    swift_code VARCHAR(20) NOT NULL,
    ifsc_prefix VARCHAR(10) NOT NULL,
    endpoint VARCHAR(500),
    public_key TEXT,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    total_settlements INT DEFAULT 0,
    total_volume DECIMAL(20,2) DEFAULT 0.00,
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_settlement TIMESTAMP NULL,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_bank_id (bank_id),
    INDEX idx_swift (swift_code),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS interbank_settlements_cache (
    id INT AUTO_INCREMENT PRIMARY KEY,
    settlement_id VARCHAR(100) NOT NULL UNIQUE,
    source_bank_id VARCHAR(50) NOT NULL,
    dest_bank_id VARCHAR(50) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    source_ref VARCHAR(100),
    dest_ref VARCHAR(100),
    hash_lock VARCHAR(255),
    time_lock TIMESTAMP NULL,
    status VARCHAR(20) NOT NULL,
    initiated_at TIMESTAMP NULL,
    accepted_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    cancelled_at TIMESTAMP NULL,
    cancel_reason TEXT,
    blockchain_tx_id VARCHAR(255),
    iso20022_message_id VARCHAR(100),
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_settlement (settlement_id),
    INDEX idx_source_bank (source_bank_id),
    INDEX idx_dest_bank (dest_bank_id),
    INDEX idx_status (status),
    INDEX idx_initiated (initiated_at),
    INDEX idx_completed (completed_at),
    FOREIGN KEY (source_bank_id) REFERENCES interbank_bridge_banks(bank_id),
    FOREIGN KEY (dest_bank_id) REFERENCES interbank_bridge_banks(bank_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS interbank_escrows (
    id INT AUTO_INCREMENT PRIMARY KEY,
    escrow_id VARCHAR(100) NOT NULL UNIQUE,
    settlement_id VARCHAR(100) NOT NULL,
    bank_id VARCHAR(50) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    released_at TIMESTAMP NULL,
    refunded_at TIMESTAMP NULL,
    blockchain_tx_id VARCHAR(255),
    INDEX idx_escrow (escrow_id),
    INDEX idx_settlement (settlement_id),
    INDEX idx_status (status),
    FOREIGN KEY (settlement_id) REFERENCES interbank_settlements_cache(settlement_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS iso20022_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    message_id VARCHAR(100) NOT NULL UNIQUE,
    message_type VARCHAR(50) NOT NULL,
    direction VARCHAR(10) NOT NULL, -- INBOUND, OUTBOUND
    related_settlement_id VARCHAR(100),
    xml_content LONGTEXT NOT NULL,
    parsed_data JSON,
    status VARCHAR(20) NOT NULL,
    validation_errors JSON,
    sent_to VARCHAR(100),
    received_from VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP NULL,
    INDEX idx_message (message_id),
    INDEX idx_type (message_type),
    INDEX idx_direction (direction),
    INDEX idx_settlement (related_settlement_id),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== CBDC INTEGRATION TABLES ====================

CREATE TABLE IF NOT EXISTS cbdc_transactions (
    id VARCHAR(50) PRIMARY KEY,
    transaction_type VARCHAR(20) NOT NULL, -- ACCEPT, DISBURSE, WHOLESALE_SETTLEMENT
    cbdc_type VARCHAR(20) NOT NULL, -- RETAIL, WHOLESALE
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    customer_id VARCHAR(50),
    customer_cbdc_account VARCHAR(100),
    bank_cbdc_account VARCHAR(100),
    pbst_reference VARCHAR(50),
    cbdc_reference VARCHAR(50),
    status VARCHAR(20) NOT NULL, -- PENDING, COMPLETED, FAILED
    conversion_rate DECIMAL(10,6) DEFAULT 1.000000,
    fee DECIMAL(10,2) DEFAULT 0.00,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customer (customer_id),
    INDEX idx_status (status),
    INDEX idx_type (transaction_type),
    INDEX idx_cbdc_type (cbdc_type),
    INDEX idx_created (created_at),
    INDEX idx_cbdc_ref (cbdc_reference)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cbdc_wallets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id VARCHAR(50) NOT NULL UNIQUE,
    cbdc_wallet_address VARCHAR(100) NOT NULL UNIQUE,
    cbdc_type VARCHAR(20) NOT NULL, -- RETAIL, WHOLESALE
    balance DECIMAL(15,2) DEFAULT 0.00,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    kyc_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_customer (customer_id),
    INDEX idx_wallet (cbdc_wallet_address),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cbdc_conversion_rates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    from_currency VARCHAR(10) NOT NULL,
    to_currency VARCHAR(10) NOT NULL,
    rate DECIMAL(10,6) NOT NULL,
    effective_from TIMESTAMP NOT NULL,
    effective_to TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_currencies (from_currency, to_currency),
    INDEX idx_effective (effective_from, effective_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cbdc_gateway_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    request_id VARCHAR(100) NOT NULL,
    endpoint VARCHAR(200) NOT NULL,
    method VARCHAR(10) NOT NULL,
    request_payload JSON,
    response_payload JSON,
    status_code INT,
    response_time_ms INT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_request (request_id),
    INDEX idx_endpoint (endpoint),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==================== ANALYTICS & REPORTING VIEWS ====================

CREATE OR REPLACE VIEW v_interbank_settlement_summary AS
SELECT 
    DATE(completed_at) as settlement_date,
    source_bank_id,
    dest_bank_id,
    currency,
    COUNT(*) as total_settlements,
    SUM(amount) as total_volume,
    AVG(amount) as avg_settlement_amount,
    MIN(amount) as min_amount,
    MAX(amount) as max_amount,
    AVG(TIMESTAMPDIFF(SECOND, initiated_at, completed_at)) as avg_completion_time_sec
FROM interbank_settlements_cache
WHERE status = 'COMPLETED'
GROUP BY DATE(completed_at), source_bank_id, dest_bank_id, currency;

CREATE OR REPLACE VIEW v_interbank_bank_positions AS
SELECT 
    bank_id,
    bank_name,
    (
        SELECT COALESCE(SUM(amount), 0)
        FROM interbank_settlements_cache
        WHERE dest_bank_id = bank_id
        AND status = 'COMPLETED'
        AND DATE(completed_at) = CURDATE()
    ) as incoming_today,
    (
        SELECT COALESCE(SUM(amount), 0)
        FROM interbank_settlements_cache
        WHERE source_bank_id = bank_id
        AND status = 'COMPLETED'
        AND DATE(completed_at) = CURDATE()
    ) as outgoing_today,
    (
        SELECT COALESCE(SUM(amount), 0)
        FROM interbank_settlements_cache
        WHERE dest_bank_id = bank_id
        AND status = 'COMPLETED'
        AND DATE(completed_at) = CURDATE()
    ) - (
        SELECT COALESCE(SUM(amount), 0)
        FROM interbank_settlements_cache
        WHERE source_bank_id = bank_id
        AND status = 'COMPLETED'
        AND DATE(completed_at) = CURDATE()
    ) as net_position
FROM interbank_bridge_banks
WHERE status = 'ACTIVE';

CREATE OR REPLACE VIEW v_cbdc_transaction_summary AS
SELECT 
    DATE(created_at) as transaction_date,
    cbdc_type,
    transaction_type,
    COUNT(*) as total_transactions,
    SUM(amount) as total_volume,
    SUM(fee) as total_fees,
    AVG(amount) as avg_transaction_amount,
    COUNT(DISTINCT customer_id) as unique_customers
FROM cbdc_transactions
WHERE status = 'COMPLETED'
GROUP BY DATE(created_at), cbdc_type, transaction_type;

CREATE OR REPLACE VIEW v_cbdc_wallet_summary AS
SELECT 
    cbdc_type,
    status,
    COUNT(*) as total_wallets,
    SUM(balance) as total_balance,
    AVG(balance) as avg_balance,
    SUM(CASE WHEN kyc_verified = true THEN 1 ELSE 0 END) as kyc_verified_count
FROM cbdc_wallets
GROUP BY cbdc_type, status;

-- ==================== STORED PROCEDURES ====================

DELIMITER //

-- Calculate inter-bank net position for a specific date
CREATE PROCEDURE sp_calculate_interbank_net_position(
    IN p_bank_id VARCHAR(50),
    IN p_date DATE,
    OUT p_incoming DECIMAL(15,2),
    OUT p_outgoing DECIMAL(15,2),
    OUT p_net_position DECIMAL(15,2)
)
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO p_incoming
    FROM interbank_settlements_cache
    WHERE dest_bank_id = p_bank_id
    AND DATE(completed_at) = p_date
    AND status = 'COMPLETED';
    
    SELECT COALESCE(SUM(amount), 0) INTO p_outgoing
    FROM interbank_settlements_cache
    WHERE source_bank_id = p_bank_id
    AND DATE(completed_at) = p_date
    AND status = 'COMPLETED';
    
    SET p_net_position = p_incoming - p_outgoing;
END//

-- Get CBDC conversion summary
CREATE PROCEDURE sp_cbdc_conversion_summary(
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    SELECT 
        transaction_type,
        cbdc_type,
        COUNT(*) as total_transactions,
        SUM(amount) as total_cbdc_amount,
        SUM(amount * conversion_rate) as total_pbst_equivalent,
        SUM(fee) as total_fees,
        AVG(conversion_rate) as avg_conversion_rate
    FROM cbdc_transactions
    WHERE DATE(created_at) BETWEEN p_start_date AND p_end_date
    AND status = 'COMPLETED'
    GROUP BY transaction_type, cbdc_type;
END//

DELIMITER ;

-- ==================== SAMPLE DATA ====================

-- Insert default conversion rate (PBST ↔ CBDC = 1:1)
INSERT INTO cbdc_conversion_rates (from_currency, to_currency, rate, effective_from)
VALUES 
    ('PBST', 'CBDC', 1.000000, '2025-01-01 00:00:00'),
    ('CBDC', 'PBST', 1.000000, '2025-01-01 00:00:00');

-- ==================== INDEXES FOR PERFORMANCE ====================

-- Additional composite indexes for common queries
CREATE INDEX idx_settlement_banks_status ON interbank_settlements_cache(source_bank_id, dest_bank_id, status);
CREATE INDEX idx_settlement_date_status ON interbank_settlements_cache(completed_at, status);
CREATE INDEX idx_cbdc_customer_type ON cbdc_transactions(customer_id, transaction_type, status);
CREATE INDEX idx_cbdc_date_type ON cbdc_transactions(created_at, cbdc_type, status);

-- ==================== TRIGGERS ====================

DELIMITER //

-- Update bank statistics on settlement completion
CREATE TRIGGER trg_update_bank_stats_after_settlement
AFTER UPDATE ON interbank_settlements_cache
FOR EACH ROW
BEGIN
    IF NEW.status = 'COMPLETED' AND OLD.status != 'COMPLETED' THEN
        -- Update source bank
        UPDATE interbank_bridge_banks
        SET total_settlements = total_settlements + 1,
            total_volume = total_volume + NEW.amount,
            last_settlement = NEW.completed_at
        WHERE bank_id = NEW.source_bank_id;
        
        -- Update destination bank
        UPDATE interbank_bridge_banks
        SET total_settlements = total_settlements + 1,
            total_volume = total_volume + NEW.amount,
            last_settlement = NEW.completed_at
        WHERE bank_id = NEW.dest_bank_id;
    END IF;
END//

DELIMITER ;

-- ==================== COMMENTS ====================

ALTER TABLE interbank_bridge_banks COMMENT = 'Registered banks on inter-bank settlement bridge';
ALTER TABLE interbank_settlements_cache COMMENT = 'Cache of inter-bank settlements from blockchain';
ALTER TABLE interbank_escrows COMMENT = 'Escrow accounts for atomic swaps';
ALTER TABLE iso20022_messages COMMENT = 'ISO 20022 financial messages';
ALTER TABLE cbdc_transactions COMMENT = 'CBDC acceptance, disbursement and conversion transactions';
ALTER TABLE cbdc_wallets COMMENT = 'Customer CBDC wallets';
ALTER TABLE cbdc_conversion_rates COMMENT = 'PBST ↔ CBDC conversion rates';
ALTER TABLE cbdc_gateway_logs COMMENT = 'CBDC gateway API call logs';
