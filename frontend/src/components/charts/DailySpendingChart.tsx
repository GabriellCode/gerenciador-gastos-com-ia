import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailySpendingPoint } from '../../types/finance';
import { formatBRL, formatCompactBRL, formatDateBR } from '../../utils/format';

interface Props {
  data: DailySpendingPoint[];
}

export function DailySpendingChart({ data }: Props) {
  const nonZeroDays = data.filter((d) => d.expense > 0);
  const avgDaily =
    data.length > 0
      ? data.reduce((sum, d) => sum + d.expense, 0) / data.length
      : 0;

  return (
    <div className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Ritmo Diário de Gastos</h3>
          <p className="text-xs text-slate-400">
            Média diária no período:{' '}
            <span className="text-amber-300 font-semibold tabular-nums">
              {formatBRL(avgDaily)}
            </span>{' '}
            ({nonZeroDays.length} dias com saída)
          </p>
        </div>
      </div>

      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={1}
            />
            <YAxis
              tickFormatter={formatCompactBRL}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148,163,184,0.06)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as DailySpendingPoint;
                return (
                  <div className="rounded-xl bg-slate-950/95 border border-slate-700 px-3 py-2 text-xs shadow-xl">
                    <p className="font-semibold text-slate-200">{formatDateBR(point.date)}</p>
                    <p className="text-rose-400 font-semibold tabular-nums mt-1">
                      Saídas: {formatBRL(point.expense)}
                    </p>
                    {point.income > 0 && (
                      <p className="text-emerald-400 font-semibold tabular-nums">
                        Entradas: {formatBRL(point.income)}
                      </p>
                    )}
                  </div>
                );
              }}
            />
            {avgDaily > 0 && (
              <ReferenceLine
                y={avgDaily}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                strokeOpacity={0.75}
              />
            )}
            <Bar
              dataKey="expense"
              name="Despesas"
              fill="#38bdf8"
              radius={[5, 5, 0, 0]}
              maxBarSize={18}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
