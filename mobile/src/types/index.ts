// Type definitions
export interface Customer {
  id: string;
  name: string;
  phone: string;
  alt_phone?: string;
  aadhaar_no?: string;
  address?: string;
  photo_url?: string;
  created_at: string;
}

export interface Loan {
  id: string;
  customer_id: string;
  customer_name: string;
  principal_paise: number;
  interest_rate_bps: number;
  term_days: number;
  status: 'pending' | 'approved' | 'disbursed' | 'closed' | 'defaulted';
  disbursed_at?: string;
  created_at: string;
}

export interface LoanRepayment {
  id: string;
  loan_id: string;
  customer_name: string;
  amount_paise: number;
  method: 'cash' | 'upi' | 'bank';
  received_at: string;
}

export interface Partner {
  id: string;
  name: string;
  phone: string;
  email: string;
  share_ratio: number;
  status: string;
  created_at: string;
}

export interface PartnerContribution {
  id: string;
  partner_id: string;
  amount_paise: number;
  occurred_at: string;
  source: 'initial' | 'topup' | 'adjustment';
  notes?: string;
}

export interface Transaction {
  id: string;
  type: 'partner_contribution' | 'disbursement' | 'repayment' | 'deposit' | 'withdrawal' | 'expense' | 'adjustment';
  direction: 'in' | 'out';
  amount_paise: number;
  reference_type?: string;
  reference_id?: string;
  created_at: string;
  notes?: string;
}

export interface DailyReport {
  date: string;
  spent_today_paise: number;
  came_in_today_paise: number;
  cash_box_paise: number;
  loan_stats: {
    active: number;
    closed: number;
    overdue: number;
  };
  notes: string[];
}
