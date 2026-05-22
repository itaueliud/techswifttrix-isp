-- mtaaWIFI Database Schema
-- PostgreSQL 16

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Enums
CREATE TYPE provider_status AS ENUM ('pending', 'active', 'suspended', 'rejected');
CREATE TYPE kyc_status AS ENUM ('pending', 'submitted', 'approved', 'rejected');
CREATE TYPE router_status AS ENUM ('online', 'offline', 'maintenance');
CREATE TYPE router_type AS ENUM ('mikrotik', 'ubiquiti', 'openwrt', 'generic');
CREATE TYPE session_status AS ENUM ('active', 'expired', 'terminated', 'paused');
CREATE TYPE payment_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'refunded');
CREATE TYPE payment_method AS ENUM ('mpesa', 'airtel_money', 'voucher', 'card', 'wallet');
CREATE TYPE plan_type AS ENUM ('time_based', 'data_based', 'unlimited', 'speed_based');
CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE withdrawal_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'provider', 'provider_staff', 'customer');

-- Super admins
CREATE TABLE super_admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'super_admin',
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Providers (ISP owners)
CREATE TABLE providers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    business_name VARCHAR(255) NOT NULL,
    contact_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    country VARCHAR(100) DEFAULT 'Kenya',
    county VARCHAR(100),
    address TEXT,
    logo_url VARCHAR(500),
    website VARCHAR(255),
    mpesa_shortcode VARCHAR(20),
    mpesa_paybill VARCHAR(20),
    wallet_balance DECIMAL(15,2) DEFAULT 0.00,
    commission_rate DECIMAL(5,2) DEFAULT 15.00,
    status provider_status DEFAULT 'pending',
    kyc_status kyc_status DEFAULT 'pending',
    kyc_documents JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    settings JSONB DEFAULT '{}',
    portal_theme JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Provider staff
CREATE TABLE provider_staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) DEFAULT 'staff',
    permissions JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Routers
CREATE TABLE routers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type router_type DEFAULT 'mikrotik',
    ip_address VARCHAR(50),
    mac_address VARCHAR(20),
    api_port INTEGER DEFAULT 8728,
    api_username VARCHAR(100),
    api_password_encrypted VARCHAR(500),
    ssh_port INTEGER DEFAULT 22,
    snmp_community VARCHAR(100),
    hotspot_name VARCHAR(255),
    ssid VARCHAR(255),
    location_name VARCHAR(255),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    status router_status DEFAULT 'offline',
    last_seen_at TIMESTAMP,
    uptime_seconds BIGINT DEFAULT 0,
    cpu_load DECIMAL(5,2),
    memory_used DECIMAL(5,2),
    total_users INTEGER DEFAULT 0,
    active_users INTEGER DEFAULT 0,
    tx_bytes BIGINT DEFAULT 0,
    rx_bytes BIGINT DEFAULT 0,
    captive_portal_url VARCHAR(500),
    radius_secret VARCHAR(255),
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Plans
CREATE TABLE plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type plan_type DEFAULT 'time_based',
    price DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'KES',
    duration_minutes INTEGER,
    data_limit_mb INTEGER,
    download_speed_kbps INTEGER,
    upload_speed_kbps INTEGER,
    burst_download_kbps INTEGER,
    burst_upload_kbps INTEGER,
    device_limit INTEGER DEFAULT 1,
    is_shared BOOLEAN DEFAULT false,
    fair_use_policy_mb INTEGER,
    validity_hours INTEGER,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    radius_profile VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Customers (hotspot users)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) UNIQUE,
    email VARCHAR(255),
    name VARCHAR(255),
    mac_address VARCHAR(20),
    provider_id UUID REFERENCES providers(id),
    total_spent DECIMAL(15,2) DEFAULT 0.00,
    referral_code VARCHAR(20) UNIQUE,
    referred_by UUID REFERENCES customers(id),
    is_banned BOOLEAN DEFAULT false,
    ban_reason TEXT,
    last_seen_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Customer devices
CREATE TABLE customer_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    mac_address VARCHAR(20) NOT NULL,
    hostname VARCHAR(255),
    device_type VARCHAR(100),
    is_whitelisted BOOLEAN DEFAULT false,
    last_seen_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(customer_id, mac_address)
);

-- Sessions
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    router_id UUID NOT NULL REFERENCES routers(id),
    customer_id UUID REFERENCES customers(id),
    plan_id UUID NOT NULL REFERENCES plans(id),
    payment_id UUID,
    mac_address VARCHAR(20) NOT NULL,
    ip_address VARCHAR(50),
    username VARCHAR(255),
    radius_session_id VARCHAR(255),
    status session_status DEFAULT 'active',
    started_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    terminated_at TIMESTAMP,
    data_used_mb DECIMAL(15,4) DEFAULT 0,
    tx_bytes BIGINT DEFAULT 0,
    rx_bytes BIGINT DEFAULT 0,
    last_acct_update TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Payments
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id),
    customer_id UUID REFERENCES customers(id),
    plan_id UUID NOT NULL REFERENCES plans(id),
    router_id UUID REFERENCES routers(id),
    session_id UUID,
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'KES',
    method payment_method DEFAULT 'mpesa',
    status payment_status DEFAULT 'pending',
    mpesa_checkout_request_id VARCHAR(255),
    mpesa_merchant_request_id VARCHAR(255),
    mpesa_receipt_number VARCHAR(100),
    mpesa_phone VARCHAR(20),
    provider_share DECIMAL(10,2),
    platform_share DECIMAL(10,2),
    transaction_ref VARCHAR(255),
    failure_reason TEXT,
    webhook_data JSONB,
    retry_count INTEGER DEFAULT 0,
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Vouchers
CREATE TABLE vouchers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES plans(id),
    code VARCHAR(50) UNIQUE NOT NULL,
    batch_name VARCHAR(255),
    status VARCHAR(20) DEFAULT 'unused',
    used_by UUID REFERENCES customers(id),
    used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Wallet transactions
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id),
    type VARCHAR(50) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    balance_before DECIMAL(15,2),
    balance_after DECIMAL(15,2),
    reference VARCHAR(255),
    description TEXT,
    payment_id UUID REFERENCES payments(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Withdrawals
CREATE TABLE withdrawals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id),
    amount DECIMAL(15,2) NOT NULL,
    method VARCHAR(50) DEFAULT 'mpesa',
    phone VARCHAR(20),
    account_name VARCHAR(255),
    status withdrawal_status DEFAULT 'pending',
    reference VARCHAR(255),
    processed_at TIMESTAMP,
    failure_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Support tickets
CREATE TABLE support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID REFERENCES providers(id),
    customer_id UUID REFERENCES customers(id),
    subject VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,
    status ticket_status DEFAULT 'open',
    priority VARCHAR(20) DEFAULT 'medium',
    assigned_to UUID REFERENCES super_admins(id),
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Ticket messages
CREATE TABLE ticket_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_type VARCHAR(50) NOT NULL,
    sender_id UUID NOT NULL,
    message TEXT NOT NULL,
    attachments JSONB DEFAULT '[]',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_type VARCHAR(50) NOT NULL,
    recipient_id UUID NOT NULL,
    type VARCHAR(100) NOT NULL,
    title VARCHAR(500) NOT NULL,
    message TEXT,
    data JSONB DEFAULT '{}',
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Audit logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_type VARCHAR(50) NOT NULL,
    actor_id UUID NOT NULL,
    action VARCHAR(255) NOT NULL,
    resource_type VARCHAR(100),
    resource_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Router analytics (time series)
CREATE TABLE router_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    router_id UUID NOT NULL REFERENCES routers(id) ON DELETE CASCADE,
    active_users INTEGER DEFAULT 0,
    tx_bytes_rate BIGINT DEFAULT 0,
    rx_bytes_rate BIGINT DEFAULT 0,
    cpu_load DECIMAL(5,2),
    memory_used DECIMAL(5,2),
    recorded_at TIMESTAMP DEFAULT NOW()
);

-- Revenue analytics (daily aggregates)
CREATE TABLE revenue_daily (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_revenue DECIMAL(15,2) DEFAULT 0,
    provider_revenue DECIMAL(15,2) DEFAULT 0,
    platform_revenue DECIMAL(15,2) DEFAULT 0,
    total_sessions INTEGER DEFAULT 0,
    unique_customers INTEGER DEFAULT 0,
    total_data_mb DECIMAL(15,4) DEFAULT 0,
    UNIQUE(provider_id, date)
);

-- Promo codes
CREATE TABLE promo_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_id UUID REFERENCES providers(id),
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_type VARCHAR(20) DEFAULT 'percentage',
    discount_value DECIMAL(10,2) NOT NULL,
    max_uses INTEGER,
    current_uses INTEGER DEFAULT 0,
    valid_from TIMESTAMP DEFAULT NOW(),
    valid_until TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Refresh tokens
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    user_type VARCHAR(50) NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_sessions_router_id ON sessions(router_id);
CREATE INDEX idx_sessions_customer_id ON sessions(customer_id);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_mac ON sessions(mac_address);
CREATE INDEX idx_payments_provider_id ON payments(provider_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_mpesa_checkout ON payments(mpesa_checkout_request_id);
CREATE INDEX idx_routers_provider_id ON routers(provider_id);
CREATE INDEX idx_router_metrics_router_id ON router_metrics(router_id);
CREATE INDEX idx_router_metrics_recorded_at ON router_metrics(recorded_at);
CREATE INDEX idx_revenue_daily_provider ON revenue_daily(provider_id, date);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_mac ON customers(mac_address);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_type, recipient_id, is_read);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_type, actor_id);

-- Default super admin
INSERT INTO super_admins (email, password_hash, name, role) VALUES 
('admin@mtaawifi.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQyCgSvzwuvWnHuHV3oXoHAaW', 'System Admin', 'super_admin');
-- Default password: Admin@2024!

COMMENT ON TABLE providers IS 'ISP/hotspot owners who register on the platform';
COMMENT ON TABLE routers IS 'Physical routers managed by providers';
COMMENT ON TABLE plans IS 'Internet plans created by providers';
COMMENT ON TABLE sessions IS 'Active and historical user internet sessions';
COMMENT ON TABLE payments IS 'All payment transactions';

-- ═══════════════════════════════════════════════════════
-- FreeRADIUS tables (radcheck, radreply, radacct, etc.)
-- These are used by FreeRADIUS rlm_sql module
-- ═══════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS radcheck (
  id         BIGSERIAL PRIMARY KEY,
  username   VARCHAR(64)  NOT NULL DEFAULT '',
  attribute  VARCHAR(64)  NOT NULL DEFAULT '',
  op         VARCHAR(2)   NOT NULL DEFAULT '==',
  value      VARCHAR(253) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_radcheck_username ON radcheck (username);

CREATE TABLE IF NOT EXISTS radreply (
  id         BIGSERIAL PRIMARY KEY,
  username   VARCHAR(64)  NOT NULL DEFAULT '',
  attribute  VARCHAR(64)  NOT NULL DEFAULT '',
  op         VARCHAR(2)   NOT NULL DEFAULT '=',
  value      VARCHAR(253) NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_radreply_username ON radreply (username);

CREATE TABLE IF NOT EXISTS radusergroup (
  username   VARCHAR(64)  NOT NULL DEFAULT '',
  groupname  VARCHAR(64)  NOT NULL DEFAULT '',
  priority   INTEGER      NOT NULL DEFAULT 1,
  PRIMARY KEY (username, groupname)
);

CREATE TABLE IF NOT EXISTS radgroupcheck (
  id         BIGSERIAL PRIMARY KEY,
  groupname  VARCHAR(64)  NOT NULL DEFAULT '',
  attribute  VARCHAR(64)  NOT NULL DEFAULT '',
  op         VARCHAR(2)   NOT NULL DEFAULT '==',
  value      VARCHAR(253) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS radgroupreply (
  id         BIGSERIAL PRIMARY KEY,
  groupname  VARCHAR(64)  NOT NULL DEFAULT '',
  attribute  VARCHAR(64)  NOT NULL DEFAULT '',
  op         VARCHAR(2)   NOT NULL DEFAULT '=',
  value      VARCHAR(253) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS radacct (
  radacctid          BIGSERIAL PRIMARY KEY,
  acctsessionid      VARCHAR(64)  NOT NULL DEFAULT '',
  acctuniqueid       VARCHAR(32)  NOT NULL DEFAULT '',
  username           VARCHAR(64)  NOT NULL DEFAULT '',
  realm              VARCHAR(64)  DEFAULT '',
  nasipaddress       VARCHAR(15)  NOT NULL DEFAULT '',
  nasportid          VARCHAR(15)  DEFAULT NULL,
  nasporttype        VARCHAR(32)  DEFAULT NULL,
  acctstarttime      TIMESTAMP    DEFAULT NULL,
  acctupdatetime     TIMESTAMP    DEFAULT NULL,
  acctstoptime       TIMESTAMP    DEFAULT NULL,
  acctinterval       INTEGER      DEFAULT NULL,
  acctsessiontime    INTEGER      DEFAULT NULL,
  acctauthentic      VARCHAR(32)  DEFAULT NULL,
  connectinfo_start  VARCHAR(50)  DEFAULT NULL,
  connectinfo_stop   VARCHAR(50)  DEFAULT NULL,
  acctinputoctets    BIGINT       DEFAULT NULL,
  acctoutputoctets   BIGINT       DEFAULT NULL,
  calledstationid    VARCHAR(50)  NOT NULL DEFAULT '',
  callingstationid   VARCHAR(50)  NOT NULL DEFAULT '',
  acctterminatecause VARCHAR(32)  NOT NULL DEFAULT '',
  servicetype        VARCHAR(32)  DEFAULT NULL,
  framedprotocol     VARCHAR(32)  DEFAULT NULL,
  framedipaddress    VARCHAR(15)  NOT NULL DEFAULT '',
  framedipv6address  VARCHAR(45)  NOT NULL DEFAULT '',
  framedipv6prefix   VARCHAR(45)  NOT NULL DEFAULT '',
  framedinterfaceid  VARCHAR(44)  NOT NULL DEFAULT '',
  delegatedipv6prefix VARCHAR(45) NOT NULL DEFAULT '',
  class              VARCHAR(64)  DEFAULT NULL
);
CREATE INDEX IF NOT EXISTS idx_radacct_username      ON radacct (username);
CREATE INDEX IF NOT EXISTS idx_radacct_sessionid     ON radacct (acctsessionid);
CREATE INDEX IF NOT EXISTS idx_radacct_stoptime      ON radacct (acctstoptime);
CREATE INDEX IF NOT EXISTS idx_radacct_nasip         ON radacct (nasipaddress);
CREATE INDEX IF NOT EXISTS idx_radacct_callstation   ON radacct (callingstationid);
CREATE UNIQUE INDEX IF NOT EXISTS idx_radacct_unique ON radacct (acctuniqueid);

CREATE TABLE IF NOT EXISTS nas (
  id          BIGSERIAL    PRIMARY KEY,
  nasname     VARCHAR(128) NOT NULL,
  shortname   VARCHAR(32),
  type        VARCHAR(30)  DEFAULT 'other',
  ports        INTEGER,
  secret      VARCHAR(60)  NOT NULL,
  server      VARCHAR(64),
  community   VARCHAR(50),
  description VARCHAR(200) DEFAULT 'RADIUS Client'
);

CREATE TABLE IF NOT EXISTS radpostauth (
  id         BIGSERIAL    PRIMARY KEY,
  username   VARCHAR(64)  NOT NULL DEFAULT '',
  pass       VARCHAR(64)  NOT NULL DEFAULT '',
  reply      VARCHAR(32)  NOT NULL DEFAULT '',
  authdate   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  class      VARCHAR(64)  DEFAULT NULL
);
CREATE INDEX IF NOT EXISTS idx_radpostauth_username ON radpostauth (username);

-- Default NAS entry for mtaaWIFI backend
INSERT INTO nas (nasname, shortname, type, secret, description)
  VALUES ('0.0.0.0/0', 'mtaawifi', 'other', 'mtaawifi_radius_secret', 'mtaaWIFI Platform')
  ON CONFLICT DO NOTHING;

COMMENT ON TABLE radcheck  IS 'FreeRADIUS: per-user check items (auth conditions)';
COMMENT ON TABLE radreply  IS 'FreeRADIUS: per-user reply items (bandwidth, timeout, etc.)';
COMMENT ON TABLE radacct   IS 'FreeRADIUS: accounting records (session usage)';
COMMENT ON TABLE nas       IS 'FreeRADIUS: Network Access Servers (routers)';
