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
    <div className="surface-card surface-card-hover rounded-xl p-5 flex flex-col h-full">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#111315]">Gastos por dia</h3>
        <p className="text-xs text-[#6B7078] mt-0.5">
          Média diária:{' '}
          <span className="text-[#111315] font-semibold tabular-nums">
            {formatBRL(avgDaily)}
          </span>{' '}
          · {nonZeroDays.length} {nonZeroDays.length === 1 ? 'dia' : 'dias'} com saída
        </p>
      </div>

      <div className="h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 6, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 3" stroke="#ECECE8" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fill: '#6B7078', fontSize: 11 }}
              axisLine={{ stroke: '#E6E6E2' }}
              tickLine={false}
              interval={1}
            />
            <YAxis
              tickFormatter={formatCompactBRL}
              tick={{ fill: '#6B7078', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(17,19,21,0.04)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as DailySpendingPoint;
                return (
                  <div className="rounded-lg bg-white border border-[#E2E2DC] px-3 py-2 text-xs shadow-lg">
                    <p className="font-semibold text-[#111315]">{formatDateBR(point.date)}</p>
                    <p className="text-[#C83E3E] font-medium tabular-nums mt-1">
                      Saídas: {formatBRL(point.expense)}
                    </p>
                    {point.income > 0 && (
                      <p className="text-[#157F4B] font-medium tabular-nums">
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
                stroke="#B45309"
                strokeDasharray="3 3"
                strokeOpacity={0.7}
              />
            )}
            <Bar
              dataKey="expense"
              name="Despesas"
              fill="#2B4C7E"
              radius={[3, 3, 0, 0]}
              maxBarSize={16}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
