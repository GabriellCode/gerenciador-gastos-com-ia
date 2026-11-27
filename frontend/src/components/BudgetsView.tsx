import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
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
    <div className="space-y-5">
      {/* Add Category Budget */}
      <form
        onSubmit={handleCreateBudget}
        className="surface-card rounded-xl p-5 flex flex-wrap items-end gap-3 justify-between"
      >
        <div>
          <h3 className="text-[15px] font-semibold text-[#111315]">Novo limite mensal</h3>
          <p className="text-xs text-[#6B7078] mt-0.5">
            Defina o teto de gastos por categoria para acompanhar seu mês
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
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
            className="w-44 rounded-lg bg-white border border-[#DCDCD6] px-3 py-2 text-sm text-[#111315] tabular-nums focus:outline-none focus:border-[#111315]"
          />

          <button
            type="submit"
            disabled={creating || !newLimit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111315] hover:bg-[#272B30] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar limite
          </button>
        </div>
      </form>

      {/* Savings Simulator */}
      <div className="surface-card rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl flex-1">
            <h3 className="text-[15px] font-semibold text-[#111315]">
              Simulador de redução de despesas ({cutPercent}%)
            </h3>
            <p className="text-xs text-[#6B7078]">
              Ajuste o percentual abaixo para estimar o valor acumulado no mês e em 12 meses.
            </p>
            <div className="pt-1 flex items-center gap-4">
              <input
                type="range"
                min={5}
                max={40}
                step={1}
                value={cutPercent}
                onChange={(e) => setCutPercent(Number(e.target.value))}
                className="w-full accent-[#111315] cursor-pointer"
              />
              <span className="text-sm font-semibold text-[#111315] tabular-nums w-10 text-right">
                {cutPercent}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
              <span className="text-[11px] text-[#6B7078] block">Por mês</span>
              <span className="text-lg font-bold text-[#157F4B] tabular-nums">
                {formatBRL(variableSavingsMonthly)}
              </span>
            </div>
            <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
              <span className="text-[11px] text-[#6B7078] block">Em 12 meses</span>
              <span className="text-lg font-bold text-[#111315] tabular-nums">
                {formatBRL(variableSavingsYearly)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      {summary.budgetStatuses.length === 0 ? (
        <div className="surface-card rounded-xl p-10 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#111315]">Nenhum orçamento definido</p>
          <p className="text-xs text-[#6B7078]">
            Adicione um limite acima para acompanhar o percentual utilizado em cada categoria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {summary.budgetStatuses.map((b) => {
            const val = editingLimits[b.category] ?? String(b.monthlyLimit);
            const barColor =
              b.status === 'EXCEEDED'
                ? '#C83E3E'
                : b.status === 'WARNING'
                ? '#C98A2B'
                : '#157F4B';

            return (
              <div
                key={b.category}
                className="surface-card surface-card-hover rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: getCategoryColor(b.category) }}
                      />
                      <h4 className="text-sm font-semibold text-[#111315]">{b.category}</h4>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                          b.status === 'EXCEEDED'
                            ? 'bg-[#FEF2F2] text-[#C83E3E]'
                            : b.status === 'WARNING'
                            ? 'bg-[#FFFBEB] text-[#B45309]'
                            : 'bg-[#ECFDF3] text-[#157F4B]'
                        }`}
                      >
                        {b.status === 'EXCEEDED'
                          ? 'Excedido'
                          : b.status === 'WARNING'
                          ? 'Atenção'
                          : 'Dentro do limite'}
                      </span>
                      <button
                        onClick={() => handleDeleteBudget(b.id)}
                        title="Remover orçamento"
                        className="p-1 rounded-md text-[#8A8F98] hover:text-[#C83E3E] hover:bg-[#FEF2F2] transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between text-sm mb-2">
                    <span className="font-bold text-[#111315] tabular-nums">
                      {formatBRL(b.spent)}
                    </span>
                    <span className="text-xs text-[#6B7078] tabular-nums">
                      de {formatBRL(b.monthlyLimit)} ({b.usagePercent.toFixed(0)}%)
                    </span>
                  </div>

                  <div className="h-2 rounded-full bg-[#EFEFEB] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, b.usagePercent)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  <p className="text-xs text-[#6B7078] mt-2 tabular-nums">
                    {b.remaining >= 0
                      ? `Disponível: ${formatBRL(b.remaining)}`
                      : `Excedido em ${formatBRL(Math.abs(b.remaining))}`}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#F0F0EC]">
                  <label className="text-xs text-[#6B7078] shrink-0">Limite</label>
                  <input
                    type="number"
                    step="50"
                    min="10"
                    value={val}
                    onChange={(e) =>
                      setEditingLimits((prev) => ({ ...prev, [b.category]: e.target.value }))
                    }
                    className="flex-1 rounded-lg bg-[#F7F7F5] border border-[#E2E2DC] px-2.5 py-1.5 text-xs text-[#111315] tabular-nums focus:bg-white focus:outline-none focus:border-[#111315]"
                  />
                  <button
                    onClick={() => handleSave(b)}
                    disabled={savingCat === b.category}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-[#111315] hover:text-white border border-[#DCDCD6] text-xs font-medium text-[#111315] transition cursor-pointer"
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
