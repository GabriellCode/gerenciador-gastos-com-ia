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
import type { MonthlySeriesPoint } from '../../types/finance';
import { formatBRL, formatCompactBRL } from '../../utils/format';

interface Props {
  data: MonthlySeriesPoint[];
}

export function CashflowChart({ data }: Props) {
  const [mode, setMode] = useState<'composed' | 'area'>('composed');

  return (
    <div className="surface-card surface-card-hover rounded-xl p-5 flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-[15px] font-semibold text-[#111315]">Fluxo de caixa</h3>
          <p className="text-xs text-[#6B7078] mt-0.5">
            Entradas, saídas e saldo nos últimos 6 meses
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg bg-[#F2F2EE] p-0.5 border border-[#E6E6E2]">
          <button
            onClick={() => setMode('composed')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              mode === 'composed'
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-[#6B7078] hover:text-[#111315]'
            }`}
          >
            Barras
          </button>
          <button
            onClick={() => setMode('area')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              mode === 'area'
                ? 'bg-white text-[#111315] shadow-xs'
                : 'text-[#6B7078] hover:text-[#111315]'
            }`}
          >
            Área
          </button>
        </div>
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#157F4B" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#157F4B" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C83E3E" stopOpacity={0.16} />
                <stop offset="95%" stopColor="#C83E3E" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 3" stroke="#ECECE8" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#6B7078', fontSize: 12 }}
              axisLine={{ stroke: '#E6E6E2' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatCompactBRL}
              tick={{ fill: '#6B7078', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(17,19,21,0.035)' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-lg bg-white border border-[#E2E2DC] px-3.5 py-2.5 shadow-lg">
                    <p className="text-xs font-semibold text-[#111315] mb-1.5">{label}</p>
                    {payload.map((entry) => (
                      <div key={entry.name} className="flex items-center justify-between gap-5 text-xs py-0.5">
                        <span className="flex items-center gap-1.5 text-[#52565E]">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: entry.color }}
                          />
                          {entry.name}
                        </span>
                        <span className="font-semibold tabular-nums text-[#111315]">
                          {formatBRL(Number(entry.value))}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />

            {mode === 'composed' && (
              <Bar dataKey="income" name="Receitas" fill="#157F4B" radius={[4, 4, 0, 0]} maxBarSize={24} />
            )}
            {mode === 'composed' && (
              <Bar dataKey="expense" name="Despesas" fill="#D65A5A" radius={[4, 4, 0, 0]} maxBarSize={24} />
            )}
            {mode === 'area' && (
              <Area
                type="monotone"
                dataKey="income"
                name="Receitas"
                stroke="#157F4B"
                strokeWidth={2}
                fill="url(#incomeFill)"
              />
            )}
            {mode === 'area' && (
              <Area
                type="monotone"
                dataKey="expense"
                name="Despesas"
                stroke="#C83E3E"
                strokeWidth={2}
                fill="url(#expenseFill)"
              />
            )}

            <Line
              type="monotone"
              dataKey="balance"
              name="Saldo"
              stroke="#111315"
              strokeWidth={2}
              dot={{ r: 3, fill: '#111315', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#111315' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-end gap-5 mt-3 pt-3 border-t border-[#F0F0EC] text-xs text-[#6B7078]">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#157F4B]" /> Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#D65A5A]" /> Despesas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#111315]" /> Saldo
        </span>
      </div>
    </div>
  );
}
