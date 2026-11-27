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
        innerRadius={innerRadius - 1}
        outerRadius={outerRadius + 5}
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
    <div className="surface-card surface-card-hover rounded-xl p-5 flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-[15px] font-semibold text-[#111315]">Por categoria</h3>
          <p className="text-xs text-[#6B7078] mt-0.5">Clique para filtrar os lançamentos</p>
        </div>
        {selectedCategory && (
          <button
            onClick={() => onSelectCategory(null)}
            className="text-xs px-2.5 py-1 rounded-md bg-[#F2F2EE] hover:bg-[#E6E6E0] text-[#111315] font-medium transition cursor-pointer"
          >
            Limpar
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex-1 min-h-[220px] flex items-center justify-center text-xs text-[#8A8F98]">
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
                  innerRadius={54}
                  outerRadius={78}
                  paddingAngle={2}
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
                        selectedCategory && selectedCategory !== entry.category ? 0.25 : 1
                      }
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as CategoryBreakdown;
                    return (
                      <div className="rounded-lg bg-white border border-[#E2E2DC] px-3 py-2 text-xs shadow-lg">
                        <p className="font-semibold text-[#111315]">{item.category}</p>
                        <p className="text-[#52565E] tabular-nums mt-0.5">
                          {formatBRL(item.amount)} ({item.percentage.toFixed(1)}%)
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span className="text-[11px] text-[#6B7078] truncate max-w-[96px]">
                {focused ? focused.category : 'Total'}
              </span>
              <span className="text-xs font-bold text-[#111315] tabular-nums mt-0.5">
                {formatBRL(focused ? focused.amount : total)}
              </span>
              {focused && (
                <span className="text-[11px] text-[#6B7078] tabular-nums">
                  {focused.percentage.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1 max-h-[235px] overflow-y-auto pr-1 sm:col-span-7">
            {data.map((item, idx) => {
              const isSelected = selectedCategory === item.category;
              return (
                <button
                  key={item.category}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() =>
                    onSelectCategory(isSelected ? null : item.category)
                  }
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#F2F2EE] ring-1 ring-[#111315]/20'
                      : 'hover:bg-[#F7F7F5]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getCategoryColor(item.category) }}
                    />
                    <span className="text-xs font-medium text-[#111315] truncate">
                      {item.category}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold text-[#111315] tabular-nums">
                      {formatBRL(item.amount)}
                    </span>
                    <span className="text-[11px] text-[#8A8F98] tabular-nums ml-1.5">
                      {item.percentage.toFixed(0)}%
                    </span>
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
