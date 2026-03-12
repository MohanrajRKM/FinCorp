# CoFinance Ops Agent - Backend API

A robust Node.js + Express + PostgreSQL backend for managing a 10-partner lending pool with customers, loans, repayments, partner contributions, and daily reporting.

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- npm or yarn

### Setup

1. **Clone/Run the backend**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your PostgreSQL credentials
   ```

3. **Initialize database**
   ```bash
   npm run migrate
   npm run seed
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

Server runs at `http://localhost:3000`

## Architecture

### Folder Structure
```
backend/
├── src/
│   ├── index.ts              # Express app entry point
│   ├── db/
│   │   ├── connection.ts      # PostgreSQL connection pool
│   │   ├── schema.ts          # Database schema (migrations)
│   │   ├── migrate.ts         # Migration runner
│   │   └── seed.ts            # Database seeding
│   ├── middleware/
│   │   └── index.ts           # Auth, RBAC, error handling
│   ├── services/
│   │   └── tools.service.ts   # Business logic (Claude tool implementations)
│   └── routes/
│       ├── tools.ts           # Claude tool endpoints
│       ├── customers.ts       # Customer management
│       ├── loans.ts           # Loan management
│       ├── repayments.ts      # Repayment tracking
│       ├── partners.ts        # Partner management
│       ├── transactions.ts    # Transaction ledger
│       └── reports.ts         # Reporting & audit
├── migrations/                # SQL migration files
├── seeds/                     # Seeding scripts
├── package.json
├── tsconfig.json
├── .env.example               # Environment template
└── README.md
```

## Database Schema

### Core Tables
- **users**: Admin, Manager, Partner, Officer, Viewer roles
- **partners**: 10-partner pool with share ratios
- **customers**: Loan customers
- **loans**: Loan records with status tracking
- **loan_repayments**: Repayment history
- **transactions**: Unified ledger (in/out)
- **partner_contributions**: Capital contributions tracking
- **audit_log**: Complete action audit trail

### Key Features
- UUID primary keys
- BIGINT money fields (paise) for precision
- Timezone-aware timestamps (Asia/Kolkata)
- Role-based access control (RBAC)
- Complete audit logging

## Claude Tool Endpoints

All tools require authentication (JWT token) and enforce RBAC.

### `POST /api/tools/add_customer`
Create a new customer.

**Required**: name, phone  
**Roles**: admin, manager, officer

```json
{
  "name": "Rajesh Kumar",
  "phone": "9876543210",
  "alt_phone": "9876543211",
  "aadhaar_no": "XXXX-XXXX-XXXX-1234",
  "address": "123 Main St, City",
  "photo_url": "https://..."
}
```

### `POST /api/tools/create_loan`
Create a loan for a customer (status: pending).

**Required**: customer_id, principal_paise, interest_rate_bps, term_days  
**Roles**: admin, manager, officer

```json
{
  "customer_id": "uuid",
  "principal_paise": 500000,
  "interest_rate_bps": 1200,
  "term_days": 90,
  "notes": "Business loan"
}
```

### `POST /api/tools/approve_and_disburse_loan`
Approve and disburse a loan (creates transaction out).

**Required**: loan_id, disbursed_at_iso  
**Roles**: admin, manager

```json
{
  "loan_id": "uuid",
  "disbursed_at_iso": "2026-03-12T14:00:00+05:30",
  "method": "cash"
}
```

### `POST /api/tools/record_repayment`
Record a loan repayment (creates transaction in).

**Required**: loan_id, amount_paise, received_at_iso, method  
**Roles**: admin, manager, officer

```json
{
  "loan_id": "uuid",
  "amount_paise": 250000,
  "received_at_iso": "2026-03-12T16:30:00+05:30",
  "method": "upi"
}
```

### `POST /api/tools/record_partner_contribution`
Record partner capital contribution (manual top-up).

**Required**: partner_id, amount_paise, occurred_at_iso, source  
**RBAC**: Admin/Manager can record for any partner; Partner can only record for themselves

```json
{
  "partner_id": "uuid",
  "amount_paise": 1000000,
  "occurred_at_iso": "2026-03-12T10:00:00+05:30",
  "source": "topup",
  "notes": "Additional capital"
}
```

### `POST /api/tools/record_expense_or_deposit`
Record expenses or deposits (unrelated to loans).

**Required**: type, direction, amount_paise, occurred_at_iso  
**Roles**: admin, manager

```json
{
  "type": "expense",
  "direction": "out",
  "amount_paise": 50000,
  "occurred_at_iso": "2026-03-12T15:00:00+05:30",
  "notes": "Office rent"
}
```

### `POST /api/tools/compute_daily_report`
Compute daily totals and cash box balance.

**Required**: date_iso  
**Roles**: All authenticated users

```json
{
  "date_iso": "2026-03-12",
  "include_details": true
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "date": "2026-03-12",
    "spent_today_paise": 500000,
    "came_in_today_paise": 250000,
    "cash_box_paise": 19750000,
    "loan_stats": {
      "active": 3,
      "closed": 0,
      "overdue": 0
    },
    "notes": []
  }
}
```

### `POST /api/tools/notify_partners`
Send daily WhatsApp report to all partners.

**Required**: channel, message, date_iso  
**Roles**: admin, manager

```json
{
  "channel": "whatsapp",
  "message": "CoFinance | Daily Summary – 2026-03-12\n\nSpent Today (Out): ₹5,000\nCame In Today (In): ₹2,500\nCash Box (EOD): ₹19,75,000\n\nLoans: Active 3 | Closed 0 | Overdue 0",
  "date_iso": "2026-03-12"
}
```

## RBAC (Role-Based Access Control)

| Role | Can Create/Edit | Can View |
|------|---|---|
| **Admin** | All entities, tools, configs | Everything |
| **Manager** | Approvals, disbursements, expenses/deposits, partner contributions (any) | Everything |
| **Partner** | Own contributions & profile | Dashboards, reports, own ledger |
| **Officer** | Customers, loan approvals, repayments | Dashboards, assigned customers/loans |
| **Viewer** | — | Dashboards & reports only |

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login (JWT) *[to be implemented]*
- `POST /api/auth/register` - Register (admin only) *[to be implemented]*

### Customers
- `GET /api/customers` - List customers
- `GET /api/customers/:id` - Get customer details

### Loans
- `GET /api/loans` - List loans with status
- `GET /api/loans/:id` - Get loan details

### Transactions
- `GET /api/transactions` - List all transactions
- `GET /api/transactions/summary/cashbox` - Get cash box balance

### Partners
- `GET /api/partners` - List partners
- `GET /api/partners/:id` - Get partner details + contribution history

### Reports
- `GET /api/reports/audit` - Audit log

## Money Handling

**Always use integer paise (1 INR = 100 paise)**

```javascript
// Correct
const principalPaise = 500000; // ₹5,000

// Wrong
const principal = 5000; // Don't use rupees directly
```

## Timezone

All operations use **Asia/Kolkata** timezone with timezone-aware timestamps.

```javascript
// Database timestamps are TIMESTAMP WITH TIME ZONE
// Always use ISO-8601 format with +05:30 offset
"2026-03-12T14:00:00+05:30"
```

## Running Tasks

```bash
# Build
npm run build

# Development (watch + hot reload)
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint

# Database migration
npm run migrate

# Rollback database
npm run migrate rollback

# Seed database
npm run seed
```

## Environment Variables

See `.env.example` for complete list:

- `DATABASE_URL` - PostgreSQL connection string
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` - Database config
- `PORT` - Server port (default: 3000)
- `JWT_SECRET` - JWT signing key
- `TWILIO_*` - WhatsApp integration
- `CORS_ORIGIN` - Allowed origins
- `TZ` - Timezone (default: Asia/Kolkata)

## Demo Credentials

After seeding:
- **Admin**: admin@cofinance.local / demo_password_123
- **Manager**: manager1@cofinance.local / demo_password_123
- **Officer**: officer@cofinance.local / demo_password_123
- **Partner**: user0@cofinance.local / demo_password_123

## Production Checklist

- [ ] Set strong JWT_SECRET
- [ ] Configure PostgreSQL for production
- [ ] Enable HTTPS
- [ ] Set CORS_ORIGIN appropriately
- [ ] Configure WhatsApp API credentials
- [ ] Enable database backups
- [ ] Set up monitoring/logging
- [ ] Remove demo data before deploy
- [ ] Enable rate limiting
- [ ] Keep dependencies updated

## Troubleshooting

### Database connection failed
- Verify PostgreSQL is running
- Check .env DATABASE_URL
- Ensure user has permissions to create tables

### Migration errors
- Run `npm run migrate rollback` to reset
- Check schema.ts for syntax errors
- Verify timezone setting: `SET timezone TO 'Asia/Kolkata';`

### Port already in use
- Change PORT in .env
- Or kill existing process: `lsof -ti:3000 | xargs kill -9`

## Architecture Notes

- **pg-promise**: Efficient connection pooling
- **Express middleware**: Helmet, CORS, Morgan
- **RBAC**: Server-side role validation on every tool call
- **Audit logging**: Every state change is logged with actor and timestamp
- **Transaction isolation**: Financial operations use database transactions
- **Money precision**: All amounts stored as BIGINT paise to avoid float errors

## Next Steps

1. Implement authentication endpoints (login/register)
2. Add WhatsApp integration with Twilio
3. Build React Native mobile app
4. Add CSV/PDF export for reports
5. Implement partner statements
6. Add overdue loan reminders
7. Multi-branch support

## Support

For issues or questions, see docs/SPECIFICATION.md for full specification.
