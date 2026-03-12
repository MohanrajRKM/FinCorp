# CoFinance Ops Agent — Complete Implementation

Complete full-stack system for managing a 10-partner lending pool with precise cash tracking, daily reporting, and international-compliant operations.

## Quick Start

### Backend
```bash
cd backend
npm install
cp .env.example .env
npm run migrate
npm run seed
npm run dev
```

Server runs at `http://localhost:3000`

### Mobile (Coming Soon)
```bash
cd mobile
npm install
npm start
```

## Project Structure

```
cofinance-ops/
├── backend/              # Node.js + Express + PostgreSQL
│   ├── src/
│   │   ├── db/          # Database queries, migrations, seeds
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # Business logic (Claude tools)
│   │   ├── middleware/  # Auth, RBAC, error handling
│   │   └── index.ts     # Express app
│   ├── package.json     # Dependencies
│   ├── tsconfig.json    # TypeScript config
│   ├── .env.example     # Environment template
│   └── README.md        # Backend setup guide
│
├── mobile/              # React Native (Expo)
│   ├── src/
│   │   ├── screens/     # Full-screen components
│   │   ├── components/  # Reusable components
│   │   ├── services/    # API client
│   │   ├── utils/       # Formatting, state mgmt
│   │   └── types/       # TypeScript types
│   ├── App.tsx          # Root component
│   ├── package.json     # Dependencies
│   └── README.md        # Mobile setup guide
│
├── docs/
│   ├── SPECIFICATION.md # Complete technical spec
│   └── API_DOCS.md      # API reference (auto-generated)
│
├── .github/
│   └── copilot-instructions.md  # Workspace guidelines
│
└── README.md            # This file
```

## System Overview

### Core Features

**Customer & Loan Management**
- Register customers with KYC (name, phone, Aadhaar, photo)
- Create loans with principal, interest rate (in basis points), term days
- Loan lifecycle: pending → approved → disbursed → closed/defaulted

**Repayment Tracking**
- Record loan repayments via cash, UPI, or bank
- Auto-close loan when fully repaid
- Complete transaction history

**Partner Capital Management**
- 10 partners × ₹2,00,000 initial capital = ₹20,00,000 pool
- Manual top-ups recorded by Manager or Partner (self)
- Complete contribution ledger with source tracking

**Expense & Deposit Management**
- Record expenses and deposits outside loan operations
- Real-time cash box balance updates

**Precise Cash Tracking**
- All amounts stored as **integer paise** (1 INR = 100 paise)
- No floating-point errors
- Real-time cash box = SUM(in) - SUM(out)

**Daily WhatsApp Reporting**
- Automated summary: Spent Today, Came In Today, Cash Box
- Loan statistics: Active, Closed, Overdue
- Bilingual: English + Tamil
- Proper INR formatting: ₹2,00,000

**Role-Based Access Control**
- **Admin**: All operations, configs
- **Manager**: Approvals, disbursements, partner management
- **Partner**: Own contributions & profile
- **Officer**: Customer/loan creation, repayments
- **Viewer**: Read-only dashboards & reports

**Complete Audit Logging**
- Every action logged with actor, timestamp, target, payload
- Compliance & accountability trail

### Money Handling

**Always use integer paise, never floats**
```javascript
// Correct
const principalPaise = 500000;    // ₹5,000

// Wrong
const principal = 5000.00;        // Don't use rupees directly
```

### Timezone

**All operations use Asia/Kolkata timezone**
```javascript
// ISO-8601 with +05:30 offset
"2026-03-12T14:00:00+05:30"

// Database: TIMESTAMP WITH TIME ZONE
CREATE TABLE example (
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() AT TIME ZONE 'Asia/Kolkata'
);
```

## API Endpoints

All endpoints require JWT authentication and enforce RBAC.

### Tools (Claude Integration)
- `POST /api/tools/add_customer` - Create customer
- `POST /api/tools/create_loan` - Create loan (pending)
- `POST /api/tools/approve_and_disburse_loan` - Approve & disburse
- `POST /api/tools/record_repayment` - Record repayment
- `POST /api/tools/record_partner_contribution` - Record partner contribution
- `POST /api/tools/record_expense_or_deposit` - Record expense/deposit
- `POST /api/tools/compute_daily_report` - Daily report (Spent, In, Cash Box)
- `POST /api/tools/notify_partners` - Send WhatsApp to partners

### Queries
- `GET /api/customers` - List customers
- `GET /api/loans` - List loans with status
- `GET /api/repayments` - List repayments
- `GET /api/partners` - List partners
- `GET /api/transactions` - Transaction ledger
- `GET /api/transactions/summary/cashbox` - Cash box balance
- `GET /api/reports/audit` - Audit log

## Database Schema

**Tables**:
- users (admin, manager, partner, officer, viewer roles)
- partners (10-partner pool with share ratios)
- customers (loan customers)
- loans (loan records with status)
- loan_repayments (repayment history)
- transactions (unified ledger: in/out)
- partner_contributions (capital contributions)
- audit_log (complete action trail)

**Key Characteristics**:
- UUID primary keys
- BIGINT for money (paise)
- Timezone-aware timestamps (Asia/Kolkata)
- Comprehensive indexes for query performance

## Demo Credentials

After seeding (see backend/README.md):

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@cofinance.local | demo_password_123 |
| **Manager** | manager1@cofinance.local | demo_password_123 |
| **Officer** | officer@cofinance.local | demo_password_123 |
| **Partner** | user0@cofinance.local | demo_password_123 |

## Demo Data

After running `npm run seed` in backend:
- 10 partners (Partner A–J)
- ₹20,00,000 initial capital (₹2,00,000 per partner)
- 14 users (1 admin, 2 managers, 1 officer, 10 partner users)
- 8 sample customers
- 6 sample loans (3 disbursed, 3 pending)
- 2 sample repayments recorded

## Implementation Status

### Backend ✅ Complete
- [x] Express server with TypeScript
- [x] PostgreSQL database with full schema
- [x] All 8 Claude tools implemented
- [x] RBAC middleware
- [x] Audit logging
- [x] Database migrations & seeding
- [x] API endpoints (tools + queries)

### Mobile 🔄 In Progress
- [x] Project structure
- [x] API service
- [x] Type definitions
- [x] State management (Zustand)
- [ ] Dashboard screen
- [ ] Customer management
- [ ] Loan workflows
- [ ] Partner contributions
- [ ] Authentication

## Development Workflow

```bash
# Backend development
cd backend
npm run dev          # Start with watch mode

# Demo testing
npm run migrate      # Set up database
npm run seed        # Load demo data
# curl -X POST http://localhost:3000/api/tools/compute_daily_report \
#   -H "Authorization: Bearer YOUR_JWT_TOKEN" \
#   -H "Content-Type: application/json" \
#   -d '{"date_iso":"2026-03-12"}'

# Mobile development (coming soon)
cd mobile
npm start           # Expo metro bundler
```

## Testing

### Backend Demo Flow
1. ✅ Database initialized with schema
2. ✅ Initial contributions recorded for all 10 partners
3. ✅ Loans created and disbursed
4. ✅ Repayments recorded
5. ✅ Daily report computed
6. ✅ Audit log populated

### Tool Calls Example
```bash
# Create customer
curl -X POST http://localhost:3000/api/tools/add_customer \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Rajesh Kumar",
    "phone": "9876543210",
    "address": "123 Main St",
    "aadhaar_no": "XXXX-XXXX-XXXX-1234"
  }'

# Create loan
curl -X POST http://localhost:3000/api/tools/create_loan \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": "CUSTOMER_ID",
    "principal_paise": 500000,
    "interest_rate_bps": 1200,
    "term_days": 90,
    "notes": "Business loan"
  }'

# Approve & disburse
curl -X POST http://localhost:3000/api/tools/approve_and_disburse_loan \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "loan_id": "LOAN_ID",
    "disbursed_at_iso": "2026-03-12T14:00:00+05:30",
    "method": "bank"
  }'

# Compute daily report
curl -X POST http://localhost:3000/api/tools/compute_daily_report \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date_iso":"2026-03-12"}'
```

## Production Checklist

- [ ] Set strong JWT_SECRET
- [ ] Configure production PostgreSQL
- [ ] Enable HTTPS
- [ ] Set appropriate CORS_ORIGIN
- [ ] Integrate WhatsApp Business API (Twilio or Meta)
- [ ] Enable database backups
- [ ] Set up monitoring & alerting
- [ ] Remove demo data
- [ ] Enable rate limiting
- [ ] Set up CI/CD pipeline
- [ ] Security audit
- [ ] Load testing

## Next Steps

1. **Implement Mobile App**
   - Dashboard with daily report
   - Customer & loan management screens
   - Partner contribution form
   - Authentication flow

2. **Add Authentication**
   - JWT-based login/register
   - Password hashing (bcrypt)
   - Token refresh mechanism

3. **Integrate WhatsApp**
   - Twilio/Meta API connection
   - Message template management
   - Delivery tracking

4. **Extend Features**
   - Partner statements (PDF)
   - Overdue reminders
   - Cash drawer reconciliation
   - Multi-branch support
   - Export (CSV/PDF)

## Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React Native (Expo), TypeScript |
| **Backend** | Node.js, Express.js, TypeScript |
| **Database** | PostgreSQL 13+ |
| **State Mgmt** | Zustand (mobile), PostgreSQL (backend) |
| **Auth** | JWT (RS256) |
| **API** | REST with JSON |
| **Deployment** | Cloud provider (TBD) |

## Repository Structure

```
cofinance-ops/
├── .github/
│   └── copilot-instructions.md     # Workspace guidelines for Copilot
├── backend/                         # Node.js Express API
│   ├── src/
│   ├── migrations/
│   ├── seeds/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── README.md
├── mobile/                          # React Native (Expo)
│   ├── src/
│   ├── App.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
├── docs/
│   ├── SPECIFICATION.md            # Complete spec
│   └── API_DOCS.md                 # API reference
└── README.md                        # This file
```

## Documentation

- **[Backend Setup](backend/README.md)** – Installation, database, API endpoints
- **[Complete Specification](docs/SPECIFICATION.md)** – Business rules, data model, workflows
- **[Mobile Setup](mobile/README.md)** – React Native app structure

## Support

For questions or issues:
1. Check [docs/SPECIFICATION.md](docs/SPECIFICATION.md) for complete spec
2. Review [backend/README.md](backend/README.md) for API details
3. See [mobile/README.md](mobile/README.md) for app structure

## Contributors

CoFinance Ops Agent is maintained by [Your Team].

## License

MIT License – See LICENSE file

---

**Created**: March 12, 2026  
**Timezone**: Asia/Kolkata (IST)  
**Currency**: Indian Rupees (INR)  
**Last Updated**: March 12, 2026
