import { useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import type { MonthlySeriesPoint } from '../../types/finance';
import { formatBRL, formatCompactBRL } from '../../utils/format';

interface Props {
  data: MonthlySeriesPoint[];
}

export function CashflowChart({ data }: Props) {
  const [mode, setMode] = useState<'composed' | 'area'>('composed');

  return (
    <div className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-white">Fluxo de Caixa Mensal</h3>
          <p className="text-xs text-slate-400">Receitas, despesas e saldo líquido nos últimos 6 meses</p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-900/90 p-1 border border-slate-800">
          <button
            onClick={() => setMode('composed')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              mode === 'composed'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Barras
          </button>
          <button
            onClick={() => setMode('area')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
              mode === 'area'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Área
          </button>
        </div>
      </div>

      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatCompactBRL}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148,163,184,0.06)' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-xl bg-slate-950/95 border border-slate-700/80 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                    <p className="text-xs font-semibold text-slate-300 mb-2">{label}</p>
                    {payload.map((entry) => (
                      <div key={entry.name} className="flex items-center justify-between gap-5 text-xs py-0.5">
                        <span className="flex items-center gap-1.5 text-slate-300">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: entry.color }}
                          />
                          {entry.name}
                        </span>
                        <span className="font-semibold tabular-nums text-white">
                          {formatBRL(Number(entry.value))}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />

            {mode === 'composed' && (
              <Bar dataKey="income" name="Receitas" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={26} />
            )}
            {mode === 'composed' && (
              <Bar dataKey="expense" name="Despesas" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={26} />
            )}
            {mode === 'area' && (
              <Area
                type="monotone"
                dataKey="income"
                name="Receitas"
                stroke="#10b981"
                strokeWidth={2.2}
                fill="url(#incomeGrad)"
              />
            )}
            {mode === 'area' && (
              <Area
                type="monotone"
                dataKey="expense"
                name="Despesas"
                stroke="#f43f5e"
                strokeWidth={2.2}
                fill="url(#expenseGrad)"
              />
            )}

            <Line
              type="monotone"
              dataKey="balance"
              name="Saldo Líquido"
              stroke="#8b5cf6"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#8b5cf6', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: '#a78bfa' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-center gap-6 mt-3 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Despesas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-1 rounded-full bg-violet-500" /> Saldo Líquido
        </span>
      </div>
    </div>
  );
}
