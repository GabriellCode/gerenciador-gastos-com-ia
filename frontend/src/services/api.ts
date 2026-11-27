import type {
  AiChatResponse,
  AiDiagnosisResponse,
  BudgetStatus,
  DashboardSummary,
  SmartParseResponse,
  SystemStatusResponse,
  Transaction,
} from '../types/finance';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(errText || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getSystemStatus: () => request<SystemStatusResponse>('/system/status'),

  getMonths: () => request<string[]>('/analytics/months'),

  getSummary: (month?: string) =>
    request<DashboardSummary>(`/analytics/summary${month ? `?month=${encodeURIComponent(month)}` : ''}`),

  getTransactions: (params?: {
    month?: string;
    category?: string;
    type?: string;
    paymentMethod?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', params.month);
    if (params?.category) qs.set('category', params.category);
    if (params?.type) qs.set('type', params.type);
    if (params?.paymentMethod) qs.set('paymentMethod', params.paymentMethod);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Transaction[]>(`/transactions${suffix}`);
  },

  createTransaction: (tx: Transaction) =>
    request<Transaction>('/transactions', {
      method: 'POST',
      body: JSON.stringify(tx),
    }),

  updateTransaction: (id: number, tx: Transaction) =>
    request<Transaction>(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(tx),
    }),

  deleteTransaction: (id: number) =>
    request<void>(`/transactions/${id}`, { method: 'DELETE' }),

  getBudgets: (month?: string) =>
    request<BudgetStatus[]>(`/budgets${month ? `?month=${encodeURIComponent(month)}` : ''}`),

  updateBudget: (category: string, monthlyLimit: number, alertThresholdPercent = 80) =>
    request('/budgets', {
      method: 'PUT',
      body: JSON.stringify({ category, monthlyLimit, alertThresholdPercent }),
    }),

  deleteBudget: (id: number) =>
    request<void>(`/budgets/${id}`, { method: 'DELETE' }),

  getAiDiagnosis: (month?: string, llm = true) =>
    request<AiDiagnosisResponse>(
      `/ai/diagnosis?llm=${llm}${month ? `&month=${encodeURIComponent(month)}` : ''}`
    ),

  chatWithAi: (message: string, month?: string) =>
    request<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, month }),
    }),

  smartParse: (text: string) =>
    request<SmartParseResponse>('/ai/smart-parse', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  getCsvExportUrl: (month?: string) =>
    `${BASE}/transactions/export/csv${month ? `?month=${encodeURIComponent(month)}` : ''}`,
};
