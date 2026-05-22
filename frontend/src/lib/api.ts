import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => { accessToken = token; };
export const getAccessToken = () => accessToken;

const api: AxiosInstance = axios.create({ baseURL: API_URL, timeout: 30000, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = accessToken || (typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.accessToken);
          setAccessToken(data.accessToken);
          err.config.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(err.config);
        } catch {
          localStorage.clear();
          window.location.href = '/auth/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  loginProvider: (email: string, password: string) => api.post('/auth/provider/login', { email, password }),
  loginAdmin: (email: string, password: string) => api.post('/auth/admin/login', { email, password }),
  register: (data: any) => api.post('/auth/provider/register', data),
  sendOtp: (phone: string) => api.post('/auth/otp/send', { phone }),
  verifyOtp: (phone: string, otp: string) => api.post('/auth/otp/verify', { phone, otp }),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => api.post('/auth/reset-password', { token, password }),
  me: () => api.get('/auth/me'),
};

// ── Provider ──────────────────────────────────────────────────────────────────
export const providerApi = {
  getProfile: () => api.get('/providers/profile'),
  updateProfile: (data: any) => api.put('/providers/profile', data),
  updateTheme: (theme: any) => api.put('/providers/portal-theme', theme),
  getAll: (params?: any) => api.get('/providers', { params }),
  getOne: (id: string) => api.get(`/providers/${id}`),
  updateStatus: (id: string, status: string) => api.put(`/providers/${id}/status`, { status }),
  updateKyc: (id: string, data: any) => api.put(`/providers/${id}/kyc`, data),
};

// ── Routers ───────────────────────────────────────────────────────────────────
export const routerApi = {
  create: (data: any) => api.post('/routers', data),
  getAll: () => api.get('/routers'),
  getOne: (id: string) => api.get(`/routers/${id}`),
  update: (id: string, data: any) => api.put(`/routers/${id}`, data),
  delete: (id: string) => api.delete(`/routers/${id}`),
  testConnection: (id: string) => api.post(`/routers/${id}/test`),
  restart: (id: string) => api.post(`/routers/${id}/restart`),
  syncProfiles: (id: string, profiles: any[]) => api.post(`/routers/${id}/sync-profiles`, { profiles }),
  syncPlans: (id: string, plans: any[]) => api.post(`/routers/${id}/sync-profiles`, { profiles: plans }),
  whitelistClient: (id: string, data: any) => api.post(`/routers/${id}/whitelist`, data),
  removeWhitelist: (id: string, data: any) => api.post(`/routers/${id}/remove-whitelist`, data),
  disconnectUser: (id: string, username: string) => api.post(`/routers/${id}/disconnect-user`, { username }),
  getStats: (id: string) => api.get(`/routers/${id}/stats`),
};

// ── Plans ─────────────────────────────────────────────────────────────────────
export const plansApi = {
  create: (data: any) => api.post('/plans', data),
  getAll: () => api.get('/plans'),
  getOne: (id: string) => api.get(`/plans/${id}`),
  update: (id: string, data: any) => api.put(`/plans/${id}`, data),
  delete: (id: string) => api.delete(`/plans/${id}`),
  toggle: (id: string) => api.post(`/plans/${id}/toggle`),
};

// ── Sessions ──────────────────────────────────────────────────────────────────
export const sessionsApi = {
  getActive: (routerId?: string) => api.get('/sessions/active', { params: { routerId } }),
  getProviderSessions: (params?: any) => api.get('/sessions/provider', { params }),
  checkMac: (mac: string) => api.get(`/sessions/mac/${mac}`),
  terminate: (id: string) => api.delete(`/sessions/${id}`),
  updateAccounting: (id: string, data: any) => api.post(`/sessions/${id}/accounting`, data),
};

// ── Payments ──────────────────────────────────────────────────────────────────
export const paymentsApi = {
  initiate: (data: any) => api.post('/payments/mpesa/initiate', data),
  getStatus: (id: string) => api.get(`/payments/${id}/status`),
  getProviderPayments: (params?: any) => api.get('/payments/provider', { params }),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsApi = {
  providerOverview: () => api.get('/analytics/provider/overview'),
  adminOverview: () => api.get('/analytics/admin/overview'),
  routerAnalytics: (id: string) => api.get(`/analytics/router/${id}`),
};

// ── Vouchers ──────────────────────────────────────────────────────────────────
export const vouchersApi = {
  generate: (data: any) => api.post('/vouchers/generate', data),
  getAll: (params?: any) => api.get('/vouchers', { params }),
  getStats: () => api.get('/vouchers/stats'),
  redeem: (code: string, macAddress: string) => api.post('/vouchers/redeem', { code, macAddress }),
  deleteBatch: (batchName: string) => api.delete(`/vouchers/batch/${batchName}`),
};

// ── Wallet ────────────────────────────────────────────────────────────────────
export const walletApi = {
  getBalance: () => api.get('/wallet/balance'),
  getTransactions: (params?: any) => api.get('/wallet/transactions', { params }),
  getWithdrawals: (params?: any) => api.get('/wallet/withdrawals', { params }),
  requestWithdrawal: (data: any) => api.post('/wallet/withdraw', data),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsApi = {
  getAll: (params?: any) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/mark-all-read'),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getHealth: () => api.get('/admin/health'),
  getProviders: (params?: any) => api.get('/admin/providers', { params }),
  approveProvider: (id: string) => api.put(`/admin/providers/${id}/approve`),
  suspendProvider: (id: string, reason: string) => api.put(`/admin/providers/${id}/suspend`, { reason }),
  getPayments: (params?: any) => api.get('/admin/payments', { params }),
};

// ── Portal ────────────────────────────────────────────────────────────────────
export const portalApi = {
  getInfo: (routerId: string) => api.get(`/portal/info/${routerId}`),
  checkSession: (mac: string) => api.get('/portal/session/check', { params: { mac } }),
  pay: (data: any) => api.post('/portal/pay', data),
  redeemVoucher: (code: string, routerId: string, macAddress?: string) => api.post('/portal/voucher/redeem', { code, routerId, macAddress }),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersApi = {
  getAll: (params?: any) => api.get('/users', { params }),
  getOne: (id: string) => api.get(`/users/${id}`),
  ban: (id: string, reason: string) => api.put(`/users/${id}/ban`, { reason }),
  unban: (id: string) => api.put(`/users/${id}/unban`),
};

export default api;

// ── Password Reset ────────────────────────────────────────────────────────────
export const forgotPasswordApi = (email: string) => api.post('/auth/forgot-password', { email });
export const resetPasswordApi = (token: string, password: string) => api.post('/auth/reset-password', { token, password });

// ── Promo Codes ───────────────────────────────────────────────────────────────
export const promoApi = {
  create: (data: any) => api.post('/vouchers/generate', {
    planId: data.planId,
    count: data.count || 1,
    batchName: data.batchName || data.code,
    expiresAt: data.validUntil || null,
  }),
  getAll: (params?: any) => api.get('/vouchers', { params }),
  validate: (code: string) => api.post('/vouchers/redeem', { code, macAddress: 'preview' }),
  toggle: (id: string) => api.delete(`/vouchers/batch/${id}`),
  delete: (id: string) => api.delete(`/vouchers/batch/${id}`),
};

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadApi = {
  kyc: (files: File[]) => {
    const fd = new FormData();
    files.forEach(f => fd.append('files', f));
    return api.post('/upload/kyc', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  logo: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/upload/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};
