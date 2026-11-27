import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from 'recharts';
import type { CategoryBreakdown } from '../../types/finance';
import { formatBRL, getCategoryColor } from '../../utils/format';

interface Props {
  data: CategoryBreakdown[];
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const renderActiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 7}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
    </g>
  );
};

export function CategoryDonutChart({ data, selectedCategory, onSelectCategory }: Props) {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const total = data.reduce((acc, item) => acc + item.amount, 0);
  const focused =
    data.find((d) => d.category === selectedCategory) ?? data[activeIndex] ?? data[0];

  return (
    <div className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-base font-semibold text-white">Gastos por Categoria</h3>
          <p className="text-xs text-slate-400">Clique em uma categoria para filtrar</p>
        </div>
        {selectedCategory && (
          <button
            onClick={() => onSelectCategory(null)}
            className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            Limpar filtro
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          Nenhuma despesa registrada neste mês.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center flex-1">
          <div className="relative h-[220px] w-full sm:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  activeIndex={activeIndex}
                  activeShape={renderActiveShape}
                  data={data}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onClick={(entry) =>
                    onSelectCategory(
                      selectedCategory === entry.category ? null : entry.category
                    )
                  }
                  className="cursor-pointer outline-none"
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={getCategoryColor(entry.category)}
                      opacity={
                        selectedCategory && selectedCategory !== entry.category ? 0.3 : 1
                      }
                      stroke="transparent"
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as CategoryBreakdown;
                    return (
                      <div className="rounded-xl bg-slate-950/95 border border-slate-700 px-3 py-2 text-xs shadow-xl">
                        <p className="font-semibold text-white">{item.category}</p>
                        <p className="text-emerald-300 tabular-nums mt-0.5">
                          {formatBRL(item.amount)} ({item.percentage.toFixed(1)}%)
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center KPI */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 truncate max-w-[110px]">
                {focused ? focused.category : 'Total'}
              </span>
              <span className="text-sm font-bold text-white tabular-nums mt-0.5">
                {formatBRL(focused ? focused.amount : total)}
              </span>
              {focused && (
                <span className="text-[11px] text-emerald-400 font-medium tabular-nums">
                  {focused.percentage.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5 max-h-[235px] overflow-y-auto pr-1 sm:col-span-7">
            {data.map((item, idx) => {
              const isSelected = selectedCategory === item.category;
              return (
                <button
                  key={item.category}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() =>
                    onSelectCategory(isSelected ? null : item.category)
                  }
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition ${
                    isSelected
                      ? 'bg-slate-800/95 ring-1 ring-emerald-500/50'
                      : 'hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getCategoryColor(item.category) }}
                    />
                    <span className="text-xs font-medium text-slate-200 truncate">
                      {item.category}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-white tabular-nums">
                      {formatBRL(item.amount)}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      {item.percentage.toFixed(1)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
