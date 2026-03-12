<!-- CoFinance Ops Mobile App -->

This folder contains the React Native mobile app for CoFinance Ops Agent.

## Status

**Structure**: Complete  
**Implementation**: In Progress

## Getting Started

The mobile app structure is prepared with:
- Navigation setup (bottom tabs + stack navigator)
- Zustand state management (auth, dashboard)
- API service for backend communication
- Utility functions (INR formatting, date handling)
- Type definitions

## Quick Start

```bash
cd mobile
npm install
npm start
```

This will start Expo development metro bundler. Choose:
- `i` for iOS simulator
- `a` for Android emulator
- `w` for web preview

## Project Structure

```
mobile/
├── src/
│   ├── components/    # Reusable React components
│   ├── screens/       # Full-screen components
│   ├── services/      # API client, external services
│   ├── types/         # TypeScript type definitions
│   └── utils/         # Formatting, state management, helpers
├── App.tsx            # Root application component
├── index.js           # Expo entry point
├── package.json       # Dependencies
└── tsconfig.json      # TypeScript config
```

## Screens to Implement

### 1. **Dashboard**
- Show daily summary: Spent Today, Came In Today, Cash Box
- Display loan statistics: Active, Closed, Overdue
- Refresh button to update report
- Button: "Send WhatsApp to Partners" (Manager only)

### 2. **Customers**
- List all customers
- Add new customer
- Customer details with phone, aadhaar, address

### 3. **Loans**
- List loans by status (Pending, Disbursed, Closed)
- Create new loan for customer
- Approve & disburse loan
- Record repayments

### 4. **Partner Top-up**
- Partner contribution form
- Select partner (dropdown)
- Input amount (₹)
- Notes (optional)
- Submit → calls `record_partner_contribution`

### 5. **Settings**
- User profile (role, name, email)
- Logout
- Language toggle (EN/Tamil)

## State Management

### useAuthStore
```typescript
{
  user: User | null,
  token: string | null,
  isLoading: boolean,
  login: (token, user) => void,
  logout: () => void,
  loadFromStorage: () => void,
}
```

### useDashboardStore
```typescript
{
  spentToday: number,
  cameInToday: number,
  cashBox: number,
  loanStats: { active, closed, overdue },
  lastUpdated: string | null,
  updateReport: (data) => void,
}
```

## API Service

The `apiService` provides methods for all backend tools:

```typescript
// Tool endpoints
apiService.addCustomer(data)
apiService.createLoan(data)
apiService.approveLoan(data)
apiService.recordRepayment(data)
apiService.recordPartnerContribution(data)
apiService.computeDailyReport(dateIso)
apiService.notifyPartners(data)

// Query endpoints
apiService.getCustomers()
apiService.getLoans()
apiService.getTransactions()
apiService.getCashBox()
apiService.getPartners()
apiService.getAuditLog()
```

## INR Formatting

```typescript
import { formatINR, paiseFromINR } from '@/utils/formatting';

// Paise to INR display
formatINR(500000)  // "₹5,000"

// INR to paise
paiseFromINR(5000)  // 500000
```

## i18n

Use language toggle to switch between English and Tamil:
- Labels: Translated strings
- Numbers/Currency: Always English-India format (₹2,00,000)

## Dependencies

- **react-native**: Core framework
- **expo**: Development & deployment
- **react-navigation**: Navigation
- **axios**: API client
- **zustand**: Lightweight state management
- **async-storage**: Persist auth token & user

## Next Steps

1. Implement dashboard screen with daily report display
2. Create customer management screens
3. Build loan workflow screens
4. Add partner contribution form
5. Implement login/authentication
6. Add error handling & loading states
7. Style with consistent theme (green: #2E7D32)
9. Add unit tests
10. Build & deploy via Expo

## Development Tips

- Use TypeScript for type safety
- Reference backend API docs: https://localhost:3000
- Test with mock data first
- Use console logs with AsyncStorage for debugging
- Check Expo documentation for platform-specific issues

## Build & Deploy

```bash
# Web preview
npm run web

# Android APK
expo export --platform android

# iOS IPA
expo build --platform ios
```

---

For backend setup, see [backend/README.md](../backend/README.md)
