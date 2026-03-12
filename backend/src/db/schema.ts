export const up = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'partner', 'officer', 'viewer');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE loan_status AS ENUM ('pending', 'approved', 'disbursed', 'closed', 'defaulted');
CREATE TYPE transaction_type AS ENUM (
  'partner_contribution', 'disbursement', 'repayment', 'deposit',
  'withdrawal', 'expense', 'adjustment'
);
CREATE TYPE transaction_direction AS ENUM ('in', 'out');
CREATE TYPE contribution_source AS ENUM ('initial', 'topup', 'adjustment');
CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'bank');

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(120),
  password_hash VARCHAR(255),
  role user_role NOT NULL,
  partner_id UUID,
  status user_status DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(email)
);

-- Partners table
CREATE TABLE partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(120),
  share_ratio NUMERIC(6,5) DEFAULT 0.10,
  status user_status DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(email)
);

-- Add partner_id FK constraint
ALTER TABLE users ADD CONSTRAINT fk_users_partner
  FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE SET NULL;

-- Customers table
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  alt_phone VARCHAR(20),
  aadhaar_no VARCHAR(20),
  address TEXT,
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Loans table
CREATE TABLE loans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  principal_paise BIGINT NOT NULL CHECK (principal_paise > 0),
  interest_rate_bps INTEGER NOT NULL CHECK (interest_rate_bps >= 0),
  term_days INTEGER NOT NULL CHECK (term_days > 0),
  status loan_status DEFAULT 'pending',
  disbursed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

-- Loan Repayments table
CREATE TABLE loan_repayments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  loan_id UUID NOT NULL REFERENCES loans(id),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  method payment_method NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE NOT NULL,
  received_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

-- Transactions table (unified ledger)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type transaction_type NOT NULL,
  direction transaction_direction NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  reference_type VARCHAR(30),
  reference_id UUID,
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT
);

-- Partner Contributions table
CREATE TABLE partner_contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  source contribution_source NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Audit Log table
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(40),
  target_id UUID,
  payload_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_txn_created_at ON transactions(created_at DESC);
CREATE INDEX idx_loan_disbursed_at ON loans(disbursed_at DESC);
CREATE INDEX idx_repay_received_at ON loan_repayments(received_at DESC);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_partner ON users(partner_id);
CREATE INDEX idx_loans_customer ON loans(customer_id);
CREATE INDEX idx_loans_status ON loans(status);
CREATE INDEX idx_contributions_partner ON partner_contributions(partner_id);
CREATE INDEX idx_contributions_created_at ON partner_contributions(created_at DESC);
CREATE INDEX idx_audit_created_at ON audit_log(created_at DESC);
CREATE INDEX idx_audit_actor ON audit_log(actor_user_id);

-- Views for cash box calculation
CREATE VIEW cash_box_summary AS
SELECT
  SUM(CASE WHEN direction = 'in' THEN amount_paise ELSE -amount_paise END) as total_paise
FROM transactions;

CREATE VIEW daily_summary AS
SELECT
  DATE(created_at AT TIME ZONE 'Asia/Kolkata') as summary_date,
  SUM(CASE WHEN direction = 'out' AND type IN ('disbursement', 'expense') 
      THEN amount_paise ELSE 0 END) as spent_today_paise,
  SUM(CASE WHEN direction = 'in' AND type IN ('repayment', 'partner_contribution', 'deposit')
      THEN amount_paise ELSE 0 END) as came_in_today_paise
FROM transactions
GROUP BY DATE(created_at AT TIME ZONE 'Asia/Kolkata');

CREATE VIEW loan_stats_view AS
SELECT
  COUNT(*) FILTER (WHERE status = 'disbursed') as active_loans,
  COUNT(*) FILTER (WHERE status = 'closed') as closed_loans,
  COUNT(*) FILTER (WHERE status = 'defaulted') as defaulted_loans,
  COUNT(*) FILTER (WHERE status = 'disbursed' 
    AND (NOW() AT TIME ZONE 'Asia/Kolkata')::date > (disbursed_at AT TIME ZONE 'Asia/Kolkata')::date + term_days) 
    as overdue_loans
FROM loans;
`;

export const down = `
DROP VIEW IF EXISTS loan_stats_view;
DROP VIEW IF EXISTS daily_summary;
DROP VIEW IF EXISTS cash_box_summary;
DROP INDEX IF EXISTS idx_audit_actor;
DROP INDEX IF EXISTS idx_audit_created_at;
DROP INDEX IF EXISTS idx_contributions_created_at;
DROP INDEX IF EXISTS idx_contributions_partner;
DROP INDEX IF EXISTS idx_loans_status;
DROP INDEX IF EXISTS idx_loans_customer;
DROP INDEX IF EXISTS idx_users_partner;
DROP INDEX IF EXISTS idx_users_role;
DROP INDEX IF EXISTS idx_repay_received_at;
DROP INDEX IF EXISTS idx_loan_disbursed_at;
DROP INDEX IF EXISTS idx_txn_created_at;
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS partner_contributions;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS loan_repayments;
DROP TABLE IF EXISTS loans;
DROP TABLE IF EXISTS customers;
ALTER TABLE users DROP CONSTRAINT IF EXISTS fk_users_partner;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS partners;
DROP TYPE IF EXISTS payment_method;
DROP TYPE IF EXISTS contribution_source;
DROP TYPE IF EXISTS transaction_direction;
DROP TYPE IF EXISTS transaction_type;
DROP TYPE IF EXISTS loan_status;
DROP TYPE IF EXISTS user_status;
DROP TYPE IF EXISTS user_role;
`;
