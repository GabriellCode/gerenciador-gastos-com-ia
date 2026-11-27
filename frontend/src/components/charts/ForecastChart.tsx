import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Sparkles } from 'lucide-react';
import type { ForecastPoint } from '../../types/finance';
import { formatBRL, formatCompactBRL } from '../../utils/format';

interface Props {
  data: ForecastPoint[];
}

export function ForecastChart({ data }: Props) {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            Projeção de Despesas (IA)
          </h3>
          <p className="text-xs text-slate-400">
            Histórico real comparado à curva projetada para os próximos 2 meses
          </p>
        </div>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={formatCompactBRL} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as ForecastPoint;
                return (
                  <div className="rounded-xl bg-slate-950/95 border border-slate-700 px-3 py-2 text-xs shadow-xl">
                    <p className="font-semibold text-white mb-1">{label}</p>
                    {p.actualExpense !== null && (
                      <p className="text-rose-400 tabular-nums">Real: {formatBRL(p.actualExpense)}</p>
                    )}
                    <p className="text-violet-300 tabular-nums">
                      {p.isForecast ? 'Previsão IA: ' : 'Tendência: '}
                      {formatBRL(p.predictedExpense)}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="predictedExpense"
              name="Tendência / Previsão IA"
              stroke="#8b5cf6"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              fill="url(#forecastGrad)"
            />
            <Area
              type="monotone"
              dataKey="actualExpense"
              name="Despesa Real"
              stroke="#f43f5e"
              strokeWidth={2.4}
              fill="url(#actualGrad)"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
