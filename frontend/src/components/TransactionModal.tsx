import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { PaymentMethod, Transaction, TransactionType } from '../types/finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_LABELS,
} from '../utils/format';
import { api } from '../services/api';

interface Props {
  open: boolean;
  editing: Transaction | null;
  onClose: () => void;
  onSaved: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export function TransactionModal({ open, editing, onClose, onSaved }: Props) {
  const [smartText, setSmartText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [category, setCategory] = useState<string>('Alimentação');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [date, setDate] = useState(todayIso());
  const [recurring, setRecurring] = useState(false);
  const [aiCategorized, setAiCategorized] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setParseFeedback(null);
    setSmartText('');
    if (editing) {
      setDescription(editing.description);
      setAmount(String(editing.amount));
      setType(editing.type);
      setCategory(editing.category);
      setPaymentMethod(editing.paymentMethod);
      setDate(editing.date);
      setRecurring(editing.recurring);
      setAiCategorized(Boolean(editing.aiCategorized));
      setNotes(editing.notes ?? '');
    } else {
      setDescription('');
      setAmount('');
      setType('EXPENSE');
      setCategory('Alimentação');
      setPaymentMethod('PIX');
      setDate(todayIso());
      setRecurring(false);
      setAiCategorized(false);
      setNotes('');
    }
  }, [open, editing]);

  if (!open) return null;

  const categories = type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleSmartParse = async () => {
    if (!smartText.trim()) return;
    setParsing(true);
    setError(null);
    setParseFeedback(null);
    try {
      const parsed = await api.smartParse(smartText.trim());
      setDescription(parsed.description);
      setAmount(String(parsed.amount));
      setType(parsed.type);
      setCategory(parsed.category);
      setPaymentMethod(parsed.paymentMethod);
      setDate(parsed.date);
      setRecurring(parsed.recurring);
      setAiCategorized(true);
      setNotes(parsed.notes || '');
      setParseFeedback('Campos preenchidos. Revise antes de salvar.');
    } catch {
      setError('Não foi possível interpretar o texto. Preencha os campos abaixo.');
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!description.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Informe uma descrição e um valor maior que zero.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload: Transaction = {
        description: description.trim(),
        amount: numericAmount,
        type,
        category,
        paymentMethod,
        date,
        recurring,
        aiCategorized,
        notes: notes.trim() || undefined,
      };
      if (editing?.id) {
        await api.updateTransaction(editing.id, payload);
      } else {
        await api.createTransaction(payload);
      }
      onSaved();
      onClose();
    } catch {
      setError('Erro ao salvar lançamento. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/40 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg rounded-xl bg-white border border-[#E2E2DC] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECECE8]">
          <div>
            <h2 className="text-base font-semibold text-[#111315]">
              {editing ? 'Editar lançamento' : 'Novo lançamento'}
            </h2>
            <p className="text-xs text-[#6B7078] mt-0.5">
              Registre uma entrada ou saída na sua conta
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7078] hover:text-[#111315] hover:bg-[#F2F2EE] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!editing && (
            <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] p-3.5">
              <label className="text-xs font-medium text-[#111315] block mb-1.5">
                Preenchimento rápido por frase
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={smartText}
                  onChange={(e) => setSmartText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSmartParse())}
                  placeholder="Ex.: Almoço no centro 48,90 no pix"
                  className="flex-1 rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] placeholder:text-[#9A9FA6] focus:outline-none focus:border-[#111315]"
                />
                <button
                  type="button"
                  onClick={handleSmartParse}
                  disabled={parsing || !smartText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#EFEFEB] border border-[#DCDCD6] disabled:opacity-50 text-xs font-semibold text-[#111315] transition shrink-0 cursor-pointer"
                >
                  {parsing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Preencher
                </button>
              </div>
              {parseFeedback && (
                <p className="text-xs text-[#157F4B] mt-2">{parseFeedback}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F2F2EE] border border-[#E6E6E2]">
              <button
                type="button"
                onClick={() => {
                  setType('EXPENSE');
                  if (!EXPENSE_CATEGORIES.includes(category as any)) setCategory('Alimentação');
                }}
                className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                  type === 'EXPENSE'
                    ? 'bg-white text-[#C83E3E] shadow-xs'
                    : 'text-[#6B7078] hover:text-[#111315]'
                }`}
              >
                Despesa
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('INCOME');
                  if (!INCOME_CATEGORIES.includes(category as any)) setCategory('Salário');
                }}
                className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                  type === 'INCOME'
                    ? 'bg-white text-[#157F4B] shadow-xs'
                    : 'text-[#6B7078] hover:text-[#111315]'
                }`}
              >
                Receita
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#42464D] mb-1.5">Descrição</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Supermercado, Salário, Uber"
                className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#42464D] mb-1.5">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] tabular-nums focus:outline-none focus:border-[#111315]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#42464D] mb-1.5">Data</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#42464D] mb-1.5">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#42464D] mb-1.5">Pagamento</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
                >
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((pm) => (
                    <option key={pm} value={pm}>
                      {PAYMENT_METHOD_LABELS[pm]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#42464D] mb-1.5">Observações (opcional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalhes adicionais"
                className="w-full rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-4 h-4 rounded border-[#DCDCD6] accent-[#111315]"
              />
              <span className="text-xs text-[#42464D]">Lançamento fixo mensal</span>
            </label>

            {error && (
              <p className="text-xs text-[#C83E3E] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECECE8]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#52565E] hover:bg-[#F2F2EE] transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111315] hover:bg-[#272B30] text-white font-semibold text-xs transition disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {editing ? 'Salvar alterações' : 'Salvar lançamento'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
