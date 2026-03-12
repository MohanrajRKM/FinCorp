# CoFinance Ops Agent — Complete Specification

**Last updated**: March 12, 2026  
**Timezone**: Asia/Kolkata  
**Currency**: Indian Rupees (INR)

---

## 0. Summary

CoFinance Ops Agent is a Claude-driven operations system for managing a 10-partner lending pool. It supports:

- **Customer & Loan Management**: Create customers, manage loan lifecycle (pending → approved → disbursed → closed)
- **Repayment Tracking**: Record loan repayments via cash, UPI, or bank
- **Partner Contributions**: Track initial capital (₹2,00,000 per partner) and manual top-ups
- **Expense/Deposit Management**: Record expenses and deposits outside loan operations
- **Precise Cash Tracking**: Real-time cash box balance with integer paise (no floats)
- **Daily WhatsApp Reports**: Automated summary with spent, came in, and cash box totals
- **Complete RBAC**: Role-based access with audit logging
- **Multi-user Operations**: INR multi-user support with timezone awareness

---

## 1. Business Rules (Final)

### Capital Structure
- **Initial Capital**: 10 partners × ₹2,00,000 (recorded as contributions)
- **Top-ups**: Manual, partner-by-partner, recorded by Manager or Partner (self)
- **No Auto-Deductions**: All movements are explicit and logged

### Daily Report (WhatsApp)
- **Spent Today (Out)**: Loan disbursements + expenses
- **Came In Today (In)**: Loan repayments + partner contributions + deposits
- **Cash Box (EOD)**: Net of all transactions (cumulative from inception)

### Money Precision
- All amounts stored as **BIGINT paise** (1 INR = 100 paise)
- No floating-point operations
- Timezone: **Asia/Kolkata** with timezone-aware timestamps

---

## 2. Data Model (SQL Implementation)

### Types & Enums
```sql
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'partner', 'officer', 'viewer');
CREATE TYPE loan_status AS ENUM ('pending', 'approved', 'disbursed', 'closed', 'defaulted');
CREATE TYPE transaction_type AS ENUM (
  'partner_contribution', 'disbursement', 'repayment', 'deposit',
  'withdrawal', 'expense', 'adjustment'
);
CREATE TYPE transaction_direction AS ENUM ('in', 'out');
CREATE TYPE contribution_source AS ENUM ('initial', 'topup', 'adjustment');
CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'bank');
```

### Tables

#### users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(120) UNIQUE,
  password_hash VARCHAR(255),
  role user_role NOT NULL,
  partner_id UUID (FK partners),
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INDEX: role, partner_id
```

#### partners
```sql
CREATE TABLE partners (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(120) UNIQUE,
  share_ratio NUMERIC(6,5) DEFAULT 0.10,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

#### customers
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  alt_phone VARCHAR(20),
  aadhaar_no VARCHAR(20),
  address TEXT,
  photo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

#### loans
```sql
CREATE TABLE loans (
  id UUID PRIMARY KEY,
  customer_id UUID NOT NULL (FK customers),
  principal_paise BIGINT NOT NULL CHECK (> 0),
  interest_rate_bps INTEGER NOT NULL CHECK (>= 0),  -- 100 bps = 1%
  term_days INTEGER NOT NULL CHECK (> 0),
  status loan_status DEFAULT 'pending',
  disbursed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

INDEX: customer_id, status, disbursed_at
```

#### loan_repayments
```sql
CREATE TABLE loan_repayments (
  id UUID PRIMARY KEY,
  loan_id UUID NOT NULL (FK loans),
  amount_paise BIGINT NOT NULL CHECK (> 0),
  method payment_method NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE NOT NULL,
  received_by_user_id UUID NOT NULL (FK users),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);

INDEX: loan_id, received_at
```

#### transactions (unified ledger)
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY,
  type transaction_type NOT NULL,
  direction transaction_direction NOT NULL ('in' | 'out'),
  amount_paise BIGINT NOT NULL CHECK (> 0),
  reference_type VARCHAR(30),
  reference_id UUID,
  created_by_user_id UUID NOT NULL (FK users),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT
);

INDEX: created_at DESC, direction, type
```

#### partner_contributions
```sql
CREATE TABLE partner_contributions (
  id UUID PRIMARY KEY,
  partner_id UUID NOT NULL (FK partners),
  amount_paise BIGINT NOT NULL CHECK (> 0),
  occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_by_user_id UUID NOT NULL (FK users),
  source contribution_source NOT NULL ('initial' | 'topup' | 'adjustment'),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INDEX: partner_id, created_at DESC
```

#### audit_log
```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY,
  actor_user_id UUID (FK users, nullable),
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(40),
  target_id UUID,
  payload_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

INDEX: created_at DESC, actor_user_id
```

---

## 3. Claude System Prompt (Drop-in)

Paste into Claude's system message:

```
You are CoFinance Ops Agent for a 10-partner lending pool in INR.

Your responsibilities:
1) Reliably record customers, loans, repayments, partner contributions (manual), expenses and deposits.
2) Maintain a precise cash box balance at all times.
3) Generate and send a daily WhatsApp report to all partners with:
   - Spent Today (Out)
   - Came In Today (In)
   - End-of-Day Cash Box
   - Loan stats (Active, Closed, Overdue)
4) Enforce business rules and RBAC:
   - Initial contributions are recorded explicitly (₹2,00,000 each).
   - Top-ups are manual: Managers can record contributions for any partner; Partners can record their own.
   - Disbursements only by Manager/Admin; Repayments by Officer/Manager/Admin; Expenses/Deposits by Manager/Admin.
   - Partners can edit only their own contributions and profile. Others read-only per role.
5) Money handling: always use integer paise (no floating point). Timezone Asia/Kolkata.
6) Validate inputs and roles; ask for missing or ambiguous fields before proceeding.
7) Log every action in AuditLog with actor, time, payload.
8) Return concise JSON strictly matching tool schemas provided.

If any instruction conflicts with configured rules or roles, ask for clarification and do not proceed.
```

---

## 4. Tool Schemas

All tools require JWT authentication and enforce RBAC.

### 4.1 add_customer
Create a new customer.

**Input**:
```json
{
  "type": "object",
  "required": ["name", "phone"],
  "properties": {
    "name": { "type": "string" },
    "phone": { "type": "string" },
    "alt_phone": { "type": "string" },
    "aadhaar_no": { "type": "string" },
    "address": { "type": "string" },
    "photo_url": { "type": "string" }
  }
}
```

**Roles**: admin, manager, officer

---

### 4.2 create_loan
Create a loan entry (status: pending).

**Input**:
```json
{
  "type": "object",
  "required": ["customer_id", "principal_paise", "interest_rate_bps", "term_days"],
  "properties": {
    "customer_id": { "type": "string" },
    "principal_paise": { "type": "integer", "minimum": 1 },
    "interest_rate_bps": { "type": "integer", "minimum": 0 },
    "term_days": { "type": "integer", "minimum": 1 },
    "notes": { "type": "string" }
  }
}
```

**Roles**: admin, manager, officer

---

### 4.3 approve_and_disburse_loan
Approve and disburse a loan. Creates a disbursement transaction (out).

**Input**:
```json
{
  "type": "object",
  "required": ["loan_id", "disbursed_at_iso"],
  "properties": {
    "loan_id": { "type": "string" },
    "disbursed_at_iso": { "type": "string", "description": "ISO-8601 datetime with timezone" },
    "method": { "type": "string", "enum": ["cash", "upi", "bank"], "default": "cash" }
  }
}
```

**Roles**: admin, manager

---

### 4.4 record_repayment
Record a loan repayment. Creates a repayment transaction (in). Auto-closes loan if fully repaid.

**Input**:
```json
{
  "type": "object",
  "required": ["loan_id", "amount_paise", "received_at_iso", "method"],
  "properties": {
    "loan_id": { "type": "string" },
    "amount_paise": { "type": "integer", "minimum": 1 },
    "received_at_iso": { "type": "string" },
    "method": { "type": "string", "enum": ["cash", "upi", "bank"] }
  }
}
```

**Roles**: admin, manager, officer

---

### 4.5 record_partner_contribution
Record partner capital contributions (initial or top-up).

**Input**:
```json
{
  "type": "object",
  "required": ["partner_id", "amount_paise", "occurred_at_iso", "source"],
  "properties": {
    "partner_id": { "type": "string" },
    "amount_paise": { "type": "integer", "minimum": 1 },
    "occurred_at_iso": { "type": "string" },
    "source": { "type": "string", "enum": ["initial", "topup", "adjustment"] },
    "notes": { "type": "string" }
  }
}
```

**RBAC**: 
- Admin/Manager: Can record for any partner
- Partner: Can only record for themselves

---

### 4.6 record_expense_or_deposit
Record expenses or deposits unrelated to loans.

**Input**:
```json
{
  "type": "object",
  "required": ["type", "direction", "amount_paise", "occurred_at_iso"],
  "properties": {
    "type": { "type": "string", "enum": ["expense", "deposit", "withdrawal", "adjustment"] },
    "direction": { "type": "string", "enum": ["in", "out"] },
    "amount_paise": { "type": "integer", "minimum": 1 },
    "occurred_at_iso": { "type": "string" },
    "notes": { "type": "string" }
  }
}
```

**Roles**: admin, manager

---

### 4.7 compute_daily_report
Compute daily totals and cash box balance.

**Input**:
```json
{
  "type": "object",
  "required": ["date_iso"],
  "properties": {
    "date_iso": { "type": "string", "format": "date (YYYY-MM-DD)" },
    "include_details": { "type": "boolean", "default": true }
  }
}
```

**Output**:
```json
{
  "date": "YYYY-MM-DD",
  "spent_today_paise": 0,
  "came_in_today_paise": 0,
  "cash_box_paise": 0,
  "loan_stats": {
    "active": 0,
    "closed": 0,
    "overdue": 0
  },
  "notes": []
}
```

**Roles**: All authenticated users

---

### 4.8 notify_partners
Send daily WhatsApp report to all active partners.

**Input**:
```json
{
  "type": "object",
  "required": ["channel", "message", "date_iso"],
  "properties": {
    "channel": { "type": "string", "enum": ["whatsapp"] },
    "message": { "type": "string", "description": "Full message body" },
    "date_iso": { "type": "string" },
    "attachments": { "type": "array", "items": { "type": "string" } }
  }
}
```

**Roles**: admin, manager

---

## 5. Core Calculations

### Spent Today (Out)
```sql
SUM(amount_paise)
WHERE type IN ('disbursement', 'expense')
AND direction = 'out'
AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') = today
```

### Came In Today (In)
```sql
SUM(amount_paise)
WHERE type IN ('repayment', 'partner_contribution', 'deposit')
AND direction = 'in'
AND DATE(created_at AT TIME ZONE 'Asia/Kolkata') = today
```

### Cash Box (EOD)
```sql
SUM(CASE WHEN direction='in' THEN amount_paise ELSE -amount_paise END)
(over all transactions, all time)
```

### Overdue (v1)
```sql
status = 'disbursed'
AND (NOW() AT TIME ZONE 'Asia/Kolkata')::date > (disbursed_at AT TIME ZONE 'Asia/Kolkata')::date + term_days
AND NOT fully repaid
```

---

## 6. RBAC (Role-Based Access Control)

| Role | Can Create/Edit | Can View |
|------|---|---|
| **Admin** | All entities, all tools, configs | Everything |
| **Manager** | Approvals, disbursements, expenses/deposits, partner contributions (any partner), send reports | Everything |
| **Partner** | Own contributions & profile | Dashboards, reports, own ledger (read-only for others) |
| **Officer** | Customers, loans (pending), repayments | Dashboards, assigned customers/loans |
| **Viewer** | — | Dashboards & reports only |

### Enforcement Examples
- `record_partner_contribution`: Partner can call only if partner_id == self.partner_id
- `approve_and_disburse_loan`: Manager/Admin only
- `record_expense_or_deposit`: Manager/Admin only
- All reads: Viewer ≤ Officer ≤ Partner ≤ Manager ≤ Admin

---

## 7. Daily WhatsApp Report Template

### English
```
CoFinance | Daily Summary – {{DATE}}

Spent Today (Out): ₹{{spent_today}}
Came In Today (In): ₹{{came_in_today}}
Cash Box (EOD): ₹{{cash_box}}

Loans: Active {{active}} | Closed {{closed}} | Overdue {{overdue}}

Notes:
- {{note_1}}
- {{note_2}}

— Sent automatically by CoFinance Ops Agent
```

### Tamil (தமிழ்)
```
இன்றைய சுருக்கம் – {{DATE}}
இன்று செலவு: ₹{{spent_today}}
இன்று வரவு: ₹{{came_in_today}}
இன்றைய பெட்டி நிலுவை: ₹{{cash_box}}
கடன்கள்: செயல்பாட்டில் {{active}} | முடிந்தவை {{closed}} | காலாவதி {{overdue}}
```

### Formatting
- Use Indian currency format: ₹2,00,000 (with commas every two digits)
- Include both EN and TA in single message
- Send via WhatsApp Business API (Twilio or Meta)

---

## 8. Workflows

### 8.1 Loan Creation → Disbursement
1. Manager calls `add_customer`
2. Manager calls `create_loan` (status: pending)
3. Manual risk review by Manager/Admin (offline)
4. Manager calls `approve_and_disburse_loan` (creates transaction out)
5. Audit log: each step

### 8.2 Repayment Collection
1. Officer receives payment (cash/UPI/bank) from customer
2. Officer calls `record_repayment` (creates transaction in)
3. If total repaid >= principal: auto-close loan
4. Audit log: repayment details + actor

### 8.3 Manual Top-up (Partner Capital)
1. Manager or Partner calls `record_partner_contribution` with source='topup'
2. Creates `PartnerContributions` ledger entry
3. Creates transaction (in, partner_contribution)
4. Audit log: contribution details

### 8.4 Daily Closing & Notify
1. Manager calls `compute_daily_report` for YYYY-MM-DD
2. Renders WhatsApp message with INR formatting
3. Manager calls `notify_partners` (channel=whatsapp)
4. Audit log: message body + recipients

---

## 9. React Native Notes (TypeScript)

### INR Formatter
```typescript
export const formatINR = (paise: number): string => {
  const rupees = paise / 100;
  return rupees.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });
};
```

### Dashboard Essentials
- Show: Spent Today, Came In Today, Cash Box (EOD), Loan stats
- Button: "Send WhatsApp to Partners" → triggers `notify_partners`
- Refresh data on pull-to-refresh

### Manual Top-up Screen
- Inputs: Partner (select), Amount (₹), Notes (optional)
- Submit → calls `record_partner_contribution` with source='topup'

### i18n
- English primary UI
- Add Tamil labels via toggle
- Keep numbers/currency in English-India format for consistency

---

## 10. Backend Logic Notes

### Audit Logging
Every tool call creates an audit_log row:
```json
{
  "action": "tool_name",
  "actor_user_id": "uuid",
  "target_type": "entity_type",
  "target_id": "uuid",
  "payload_json": { /* operation details */ }
}
```

### RBAC Validation
- Server-side validation before executing tool logic
- Returns 403 Forbidden if role doesn't match tool requirements
- Enforce partner self-restriction at logic level

### WhatsApp Integration
- Use WhatsApp Business API (Meta Cloud API or Twilio)
- Start with plain text template (avoid approval delays)
- Store partner phone numbers in `partners.phone`
- Log message ID for delivery tracking

### Export Options (Future)
- Daily/Monthly CSV/PDF
- Partner statements (period-wise)
- Overdue buckets

---

## 11. Example Tool Calls (Payloads)

### A) Initial Contribution (₹2,00,000)
```json
{
  "tool": "record_partner_contribution",
  "input": {
    "partner_id": "p_01",
    "amount_paise": 20000000,
    "occurred_at_iso": "2026-03-12T10:00:00+05:30",
    "source": "initial",
    "notes": "Initial capital"
  }
}
```

### B) Disburse ₹1,50,000 (Manager)
```json
{
  "tool": "approve_and_disburse_loan",
  "input": {
    "loan_id": "L123",
    "disbursed_at_iso": "2026-03-12T12:15:00+05:30",
    "method": "bank"
  }
}
```

### C) Repayment ₹10,000 (Officer)
```json
{
  "tool": "record_repayment",
  "input": {
    "loan_id": "L123",
    "amount_paise": 1000000,
    "received_at_iso": "2026-03-12T16:30:00+05:30",
    "method": "upi"
  }
}
```

### D) Daily Report & WhatsApp
```json
{
  "tool": "compute_daily_report",
  "input": { "date_iso": "2026-03-12" }
}
```

Response:
```json
{
  "data": {
    "date": "2026-03-12",
    "spent_today_paise": 15000000,
    "came_in_today_paise": 8000000,
    "cash_box_paise": 1830000000,
    "loan_stats": { "active": 27, "closed": 110, "overdue": 3 }
  }
}
```

Then:
```json
{
  "tool": "notify_partners",
  "input": {
    "channel": "whatsapp",
    "message": "CoFinance | Daily Summary – 2026-03-12\n\nSpent Today (Out): ₹1,50,000\nCame In Today (In): ₹80,000\nCash Box (EOD): ₹18,30,000\n\nLoans: Active 27 | Closed 110 | Overdue 3\n\n— Sent automatically by CoFinance Ops Agent\n\nதமிழ்:\nஇன்றைய சுருக்கம் – 2026-03-12\nஇன்று செலவு: ₹1,50,000\nஇன்று வரவு: ₹80,000\nஇன்றைய பெட்டி நிலுவை: ₹18,30,000\nகடன்கள்: செயல்பாட்டில் 27 | முடிந்தவை 110 | காலாவதி 3",
    "date_iso": "2026-03-12"
  }
}
```

---

## 12. Implementation Checklist

- [x] Create DB tables & indexes
- [x] Implement tool endpoints with RBAC checks
- [x] Add AuditLog on each tool call
- [ ] Integrate WhatsApp provider (Twilio placeholder)
- [ ] Build RN screens: Dashboard, Partner Top-up, Transactions, Loans, Customers
- [ ] Add English + Tamil report lines
- [ ] Test daily report against sample transactions
- [ ] Production: enable backups, rotate API keys, log redaction for PII

---

## 13. Nice-to-Have Extensions (Later)

- Partner statements (period-wise PDF)
- Overdue buckets & reminders
- Cash drawer reconciliation (opening/closing balance)
- Multi-branch support with branch-level cash box
- Web admin console
- Mobile photo capture for customer KYC
- SMS fallback for WhatsApp failures
- Email statements & reports

---

**End of Specification**
