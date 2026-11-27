import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ForecastPoint } from '../../types/finance';
import { formatBRL, formatCompactBRL } from '../../utils/format';

interface Props {
  data: ForecastPoint[];
}

export function ForecastChart({ data }: Props) {
  return (
    <div className="surface-card rounded-xl p-5">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#111315]">Projeção de despesas</h3>
        <p className="text-xs text-[#6B7078] mt-0.5">
          Histórico mensal e estimativa para os próximos 2 meses
        </p>
      </div>

      <div className="h-[225px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2B4C7E" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#2B4C7E" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#C83E3E" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#C83E3E" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 3" stroke="#ECECE8" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#6B7078', fontSize: 11 }}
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
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as ForecastPoint;
                return (
                  <div className="rounded-lg bg-white border border-[#E2E2DC] px-3 py-2 text-xs shadow-lg">
                    <p className="font-semibold text-[#111315] mb-1">{label}</p>
                    {p.actualExpense !== null && (
                      <p className="text-[#C83E3E] tabular-nums">Real: {formatBRL(p.actualExpense)}</p>
                    )}
                    <p className="text-[#2B4C7E] tabular-nums">
                      {p.isForecast ? 'Estimativa: ' : 'Tendência: '}
                      {formatBRL(p.predictedExpense)}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="predictedExpense"
              name="Estimativa"
              stroke="#2B4C7E"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="url(#forecastFill)"
            />
            <Area
              type="monotone"
              dataKey="actualExpense"
              name="Realizado"
              stroke="#C83E3E"
              strokeWidth={2}
              fill="url(#actualFill)"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
