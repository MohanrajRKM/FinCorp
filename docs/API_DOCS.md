# API Documentation - Auto-generated

This file documents all API endpoints for the CoFinance Ops Agent.

**Auto-generated from backend/src/routes**

## Base URL
```
http://localhost:3000/api
```

## Authentication
All endpoints require JWT bearer token:
```
Authorization: Bearer <jwt_token>
```

## Tools Endpoints

### POST /tools/add_customer
Create a new customer.

**Roles**: admin, manager, officer

**Request**:
```json
{
  "name": "string (required)",
  "phone": "string (required)",
  "alt_phone": "string (optional)",
  "aadhaar_no": "string (optional)",
  "address": "string (optional)",
  "photo_url": "string (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "string",
    "phone": "string"
  }
}
```

---

### POST /tools/create_loan
Create a new loan.

**Roles**: admin, manager, officer

**Request**:
```json
{
  "customer_id": "uuid (required)",
  "principal_paise": "integer (required, > 0)",
  "interest_rate_bps": "integer (required, >= 0)",
  "term_days": "integer (required, > 0)",
  "notes": "string (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "customerId": "uuid",
    "principal_paise": 500000,
    "status": "pending"
  }
}
```

---

### POST /tools/approve_and_disburse_loan
Approve and disburse a loan.

**Roles**: admin, manager

**Request**:
```json
{
  "loan_id": "uuid (required)",
  "disbursed_at_iso": "string (required, ISO-8601)",
  "method": "string (optional, enum: cash|upi|bank, default: cash)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "loanId": "uuid",
    "status": "disbursed",
    "amountDisbursed": 500000
  }
}
```

---

### POST /tools/record_repayment
Record a loan repayment.

**Roles**: admin, manager, officer

**Request**:
```json
{
  "loan_id": "uuid (required)",
  "amount_paise": "integer (required, > 0)",
  "received_at_iso": "string (required)",
  "method": "string (required, enum: cash|upi|bank)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "repaymentId": "uuid",
    "loanId": "uuid",
    "amount_paise": 250000,
    "status": "recorded"
  }
}
```

---

### POST /tools/record_partner_contribution
Record partner capital contribution.

**Roles**: admin, manager, or partner (self only)

**Request**:
```json
{
  "partner_id": "uuid (required)",
  "amount_paise": "integer (required, > 0)",
  "occurred_at_iso": "string (required)",
  "source": "string (required, enum: initial|topup|adjustment)",
  "notes": "string (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "contributionId": "uuid",
    "partner_id": "uuid",
    "amount_paise": 1000000,
    "source": "topup"
  }
}
```

---

### POST /tools/record_expense_or_deposit
Record expense or deposit.

**Roles**: admin, manager

**Request**:
```json
{
  "type": "string (required, enum: expense|deposit|withdrawal|adjustment)",
  "direction": "string (required, enum: in|out)",
  "amount_paise": "integer (required, > 0)",
  "occurred_at_iso": "string (required)",
  "notes": "string (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "transactionId": "uuid",
    "type": "expense",
    "direction": "out",
    "amount_paise": 50000
  }
}
```

---

### POST /tools/compute_daily_report
Compute daily report.

**Roles**: All authenticated users

**Request**:
```json
{
  "date_iso": "string (required, YYYY-MM-DD)",
  "include_details": "boolean (optional, default: true)"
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
    "cash_box_paise": 1950000,
    "loan_stats": {
      "active": 3,
      "closed": 0,
      "overdue": 0
    },
    "notes": []
  }
}
```

---

### POST /tools/notify_partners
Send WhatsApp notification to partners.

**Roles**: admin, manager

**Request**:
```json
{
  "channel": "string (required, enum: whatsapp)",
  "message": "string (required, message body)",
  "date_iso": "string (required)",
  "attachments": "array[string] (optional)"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "channel": "whatsapp",
    "messageId": "uuid",
    "recipientCount": 10,
    "status": "sent",
    "dateTime": "2026-03-12T15:30:00+05:30"
  }
}
```

---

## Query Endpoints

### GET /customers
List all customers.

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "string",
      "phone": "string",
      "alt_phone": "string",
      "aadhaar_no": "string",
      "address": "string",
      "photo_url": "string",
      "created_at": "string (ISO-8601)"
    }
  ]
}
```

---

### GET /customers/:id
Get customer by ID.

---

### GET /loans
List all loans.

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "customer_id": "uuid",
      "customer_name": "string",
      "principal_paise": 500000,
      "interest_rate_bps": 1200,
      "term_days": 90,
      "status": "enum: pending|approved|disbursed|closed|defaulted",
      "disbursed_at": "string (ISO-8601, optional)",
      "created_at": "string (ISO-8601)"
    }
  ]
}
```

---

### GET /loans/:id
Get loan by ID.

---

### GET /repayments
List all loan repayments.

---

### GET /partners
List all partners.

---

### GET /partners/:id
Get partner by ID with contribution history.

**Response**:
```json
{
  "data": {
    "id": "uuid",
    "name": "string",
    "phone": "string",
    "email": "string",
    "share_ratio": 0.10,
    "status": "active",
    "created_at": "string",
    "contributions": [
      {
        "id": "uuid",
        "amount_paise": 20000000,
        "occurred_at": "string",
        "source": "initial|topup|adjustment",
        "notes": "string"
      }
    ]
  }
}
```

---

### GET /transactions
List all transactions.

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "type": "enum: partner_contribution|disbursement|repayment|deposit|...",
      "direction": "in|out",
      "amount_paise": 500000,
      "reference_type": "string (optional)",
      "reference_id": "uuid (optional)",
      "created_at": "string (ISO-8601)",
      "notes": "string (optional)"
    }
  ]
}
```

---

### GET /transactions/summary/cashbox
Get cash box summary.

**Response**:
```json
{
  "data": {
    "cash_box_paise": 1950000
  }
}
```

---

### GET /reports/audit
Get audit log.

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "action": "string",
      "target_type": "string",
      "target_id": "uuid",
      "payload_json": {},
      "actor_user_id": "uuid",
      "created_at": "string"
    }
  ]
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Missing required fields: name, phone"
}
```

### 401 Unauthorized
```json
{
  "error": "Missing authorization token"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden",
  "message": "Tool 'approve_and_disburse_loan' requires one of: admin, manager. You have: officer"
}
```

### 404 Not Found
```json
{
  "error": "Customer not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Database connection failed"
}
```

---

## Rate Limiting (Future)

Will implement rate limiting:
- 100 requests/minute per IP
- 1000 requests/minute per authenticated user
- Tool endpoints: 10 requests/minute per user

---

**Generated**: March 12, 2026
