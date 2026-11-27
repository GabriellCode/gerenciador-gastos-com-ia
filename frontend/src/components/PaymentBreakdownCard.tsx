import { CreditCard } from 'lucide-react';
import type { PaymentBreakdown } from '../types/finance';
import { formatBRL } from '../utils/format';

interface Props {
  data: PaymentBreakdown[];
}

const METHOD_COLORS = ['#10b981', '#6366f1', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6'];

export function PaymentBreakdownCard({ data }: Props) {
  return (
    <div className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Meios de Pagamento</h3>
          <p className="text-xs text-slate-400">Distribuição das despesas no mês</p>
        </div>
        <div className="p-2 rounded-xl bg-slate-800/80 text-slate-300">
          <CreditCard className="w-4 h-4" />
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          Sem dados no período.
        </div>
      ) : (
        <div className="space-y-3.5 flex-1">
          {data.map((item, idx) => (
            <div key={item.method} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-200 flex items-center gap-1.5 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: METHOD_COLORS[idx % METHOD_COLORS.length] }}
                  />
                  <span className="truncate">{item.label}</span>
                  <span className="text-slate-500 shrink-0">({item.count}x)</span>
                </span>
                <span className="font-semibold text-white tabular-nums whitespace-nowrap shrink-0">
                  {formatBRL(item.amount)}{' '}
                  <span className="text-slate-400 font-normal">({item.percentage.toFixed(0)}%)</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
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
