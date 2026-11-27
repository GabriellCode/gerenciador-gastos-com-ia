import type { PaymentMethod } from '../types/finance';

export const formatBRL = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(value ?? 0);

export const formatCompactBRL = (value: number): string => {
  if (Math.abs(value) >= 1000) {
    return `R$ ${(value / 1000).toFixed(1).replace('.', ',')}k`;
  }
  return `R$ ${Math.round(value)}`;
};

export const formatDateBR = (isoDate: string): string => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

export const formatMonthLabel = (ym: string): string => {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  const raw = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
};

export const EXPENSE_CATEGORIES = [
  'Alimentação',
  'Moradia',
  'Transporte',
  'Lazer',
  'Saúde',
  'Educação',
  'Assinaturas',
  'Compras',
  'Outros',
] as const;

export const INCOME_CATEGORIES = [
  'Salário',
  'Freelance',
  'Investimentos',
  'Outros',
] as const;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  CARTAO_CREDITO: 'Cartão de Crédito',
  CARTAO_DEBITO: 'Cartão de Débito',
  BOLETO: 'Boleto',
  TRANSFERENCIA: 'Transferência',
  DINHEIRO: 'Dinheiro',
};

export const CATEGORY_COLORS: Record<string, string> = {
  Moradia: '#6366f1',
  Alimentação: '#10b981',
  Transporte: '#06b6d4',
  Lazer: '#f59e0b',
  Saúde: '#ec4899',
  Educação: '#8b5cf6',
  Assinaturas: '#f97316',
  Compras: '#f43f5e',
  Salário: '#22c55e',
  Freelance: '#14b8a6',
  Investimentos: '#3b82f6',
  Outros: '#64748b',
};

export const getCategoryColor = (category: string): string =>
  CATEGORY_COLORS[category] ?? '#64748b';
