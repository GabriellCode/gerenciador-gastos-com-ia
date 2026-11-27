import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  LayoutGrid,
  List,
  Loader2,
  MessageSquare,
  Plus,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import type {
  AiDiagnosisResponse,
  DashboardSummary,
  SystemStatusResponse,
  Transaction,
} from './types/finance';
import { api } from './services/api';
import { formatBRL, formatDateBR, formatMonthLabel, getCategoryColor } from './utils/format';
import { CashflowChart } from './components/charts/CashflowChart';
import { CategoryDonutChart } from './components/charts/CategoryDonutChart';
import { DailySpendingChart } from './components/charts/DailySpendingChart';
import { PaymentBreakdownCard } from './components/PaymentBreakdownCard';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { AiAdvisorView } from './components/AiAdvisorView';
import { JavelitStudioView } from './components/JavelitStudioView';

type TabId = 'dashboard' | 'transactions' | 'budgets' | 'ai' | 'javelit';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [months, setMonths] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [quickDiagnosis, setQuickDiagnosis] = useState<AiDiagnosisResponse | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatusResponse | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const loadData = useCallback(async (monthOverride?: string) => {
    setError(null);
    try {
      const [statusRes, monthsRes] = await Promise.all([
        api.getSystemStatus(),
        api.getMonths(),
      ]);
      setSystemStatus(statusRes);
      setMonths(monthsRes);

      const targetMonth = monthOverride || selectedMonth || monthsRes[0] || '';
      if (!selectedMonth && targetMonth) {
        setSelectedMonth(targetMonth);
      }

      const [summaryRes, txRes, diagRes] = await Promise.all([
        api.getSummary(targetMonth),
        api.getTransactions({ month: targetMonth }),
        api.getAiDiagnosis(targetMonth, false),
      ]);
      setSummary(summaryRes);
      setTransactions(txRes);
      setQuickDiagnosis(diagRes);
    } catch {
      setError('Não foi possível conectar ao servidor backend. Verifique se ele está em execução.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadData(selectedMonth || undefined);
  }, [selectedMonth, loadData]);

  const handleDeleteTx = async (id: number) => {
    await api.deleteTransaction(id);
    loadData(selectedMonth);
  };

  const openNewModal = () => {
    setEditingTx(null);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const visibleRecentTx = (
    selectedCategory
      ? transactions.filter((t) => t.category === selectedCategory)
      : transactions
  ).slice(0, 7);

  const navItems: { id: TabId; label: string; icon: any }[] = [
    { id: 'dashboard', label: 'Visão geral', icon: LayoutGrid },
    { id: 'transactions', label: 'Lançamentos', icon: List },
    { id: 'budgets', label: 'Orçamentos', icon: SlidersHorizontal },
    { id: 'ai', label: 'Assistente', icon: MessageSquare },
    { id: 'javelit', label: 'Javelit', icon: Terminal },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111315] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[#E6E6E2] bg-white sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#F0F0EC] flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#111315] text-white flex items-center justify-center font-display font-bold text-xs tracking-tight">
            FA
          </div>
          <div>
            <h1 className="text-sm font-bold text-[#111315] leading-none">FinAI</h1>
            <p className="text-[11px] text-[#6B7078] mt-0.5">Controle financeiro</p>
          </div>
        </div>

        <nav className="px-3 py-4 flex-1 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#F2F2EE] text-[#111315] font-semibold'
                    : 'text-[#52565E] hover:text-[#111315] hover:bg-[#F7F7F5]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#111315]' : 'text-[#8A8F98]'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Minimal local ports footer */}
        <div className="px-5 py-4 border-t border-[#F0F0EC] text-[11px] text-[#8A8F98] space-y-1 tabular-nums">
          <div className="flex items-center justify-between">
            <span>API</span>
            <span className="text-[#52565E] font-medium">
              {systemStatus?.backendPort ? `:${systemStatus.backendPort}` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Javelit</span>
            <span className="text-[#52565E] font-medium">
              {systemStatus?.javelitRunning && systemStatus.javelitPort
                ? `:${systemStatus.javelitPort}`
                : 'Off'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-[#E6E6E2] bg-white/95 backdrop-blur-xs px-5 lg:px-8 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3 max-w-[1440px] mx-auto">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg font-semibold text-[#111315]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              {selectedMonth && (
                <span className="text-xs text-[#6B7078] hidden sm:inline">
                  {formatMonthLabel(selectedMonth)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-[#6B7078] absolute left-2.5 pointer-events-none" />
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedCategory(null);
                    setSelectedMonth(e.target.value);
                  }}
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-[#F7F7F5] border border-[#E2E2DC] text-xs font-medium text-[#111315] focus:bg-white focus:outline-none focus:border-[#111315]"
                >
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={openNewModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111315] hover:bg-[#272B30] text-white font-semibold text-xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Novo lançamento
              </button>
            </div>
          </div>

          {/* Mobile Nav */}
          <div className="flex lg:hidden gap-1 mt-3 overflow-x-auto pb-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                    activeTab === item.id
                      ? 'bg-[#111315] text-white'
                      : 'bg-[#F2F2EE] text-[#52565E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Page Body */}
        <main className="p-5 lg:p-8 flex-1 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 gap-2.5 text-[#6B7078]">
              <Loader2 className="w-6 h-6 animate-spin text-[#111315]" />
              <p className="text-xs">Carregando dados...</p>
            </div>
          ) : error ? (
            <div className="surface-card rounded-xl p-8 text-center max-w-md mx-auto my-12">
              <p className="text-sm text-[#C83E3E] font-medium mb-3">{error}</p>
              <button
                onClick={() => loadData(selectedMonth)}
                className="px-4 py-2 rounded-lg bg-[#111315] text-xs font-semibold text-white cursor-pointer"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            summary && (
              <>
                {activeTab === 'dashboard' && (
                  <div className="space-y-5">
                    {/* KPI Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      <div className="surface-card surface-card-hover rounded-xl p-5">
                        <span className="text-xs font-medium text-[#6B7078]">Saldo do mês</span>
                        <div className="text-2xl font-bold text-[#111315] tabular-nums mt-2">
                          {formatBRL(summary.netBalance)}
                        </div>
                        <div className="mt-2 text-xs text-[#6B7078] tabular-nums">
                          Poupança:{' '}
                          <span className="font-semibold text-[#111315]">
                            {summary.savingsRate.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      <div className="surface-card surface-card-hover rounded-xl p-5">
                        <span className="text-xs font-medium text-[#6B7078]">Receitas</span>
                        <div className="text-2xl font-bold text-[#157F4B] tabular-nums mt-2">
                          {formatBRL(summary.totalIncome)}
                        </div>
                        <div className="mt-2 text-xs text-[#6B7078] tabular-nums">
                          <span
                            className={`font-semibold ${
                              summary.incomeChangePercent >= 0 ? 'text-[#157F4B]' : 'text-[#C83E3E]'
                            }`}
                          >
                            {summary.incomeChangePercent >= 0 ? '+' : ''}
                            {summary.incomeChangePercent.toFixed(1)}%
                          </span>{' '}
                          vs mês anterior
                        </div>
                      </div>

                      <div className="surface-card surface-card-hover rounded-xl p-5">
                        <span className="text-xs font-medium text-[#6B7078]">Despesas</span>
                        <div className="text-2xl font-bold text-[#C83E3E] tabular-nums mt-2">
                          {formatBRL(summary.totalExpense)}
                        </div>
                        <div className="mt-2 text-xs text-[#6B7078] tabular-nums">
                          <span
                            className={`font-semibold ${
                              summary.expenseChangePercent <= 0 ? 'text-[#157F4B]' : 'text-[#C83E3E]'
                            }`}
                          >
                            {summary.expenseChangePercent >= 0 ? '+' : ''}
                            {summary.expenseChangePercent.toFixed(1)}%
                          </span>{' '}
                          vs mês anterior
                        </div>
                      </div>

                      <div className="surface-card surface-card-hover rounded-xl p-5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#6B7078]">Índice financeiro</span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F2F2EE] text-[#42464D]">
                            {summary.healthLabel}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-1 mt-2">
                          <span className="text-2xl font-bold text-[#111315] tabular-nums">
                            {summary.financialHealthScore}
                          </span>
                          <span className="text-xs text-[#8A8F98]">/ 100</span>
                        </div>
                        <div className="mt-3 h-1.5 rounded-full bg-[#EFEFEB] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#111315] transition-all duration-500"
                            style={{ width: `${summary.financialHealthScore}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Clean Editorial Summary Bar */}
                    {quickDiagnosis && (
                      <div className="surface-card rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-3 border-l-[#111315]">
                        <p className="text-xs md:text-sm text-[#42464D] leading-relaxed">
                          {quickDiagnosis.executiveSummary}
                        </p>
                        <button
                          onClick={() => setActiveTab('ai')}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Abrir assistente
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Primary Charts */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                      <div className="xl:col-span-7">
                        <CashflowChart data={summary.monthlySeries} />
                      </div>
                      <div className="xl:col-span-5">
                        <CategoryDonutChart
                          data={summary.categoryBreakdown}
                          selectedCategory={selectedCategory}
                          onSelectCategory={setSelectedCategory}
                        />
                      </div>
                    </div>

                    {/* Secondary Row */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                      <div className="xl:col-span-5">
                        <DailySpendingChart data={summary.dailySpending} />
                      </div>
                      <div className="xl:col-span-3">
                        <PaymentBreakdownCard data={summary.paymentBreakdown} />
                      </div>
                      <div className="xl:col-span-4 surface-card rounded-xl p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-[15px] font-semibold text-[#111315]">
                              {selectedCategory
                                ? `Lançamentos: ${selectedCategory}`
                                : 'Últimos lançamentos'}
                            </h3>
                            <p className="text-xs text-[#6B7078] mt-0.5">
                              {summary.transactionCount}{' '}
                              {summary.transactionCount === 1 ? 'registro' : 'registros'} no mês
                            </p>
                          </div>
                          <button
                            onClick={() => setActiveTab('transactions')}
                            className="text-xs font-medium text-[#111315] hover:underline cursor-pointer"
                          >
                            Ver todos
                          </button>
                        </div>

                        <div className="space-y-1.5 flex-1">
                          {visibleRecentTx.length === 0 ? (
                            <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center gap-3 py-6">
                              <p className="text-xs text-[#6B7078] max-w-[220px]">
                                Nenhum lançamento registrado ainda. Comece adicionando uma entrada ou despesa.
                              </p>
                              <button
                                onClick={openNewModal}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111315] hover:bg-[#272B30] text-white text-xs font-semibold transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Adicionar lançamento
                              </button>
                            </div>
                          ) : (
                            visibleRecentTx.map((tx) => (
                              <div
                                key={tx.id}
                                onClick={() => openEditModal(tx)}
                                className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-[#F7F7F5] cursor-pointer transition"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`p-1.5 rounded-md shrink-0 ${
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
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium text-[#111315] truncate">
                                      {tx.description}
                                    </p>
                                    <p className="text-[11px] text-[#6B7078] flex items-center gap-1.5">
                                      <span
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{ backgroundColor: getCategoryColor(tx.category) }}
                                      />
                                      {tx.category} · {formatDateBR(tx.date)}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`text-xs font-semibold tabular-nums shrink-0 ${
                                    tx.type === 'INCOME' ? 'text-[#157F4B]' : 'text-[#111315]'
                                  }`}
                                >
                                  {tx.type === 'INCOME' ? '+' : '-'} {formatBRL(tx.amount)}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <TransactionsView
                    transactions={transactions}
                    selectedMonth={selectedMonth}
                    initialCategoryFilter={selectedCategory}
                    onEdit={openEditModal}
                    onDelete={handleDeleteTx}
                  />
                )}

                {activeTab === 'budgets' && (
                  <BudgetsView
                    summary={summary}
                    onBudgetUpdated={() => loadData(selectedMonth)}
                  />
                )}

                {activeTab === 'ai' && <AiAdvisorView selectedMonth={selectedMonth} />}

                {activeTab === 'javelit' && <JavelitStudioView status={systemStatus} />}
              </>
            )
          )}
        </main>
      </div>

      <TransactionModal
        open={modalOpen}
        editing={editingTx}
        onClose={() => setModalOpen(false)}
        onSaved={() => loadData(selectedMonth)}
      />
    </div>
  );
}

export default App;
