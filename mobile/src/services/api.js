import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Base URL - Change based on environment
const API_BASE_URL = __DEV__ 
  ? 'http://10.0.2.2:5000/api'  // Android Emulator
  : 'https://pbst.example.com/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired, logout user
      await AsyncStorage.multiRemove(['auth_token', 'user_data']);
      // Navigate to login screen (handle in components)
    }
    return Promise.reject(error);
  }
);

// Authentication APIs
export const authAPI = {
  login: (credentials) => 
    apiClient.post('/auth/login', credentials),
  
  logout: () => 
    apiClient.post('/auth/logout'),
  
  refreshToken: () => 
    apiClient.post('/auth/refresh'),
  
  biometricLogin: (biometricData) =>
    apiClient.post('/auth/biometric', biometricData),
};

// Dashboard APIs
export const dashboardAPI = {
  getOverview: () => 
    apiClient.get('/dashboard/overview'),
  
  getBalances: () => 
    apiClient.get('/accounts/balances'),
  
  getRecentTransactions: (limit = 10) =>
    apiClient.get(`/transactions/recent?limit=${limit}`),
};

// Transaction APIs
export const transactionAPI = {
  getAll: (params) =>
    apiClient.get('/transactions', { params }),
  
  getById: (id) =>
    apiClient.get(`/transactions/${id}`),
  
  create: (data) =>
    apiClient.post('/transactions/create', data),
  
  getHistory: (accountId, params) =>
    apiClient.get(`/accounts/${accountId}/transactions`, { params }),
};

// Inter-Bank Settlement APIs
export const interbankAPI = {
  getSettlements: () =>
    apiClient.get('/interbank/settlements'),
  
  initiateSettlement: (data) =>
    apiClient.post('/interbank/settlements/initiate', data),
  
  getSettlementDetails: (id) =>
    apiClient.get(`/interbank/settlements/${id}`),
  
  acceptSettlement: (id) =>
    apiClient.post(`/interbank/settlements/${id}/accept`),
  
  getConnectedBanks: () =>
    apiClient.get('/interbank/banks'),
};

// CBDC APIs
export const cbdcAPI = {
  getTransactions: () =>
    apiClient.get('/cbdc/transactions'),
  
  acceptCBDC: (data) =>
    apiClient.post('/cbdc/accept', data),
  
  disburseCBDC: (data) =>
    apiClient.post('/cbdc/disburse', data),
  
  convertPBSTtoCBDC: (data) =>
    apiClient.post('/cbdc/convert/pbst-to-cbdc', data),
  
  convertCBDCtoPBST: (data) =>
    apiClient.post('/cbdc/convert/cbdc-to-pbst', data),
  
  getBalance: () =>
    apiClient.get('/cbdc/balance'),
};

// Loan APIs
export const loanAPI = {
  getLoans: () =>
    apiClient.get('/loans'),
  
  getLoanDetails: (id) =>
    apiClient.get(`/loans/${id}`),
  
  createLoan: (data) =>
    apiClient.post('/loans/create', data),
  
  getEligibility: (customerId) =>
    apiClient.get(`/loans/eligibility/${customerId}`),
  
  getRepaymentSchedule: (loanId) =>
    apiClient.get(`/loans/${loanId}/schedule`),
  
  makePayment: (loanId, data) =>
    apiClient.post(`/loans/${loanId}/payment`, data),
};

// Collateral APIs
export const collateralAPI = {
  getCollaterals: () =>
    apiClient.get('/collateral/list'),
  
  registerCollateral: (data) =>
    apiClient.post('/collateral/register', data),
  
  getDetails: (id) =>
    apiClient.get(`/collateral/${id}`),
  
  uploadDocument: (id, formData) =>
    apiClient.post(`/collateral/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// KYC APIs
export const kycAPI = {
  getStatus: (customerId) =>
    apiClient.get(`/kyc/status/${customerId}`),
  
  submitKYC: (data) =>
    apiClient.post('/kyc/submit', data),
  
  uploadDocument: (formData) =>
    apiClient.post('/kyc/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Analytics APIs
export const analyticsAPI = {
  getDashboard: (params) =>
    apiClient.get('/analytics/dashboard', { params }),
  
  getTransactionTrends: (params) =>
    apiClient.get('/analytics/transactions/trends', { params }),
  
  getLoanPerformance: () =>
    apiClient.get('/analytics/loans/performance'),
  
  getRevenueDistribution: () =>
    apiClient.get('/analytics/revenue/distribution'),
};

// Notification APIs
export const notificationAPI = {
  getAll: (params) =>
    apiClient.get('/notifications', { params }),
  
  markAsRead: (id) =>
    apiClient.put(`/notifications/${id}/read`),
  
  markAllAsRead: () =>
    apiClient.put('/notifications/read-all'),
  
  getUnreadCount: () =>
    apiClient.get('/notifications/unread/count'),
};

// Settings APIs
export const settingsAPI = {
  getProfile: () =>
    apiClient.get('/settings/profile'),
  
  updateProfile: (data) =>
    apiClient.put('/settings/profile', data),
  
  changePassword: (data) =>
    apiClient.post('/settings/password/change', data),
  
  enableBiometric: (data) =>
    apiClient.post('/settings/biometric/enable', data),
  
  disableBiometric: () =>
    apiClient.post('/settings/biometric/disable'),
  
  getPreferences: () =>
    apiClient.get('/settings/preferences'),
  
  updatePreferences: (data) =>
    apiClient.put('/settings/preferences', data),
};

// Health Check API
export const healthAPI = {
  check: () =>
    apiClient.get('/health'),
};

export default apiClient;
