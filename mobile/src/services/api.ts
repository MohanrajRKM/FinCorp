// API service for backend communication
import axios, { AxiosInstance } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

class ApiService {
  private api: AxiosInstance;
  private baseURL: string;

  constructor(baseURL: string = 'http://localhost:3000/api') {
    this.baseURL = baseURL;
    this.api = axios.create({
      baseURL,
      timeout: 10000,
    });

    // Add JWT token to all requests
    this.api.interceptors.request.use(async (config) => {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });
  }

  // Tool endpoints
  async addCustomer(data: {
    name: string;
    phone: string;
    alt_phone?: string;
    aadhaar_no?: string;
    address?: string;
    photo_url?: string;
  }) {
    return this.api.post('/tools/add_customer', data);
  }

  async createLoan(data: {
    customer_id: string;
    principal_paise: number;
    interest_rate_bps: number;
    term_days: number;
    notes?: string;
  }) {
    return this.api.post('/tools/create_loan', data);
  }

  async approveLoan(data: {
    loan_id: string;
    disbursed_at_iso: string;
    method?: 'cash' | 'upi' | 'bank';
  }) {
    return this.api.post('/tools/approve_and_disburse_loan', data);
  }

  async recordRepayment(data: {
    loan_id: string;
    amount_paise: number;
    received_at_iso: string;
    method: 'cash' | 'upi' | 'bank';
  }) {
    return this.api.post('/tools/record_repayment', data);
  }

  async recordPartnerContribution(data: {
    partner_id: string;
    amount_paise: number;
    occurred_at_iso: string;
    source: 'initial' | 'topup' | 'adjustment';
    notes?: string;
  }) {
    return this.api.post('/tools/record_partner_contribution', data);
  }

  async computeDailyReport(dateIso: string) {
    return this.api.post('/tools/compute_daily_report', {
      date_iso: dateIso,
      include_details: true,
    });
  }

  async notifyPartners(data: {
    channel: 'whatsapp';
    message: string;
    date_iso: string;
  }) {
    return this.api.post('/tools/notify_partners', data);
  }

  // Query endpoints
  async getCustomers() {
    return this.api.get('/customers');
  }

  async getLoans() {
    return this.api.get('/loans');
  }

  async getTransactions() {
    return this.api.get('/transactions');
  }

  async getCashBox() {
    return this.api.get('/transactions/summary/cashbox');
  }

  async getPartners() {
    return this.api.get('/partners');
  }

  async getPartner(id: string) {
    return this.api.get(`/partners/${id}`);
  }

  async getAuditLog() {
    return this.api.get('/reports/audit');
  }
}

export const apiService = new ApiService();
