import type { PaymentBreakdown } from '../types/finance';
import { formatBRL } from '../utils/format';

interface Props {
  data: PaymentBreakdown[];
}

const METHOD_COLORS = ['#111315', '#2B4C7E', '#1E7A55', '#C98A2B', '#B6466B', '#71717A'];

export function PaymentBreakdownCard({ data }: Props) {
  return (
    <div className="surface-card surface-card-hover rounded-xl p-5 flex flex-col h-full">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[#111315]">Formas de pagamento</h3>
        <p className="text-xs text-[#6B7078] mt-0.5">Participação nas despesas do mês</p>
      </div>

      {data.length === 0 ? (
        <div className="flex-1 min-h-[160px] flex items-center justify-center text-xs text-[#8A8F98]">
          Sem dados no período.
        </div>
      ) : (
        <div className="space-y-3.5 flex-1">
          {data.map((item, idx) => (
            <div key={item.method} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#111315] flex items-center gap-1.5 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: METHOD_COLORS[idx % METHOD_COLORS.length] }}
                  />
                  <span className="truncate">{item.label}</span>
                  <span className="text-[#8A8F98] shrink-0">({item.count}x)</span>
                </span>
                <span className="font-semibold text-[#111315] tabular-nums whitespace-nowrap shrink-0">
                  {formatBRL(item.amount)}{' '}
                  <span className="text-[#8A8F98] font-normal">({item.percentage.toFixed(0)}%)</span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#EFEFEB] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, item.percentage)}%`,
                    backgroundColor: METHOD_COLORS[idx % METHOD_COLORS.length],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
