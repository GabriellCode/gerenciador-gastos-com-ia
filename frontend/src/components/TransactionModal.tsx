import { useEffect, useState } from 'react';
import { Loader2, Sparkles, Wand2, X } from 'lucide-react';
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
      setParseFeedback(
        parsed.usedGemini
          ? 'Preenchido automaticamente pelo Google Gemini!'
          : 'Preenchido automaticamente pelo motor inteligente!'
      );
    } catch (err) {
      setError('Não foi possível interpretar o texto. Preencha manualmente abaixo.');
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
    } catch (err) {
      setError('Erro ao salvar lançamento. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80">
          <div>
            <h2 className="text-lg font-bold text-white">
              {editing ? 'Editar Lançamento' : 'Novo Lançamento'}
            </h2>
            <p className="text-xs text-slate-400">
              Use o preenchimento mágico com Gemini ou informe manualmente
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {!editing && (
            <div className="rounded-xl bg-gradient-to-br from-violet-500/15 via-indigo-500/10 to-emerald-500/10 border border-violet-500/30 p-3.5">
              <label className="text-xs font-semibold text-violet-200 flex items-center gap-1.5 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                Entrada Inteligente com Gemini IA
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={smartText}
                  onChange={(e) => setSmartText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSmartParse())}
                  placeholder="Ex: Jantar no restaurante 128,50 no cartão de crédito"
                  className="flex-1 rounded-xl bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
                />
                <button
                  type="button"
                  onClick={handleSmartParse}
                  disabled={parsing || !smartText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-semibold text-white transition shrink-0"
                >
                  {parsing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  Interpretar
                </button>
              </div>
              {parseFeedback && (
                <p className="text-xs text-emerald-300 mt-2">{parseFeedback}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setType('EXPENSE');
                  if (!EXPENSE_CATEGORIES.includes(category as any)) setCategory('Alimentação');
                }}
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  type === 'EXPENSE'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'text-slate-400 hover:text-slate-200'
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
                className={`py-2 rounded-lg text-sm font-semibold transition ${
                  type === 'INCOME'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Receita
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Descrição</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Supermercado, Salário, Uber..."
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0,00"
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Data</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Forma de Pagamento</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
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
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Observações (opcional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detalhes adicionais"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 accent-emerald-500"
              />
              <span className="text-xs text-slate-300">Lançamento recorrente mensal</span>
            </label>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editing ? 'Salvar Alterações' : 'Adicionar Lançamento'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
