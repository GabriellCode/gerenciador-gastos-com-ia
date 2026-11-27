import { useState } from 'react';
import { AlertTriangle, CheckCircle2, PiggyBank, Plus, Save, Sliders, Trash2 } from 'lucide-react';
import type { BudgetStatus, DashboardSummary } from '../types/finance';
import { EXPENSE_CATEGORIES, formatBRL, getCategoryColor } from '../utils/format';
import { api } from '../services/api';

interface Props {
  summary: DashboardSummary;
  onBudgetUpdated: () => void;
}

export function BudgetsView({ summary, onBudgetUpdated }: Props) {
  const [editingLimits, setEditingLimits] = useState<Record<string, string>>({});
  const [savingCat, setSavingCat] = useState<string | null>(null);
  const [cutPercent, setCutPercent] = useState(15);

  const [newCategory, setNewCategory] = useState<string>('Alimentação');
  const [newLimit, setNewLimit] = useState<string>('');
  const [creating, setCreating] = useState(false);

  const handleSave = async (b: BudgetStatus) => {
    const raw = editingLimits[b.category];
    const parsed = parseFloat((raw ?? String(b.monthlyLimit)).replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < 1) return;
    setSavingCat(b.category);
    try {
      await api.updateBudget(b.category, parsed, b.alertThresholdPercent);
      onBudgetUpdated();
    } finally {
      setSavingCat(null);
    }
  };

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newLimit.replace(',', '.'));
    if (!newCategory || Number.isNaN(parsed) || parsed < 1) return;
    setCreating(true);
    try {
      await api.updateBudget(newCategory, parsed, 80);
      setNewLimit('');
      onBudgetUpdated();
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteBudget = async (id: number) => {
    await api.deleteBudget(id);
    onBudgetUpdated();
  };

  const variableSavingsMonthly = summary.totalExpense * (cutPercent / 100);
  const variableSavingsYearly = variableSavingsMonthly * 12;

  return (
    <div className="space-y-6">
      {/* Add User's Own Category Budget */}
      <form
        onSubmit={handleCreateBudget}
        className="glass-panel rounded-2xl p-5 flex flex-wrap items-end gap-3 justify-between"
      >
        <div>
          <h3 className="text-base font-semibold text-white">Definir Orçamento por Categoria</h3>
          <p className="text-xs text-slate-400">
            Configure os limites mensais de acordo com a sua realidade financeira
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="number"
            step="10"
            min="1"
            required
            value={newLimit}
            onChange={(e) => setNewLimit(e.target.value)}
            placeholder="Limite mensal (R$)"
            className="w-44 rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
          />

          <button
            type="submit"
            disabled={creating || !newLimit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition"
          >
            <Plus className="w-4 h-4" />
            Salvar Meta
          </button>
        </div>
      </form>

      {/* Savings Simulator Banner */}
      <div className="glass-panel rounded-2xl p-6 bg-gradient-to-r from-emerald-500/10 via-slate-900/90 to-violet-500/10 border-emerald-500/20">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 uppercase tracking-wider">
              <PiggyBank className="w-4 h-4" />
              Simulador de Economia Inteligente
            </div>
            <h3 className="text-xl font-bold text-white">
              Quanto você acumularia cortando {cutPercent}% das despesas?
            </h3>
            <p className="text-sm text-slate-400">
              Arraste o controle para simular metas de redução mensal e visualizar o impacto anual com base nos seus gastos reais.
            </p>
            <div className="pt-2 flex items-center gap-4">
              <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
              <input
                type="range"
                min={5}
                max={40}
                step={1}
                value={cutPercent}
                onChange={(e) => setCutPercent(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <span className="text-sm font-bold text-emerald-300 tabular-nums w-12 text-right">
                {cutPercent}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-5 py-4">
              <span className="text-xs text-slate-400 block">Economia Mensal</span>
              <span className="text-2xl font-bold text-emerald-400 tabular-nums">
                {formatBRL(variableSavingsMonthly)}
              </span>
            </div>
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-5 py-4">
              <span className="text-xs text-slate-400 block">Projeção em 12 Meses</span>
              <span className="text-2xl font-bold text-violet-300 tabular-nums">
                {formatBRL(variableSavingsYearly)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      {summary.budgetStatuses.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">Nenhum orçamento cadastrado ainda</p>
          <p className="text-xs text-slate-400">
            Use o formulário acima para definir seus limites mensais por categoria e acompanhar o progresso em tempo real.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {summary.budgetStatuses.map((b) => {
            const val = editingLimits[b.category] ?? String(b.monthlyLimit);
            const barColor =
              b.status === 'EXCEEDED'
                ? '#f43f5e'
                : b.status === 'WARNING'
                ? '#f59e0b'
                : '#10b981';

            return (
              <div key={b.category} className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getCategoryColor(b.category) }}
                      />
                      <h4 className="font-semibold text-white">{b.category}</h4>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          b.status === 'EXCEEDED'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : b.status === 'WARNING'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {b.status === 'OK' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {b.status === 'EXCEEDED'
                          ? 'Excedido'
                          : b.status === 'WARNING'
                          ? 'Atenção'
                          : 'No limite'}
                      </span>
                      <button
                        onClick={() => handleDeleteBudget(b.id)}
                        title="Remover orçamento"
                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between text-sm mb-2">
                    <span className="font-bold text-white tabular-nums">
                      {formatBRL(b.spent)}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      de {formatBRL(b.monthlyLimit)} ({b.usagePercent.toFixed(0)}%)
                    </span>
                  </div>

                  <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, b.usagePercent)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  <p className="text-xs text-slate-400 mt-2 tabular-nums">
                    {b.remaining >= 0
                      ? `Disponível: ${formatBRL(b.remaining)}`
                      : `Acima do teto em ${formatBRL(Math.abs(b.remaining))}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
                  <label className="text-xs text-slate-400 shrink-0">Limite R$</label>
                  <input
                    type="number"
                    step="50"
                    min="10"
                    value={val}
                    onChange={(e) =>
                      setEditingLimits((prev) => ({ ...prev, [b.category]: e.target.value }))
                    }
                    className="flex-1 rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={() => handleSave(b)}
                    disabled={savingCat === b.category}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs font-semibold text-slate-200 transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Salvar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
