<!-- CoFinance Ops Agent - Custom Instructions -->

This workspace contains a full-stack lending pool management system.

## Project Structure
- **backend/**: Node.js + Express + PostgreSQL API server
- **mobile/**: React Native mobile app (prepared structure)
- **docs/**: Project documentation

## Development Guidelines

### Backend Setup
1. Navigate to `backend/` folder
2. Install dependencies: `npm install`
3. Set up PostgreSQL database (see backend/README.md)
4. Configure `.env` with database credentials
5. Run migrations: `npm run migrate`
6. Start server: `npm run dev`

### Key Features
- Customer & loan management
- Repayment tracking  
- Partner contribution ledger
- Precise cash tracking (integer paise)
- Daily WhatsApp reports
- Complete RBAC & audit logging
- Support for INR multi-user operations

### Database
PostgreSQL with UUID PKs, BIGINT for money (paise), timezone-aware timestamps (Asia/Kolkata).

### API Endpoints
All endpoints include role-based access control. See backend/API_DOCS.md for full reference.

### Contributing
- Follow existing code structure
- Add audit logs for all state changes
- Use transaction isolation for financial operations
- Validate money amounts as integer paise

## For more details
See backend/README.md and docs/SPECIFICATION.md
