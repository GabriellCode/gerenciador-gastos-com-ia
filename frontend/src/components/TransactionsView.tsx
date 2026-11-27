import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Repeat,
  Search,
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
    <div className="space-y-4">
      <div className="surface-card rounded-xl p-4 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#8A8F98] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descrição, categoria ou nota..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F7F7F5] border border-[#E2E2DC] text-sm text-[#111315] placeholder:text-[#8A8F98] focus:bg-white focus:outline-none focus:border-[#111315]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="rounded-lg bg-white border border-[#E2E2DC] px-3 py-2 text-xs font-medium text-[#111315] focus:outline-none focus:border-[#111315]"
          >
            <option value="ALL">Todos os tipos</option>
            <option value="EXPENSE">Despesas</option>
            <option value="INCOME">Receitas</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg bg-white border border-[#E2E2DC] px-3 py-2 text-xs font-medium text-[#111315] focus:outline-none focus:border-[#111315]"
          >
            <option value="ALL">Todas as categorias</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[11px] text-[#6B7078] block">
              Saldo ({filtered.length})
            </span>
            <span
              className={`text-sm font-semibold tabular-nums ${
                filteredTotal >= 0 ? 'text-[#157F4B]' : 'text-[#C83E3E]'
              }`}
            >
              {formatBRL(filteredTotal)}
            </span>
          </div>

          <a
            href={api.getCsvExportUrl(selectedMonth)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F2F2EE] border border-[#DCDCD6] text-xs font-semibold text-[#111315] transition"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </a>
        </div>
      </div>

      <div className="surface-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#ECECE8] text-[11px] font-semibold uppercase tracking-wider text-[#6B7078] bg-[#FAFAF8]">
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Descrição</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-xs text-[#8A8F98]">
                    Nenhum lançamento encontrado neste período.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAFAF8] transition">
                    <td className="py-3 px-4 text-xs text-[#6B7078] tabular-nums whitespace-nowrap">
                      {formatDateBR(tx.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`p-1.5 rounded-md ${
                            tx.type === 'INCOME'
                              ? 'bg-[#ECFDF3] text-[#157F4B]'
                              : 'bg-[#FEF2F2] text-[#C83E3E]'
                          }`}
                        >
                          {tx.type === 'INCOME' ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <div>
                          <div className="font-medium text-[#111315] text-sm flex items-center gap-1.5">
                            {tx.description}
                            {tx.recurring && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#F2F2EE] text-[#52565E]">
                                <Repeat className="w-2.5 h-2.5" />
                                Fixo
                              </span>
                            )}
                          </div>
                          {tx.notes && (
                            <p className="text-xs text-[#8A8F98]">{tx.notes}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-[#F7F7F5] border border-[#E6E6E2] text-[#111315]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: getCategoryColor(tx.category) }}
                        />
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6B7078] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap text-sm ${
                        tx.type === 'INCOME' ? 'text-[#157F4B]' : 'text-[#111315]'
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '-'} {formatBRL(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => onEdit(tx)}
                          className="p-1.5 rounded-md text-[#6B7078] hover:text-[#111315] hover:bg-[#F2F2EE] transition cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => tx.id && onDelete(tx.id)}
                          className="p-1.5 rounded-md text-[#6B7078] hover:text-[#C83E3E] hover:bg-[#FEF2F2] transition cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
