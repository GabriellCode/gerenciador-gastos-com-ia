import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  Calendar,
  Coffee,
  LayoutDashboard,
  ListOrdered,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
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
    } catch (e) {
      setError('Não foi possível conectar ao backend Spring Boot. Verifique se o servidor foi iniciado.');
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

  const navItems: { id: TabId; label: string; icon: any; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transações', icon: ListOrdered },
    { id: 'budgets', label: 'Orçamentos', icon: Target },
    { id: 'ai', label: 'Consultor IA', icon: BrainCircuit, badge: 'Gemini' },
    { id: 'javelit', label: 'Javelit Studio', icon: Coffee, badge: 'Java' },
  ];

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex">
      {/* Subtle Ambient Background Gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-emerald-500/8 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[460px] h-[460px] rounded-full bg-violet-500/8 blur-[120px]" />
      </div>

      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-800/80 bg-slate-950/75 backdrop-blur-xl z-20 sticky top-0 h-screen">
        <div className="px-6 py-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Wallet className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
              Fin<span className="text-emerald-400">AI</span>
            </h1>
            <p className="text-[11px] text-slate-400 mt-1">Gestão Financeira IA</p>
          </div>
        </div>

        <nav className="px-3 flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.badge === 'Gemini'
                        ? 'bg-violet-500/20 text-violet-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Stack Status Footer */}
        <div className="p-4 m-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-2 text-xs">
          <div className="font-semibold text-slate-300">Endereços Modulares</div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Spring Boot API</span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {systemStatus?.backendPort ? `:${systemStatus.backendPort}` : 'Online'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Google Gemini</span>
            <span
              className={`font-medium ${
                systemStatus?.geminiConfigured ? 'text-violet-300' : 'text-amber-300'
              }`}
            >
              {systemStatus?.geminiConfigured ? 'Ativo' : 'Local'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Javelit Studio</span>
            <span
              className={`font-medium tabular-nums ${
                systemStatus?.javelitRunning ? 'text-amber-300' : 'text-slate-500'
              }`}
            >
              {systemStatus?.javelitRunning && systemStatus.javelitPort
                ? `:${systemStatus.javelitPort}`
                : 'Off'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060913]/85 backdrop-blur-xl px-5 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedMonth ? formatMonthLabel(selectedMonth) : 'Visão financeira inteligente'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Month Selector */}
              <div className="relative flex items-center">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedCategory(null);
                    setSelectedMonth(e.target.value);
                  }}
                  className="pl-9 pr-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs font-medium text-slate-200 focus:outline-none focus:border-emerald-500"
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Lançamento
              </button>
            </div>
          </div>

          {/* Mobile Nav */}
          <div className="flex lg:hidden gap-1.5 mt-3 overflow-x-auto pb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                    activeTab === item.id
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-900 text-slate-400'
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
        <main className="p-5 lg:p-8 flex-1 max-w-[1520px] w-full mx-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <p className="text-sm">Carregando inteligência financeira...</p>
            </div>
          ) : error ? (
            <div className="glass-panel rounded-2xl p-8 text-center max-w-lg mx-auto my-12 border-rose-500/30">
              <p className="text-rose-300 font-semibold mb-2">{error}</p>
              <button
                onClick={() => loadData(selectedMonth)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            summary && (
              <>
                {activeTab === 'dashboard' && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-6"
                  >
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      {/* Net Balance */}
                      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                          <span>Saldo Líquido</span>
                          <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                            <Wallet className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-2xl font-extrabold text-white tabular-nums">
                          {formatBRL(summary.netBalance)}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs">
                          <span className="text-emerald-400 font-semibold tabular-nums">
                            {summary.savingsRate.toFixed(1)}%
                          </span>
                          <span className="text-slate-400">de taxa de economia</span>
                        </div>
                      </div>

                      {/* Income */}
                      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                          <span>Receitas do Mês</span>
                          <span className="p-2 rounded-xl bg-teal-500/15 text-teal-400">
                            <TrendingUp className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                          {formatBRL(summary.totalIncome)}
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-xs">
                          <span
                            className={`font-semibold tabular-nums ${
                              summary.incomeChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {summary.incomeChangePercent >= 0 ? '+' : ''}
                            {summary.incomeChangePercent.toFixed(1)}%
                          </span>
                          <span className="text-slate-400">vs mês anterior</span>
                        </div>
                      </div>

                      {/* Expenses */}
                      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                          <span>Despesas do Mês</span>
                          <span className="p-2 rounded-xl bg-rose-500/15 text-rose-400">
                            <TrendingDown className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="text-2xl font-extrabold text-rose-400 tabular-nums">
                          {formatBRL(summary.totalExpense)}
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-xs">
                          <span
                            className={`font-semibold tabular-nums ${
                              summary.expenseChangePercent <= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {summary.expenseChangePercent >= 0 ? '+' : ''}
                            {summary.expenseChangePercent.toFixed(1)}%
                          </span>
                          <span className="text-slate-400">vs mês anterior</span>
                        </div>
                      </div>

                      {/* Financial Health Score */}
                      <div className="glass-panel glass-panel-hover rounded-2xl p-5">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                          <span>Saúde Financeira IA</span>
                          <span className="p-2 rounded-xl bg-violet-500/15 text-violet-400">
                            <ShieldCheck className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-extrabold text-white tabular-nums">
                            {summary.financialHealthScore}
                          </span>
                          <span className="text-xs text-slate-400">/ 100</span>
                          <span className="ml-auto text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300">
                            {summary.healthLabel}
                          </span>
                        </div>
                        <div className="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-700"
                            style={{ width: `${summary.financialHealthScore}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quick AI Banner */}
                    {quickDiagnosis && (
                      <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-violet-500/25 bg-gradient-to-r from-violet-500/10 via-slate-900/80 to-emerald-500/10">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-violet-500/20 text-violet-300 shrink-0 mt-0.5">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-violet-300">
                              Insight Inteligente FinAI
                            </div>
                            <p className="text-sm text-slate-200 mt-0.5 leading-relaxed">
                              {quickDiagnosis.executiveSummary}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setActiveTab('ai')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white whitespace-nowrap transition shrink-0"
                        >
                          <BrainCircuit className="w-4 h-4" />
                          Conversar com Gemini
                        </button>
                      </div>
                    )}

                    {/* Primary Charts Row */}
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

                    {/* Secondary Charts & Recent Transactions */}
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                      <div className="xl:col-span-5">
                        <DailySpendingChart data={summary.dailySpending} />
                      </div>
                      <div className="xl:col-span-3">
                        <PaymentBreakdownCard data={summary.paymentBreakdown} />
                      </div>
                      <div className="xl:col-span-4 glass-panel rounded-2xl p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h3 className="text-base font-semibold text-white">
                              {selectedCategory
                                ? `Lançamentos: ${selectedCategory}`
                                : 'Últimos Lançamentos'}
                            </h3>
                            <p className="text-xs text-slate-400">
                              {summary.transactionCount} registros no mês
                            </p>
                          </div>
                          <button
                            onClick={() => setActiveTab('transactions')}
                            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition"
                          >
                            Ver todos
                          </button>
                        </div>

                        <div className="space-y-2.5 flex-1">
                          {visibleRecentTx.length === 0 ? (
                            <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center gap-3 py-6">
                              <p className="text-xs text-slate-400 max-w-[220px]">
                                Nenhum lançamento registrado ainda. Adicione sua primeira receita ou despesa!
                              </p>
                              <button
                                onClick={openNewModal}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Adicionar Lançamento
                              </button>
                            </div>
                          ) : (
                            visibleRecentTx.map((tx) => (
                            <div
                              key={tx.id}
                              onClick={() => openEditModal(tx)}
                              className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/70 cursor-pointer transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`p-1.5 rounded-lg shrink-0 ${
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
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-white truncate">
                                    {tx.description}
                                  </p>
                                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: getCategoryColor(tx.category) }}
                                    />
                                    {tx.category} • {formatDateBR(tx.date)}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`text-xs font-bold tabular-nums shrink-0 ${
                                  tx.type === 'INCOME' ? 'text-emerald-400' : 'text-rose-300'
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
                  </motion.div>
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
