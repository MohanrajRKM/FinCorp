// State management with Zustand
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'manager' | 'partner' | 'officer' | 'viewer';
  partnerId?: string;
}

export interface AuthStore {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  isLoading: true,

  login: async (token: string, user: User) => {
    await AsyncStorage.setItem('authToken', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    set({ user, token });
  },

  logout: async () => {
    await AsyncStorage.removeItem('authToken');
    await AsyncStorage.removeItem('user');
    set({ user: null, token: null });
  },

  loadFromStorage: async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      const userStr = await AsyncStorage.getItem('user');
      if (token && userStr) {
        const user = JSON.parse(userStr);
        set({ user, token });
      }
    } finally {
      set({ isLoading: false });
    }
  },
}));

// Dashboard data store
export interface DashboardStore {
  spentToday: number;
  cameInToday: number;
  cashBox: number;
  loanStats: {
    active: number;
    closed: number;
    overdue: number;
  };
  lastUpdated: string | null;
  updateReport: (data: any) => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  spentToday: 0,
  cameInToday: 0,
  cashBox: 0,
  loanStats: { active: 0, closed: 0, overdue: 0 },
  lastUpdated: null,

  updateReport: (data) => {
    set({
      spentToday: data.spent_today_paise || 0,
      cameInToday: data.came_in_today_paise || 0,
      cashBox: data.cash_box_paise || 0,
      loanStats: data.loan_stats || { active: 0, closed: 0, overdue: 0 },
      lastUpdated: new Date().toISOString(),
    });
  },
}));
