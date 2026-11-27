import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Pencil,
  Repeat,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { Transaction } from '../types/finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatDateBR,
  getCategoryColor,
} from '../utils/format';
import { api } from '../services/api';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  initialCategoryFilter: string | null;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: number) => void;
}

export function TransactionsView({
  transactions,
  selectedMonth,
  initialCategoryFilter,
  onEdit,
  onDelete,
}: Props) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategoryFilter ?? 'ALL');

  const allCategories = useMemo(
    () => Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])),
    []
  );

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.notes?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  const filteredTotal = useMemo(
    () =>
      filtered.reduce(
        (acc, t) => acc + (t.type === 'INCOME' ? t.amount : -t.amount),
        0
      ),
    [filtered]
  );

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar descrição, categoria ou nota..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Todos os tipos</option>
            <option value="EXPENSE">Somente Despesas</option>
            <option value="INCOME">Somente Receitas</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Todas as categorias</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              Saldo Filtrado ({filtered.length})
            </span>
            <span
              className={`text-sm font-bold tabular-nums ${
                filteredTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatBRL(filteredTotal)}
            </span>
          </div>

          <a
            href={api.getCsvExportUrl(selectedMonth)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </a>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/50">
                <th className="py-3.5 px-4">Data</th>
                <th className="py-3.5 px-4">Descrição</th>
                <th className="py-3.5 px-4">Categoria</th>
                <th className="py-3.5 px-4">Pagamento</th>
                <th className="py-3.5 px-4 text-right">Valor</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Nenhum lançamento encontrado para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-800/35 transition">
                    <td className="py-3.5 px-4 text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateBR(tx.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`p-1.5 rounded-lg ${
                            tx.type === 'INCOME'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {tx.type === 'INCOME' ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <div>
                          <div className="font-medium text-white flex items-center gap-1.5">
                            {tx.description}
                            {tx.recurring && (
                              <span
                                title="Recorrente"
                                className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300"
                              >
                                <Repeat className="w-2.5 h-2.5 mr-0.5" />
                                Fixo
                              </span>
                            )}
                            {tx.aiCategorized && (
                              <span
                                title="Categorizado por IA"
                                className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded-md bg-violet-500/15 text-violet-300"
                              >
                                <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                                IA
                              </span>
                            )}
                          </div>
                          {tx.notes && (
                            <p className="text-xs text-slate-500">{tx.notes}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-200"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: getCategoryColor(tx.category) }}
                        />
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'INCOME' ? 'text-emerald-400' : 'text-rose-300'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '-'} {formatBRL(tx.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onEdit(tx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => tx.id && onDelete(tx.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
