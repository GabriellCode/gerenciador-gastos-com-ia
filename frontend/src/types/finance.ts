export type TransactionType = 'INCOME' | 'EXPENSE';

export type PaymentMethod =
  | 'PIX'
  | 'CARTAO_CREDITO'
  | 'CARTAO_DEBITO'
  | 'BOLETO'
  | 'TRANSFERENCIA'
  | 'DINHEIRO';

export interface Transaction {
  id?: number;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  paymentMethod: PaymentMethod;
  date: string;
  recurring: boolean;
  aiCategorized?: boolean;
  notes?: string;
}

export interface MonthlySeriesPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
  budgetLimit: number;
  budgetUsagePercent: number;
  count: number;
}

export interface DailySpendingPoint {
  day: string;
  date: string;
  expense: number;
  income: number;
}

export interface PaymentBreakdown {
  method: PaymentMethod;
  label: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface BudgetStatus {
  id: number;
  category: string;
  monthlyLimit: number;
  spent: number;
  remaining: number;
  usagePercent: number;
  alertThresholdPercent: number;
  status: 'OK' | 'WARNING' | 'EXCEEDED';
}

export interface DashboardSummary {
  month: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRate: number;
  expenseChangePercent: number;
  incomeChangePercent: number;
  transactionCount: number;
  financialHealthScore: number;
  healthLabel: string;
  monthlySeries: MonthlySeriesPoint[];
  categoryBreakdown: CategoryBreakdown[];
  dailySpending: DailySpendingPoint[];
  paymentBreakdown: PaymentBreakdown[];
  budgetStatuses: BudgetStatus[];
}

export interface AiInsight {
  id: string;
  title: string;
  description: string;
  severity: 'POSITIVE' | 'INFO' | 'WARNING' | 'CRITICAL';
  category: string;
  potentialSavings: number;
}

export interface ForecastPoint {
  label: string;
  actualExpense: number | null;
  predictedExpense: number;
  isForecast: boolean;
}

export interface AiDiagnosisResponse {
  geminiActive: boolean;
  modelName: string;
  healthScore: number;
  executiveSummary: string;
  projectedNextMonthExpense: number;
  estimatedMonthlySavingsOpportunity: number;
  insights: AiInsight[];
  forecast: ForecastPoint[];
}

export interface AiChatResponse {
  reply: string;
  usedGemini: boolean;
  model: string;
  suggestedQuestions: string[];
}

export interface SmartParseResponse {
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  paymentMethod: PaymentMethod;
  date: string;
  recurring: boolean;
  notes: string;
  usedGemini: boolean;
  confidence: number;
}

export interface SystemStatusResponse {
  backendOnline: boolean;
  backendPort: number;
  backendUrl: string;
  javelitEnabled: boolean;
  javelitRunning: boolean;
  javelitPort: number;
  javelitUrl: string;
  geminiConfigured: boolean;
  geminiModel: string;
}
