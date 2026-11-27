import { ArrowUpRight } from 'lucide-react';
import type { SystemStatusResponse } from '../types/finance';

interface Props {
  status: SystemStatusResponse | null;
}

export function JavelitStudioView({ status }: Props) {
  const javelitUrl = status?.javelitUrl || '';
  const javelitPort = status?.javelitPort || 0;
  const backendUrl = status?.backendUrl || '';
  const running = Boolean(status?.javelitRunning && javelitUrl);

  return (
    <div className="space-y-5">
      <div className="surface-card rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-[#111315]">Painel Javelit (Java)</h2>
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-md tabular-nums ${
                  running
                    ? 'bg-[#ECFDF3] text-[#157F4B]'
                    : 'bg-[#F2F2EE] text-[#6B7078]'
                }`}
              >
                {running ? `Ativo na porta :${javelitPort}` : 'Indisponível'}
              </span>
            </div>
            <p className="text-sm text-[#52565E] max-w-2xl leading-relaxed">
              Interface analítica em Java (<code>io.javelit:javelit</code>) embarcada no Spring Boot,
              conectada ao mesmo banco H2 desta aplicação. Abra em uma nova aba para explorar os
              gráficos Apache ECharts, o simulador e a tabela direta do servidor.
            </p>
          </div>

          {running && (
            <a
              href={javelitUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#111315] hover:bg-[#272B30] text-white text-xs font-semibold transition shrink-0"
            >
              Abrir Javelit
              <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-5 border-t border-[#ECECE8]">
          <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
            <span className="text-[11px] text-[#6B7078] block">Endereço Javelit</span>
            <span className="text-sm font-semibold text-[#111315] tabular-nums">
              {javelitUrl || '—'}
            </span>
          </div>
          <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
            <span className="text-[11px] text-[#6B7078] block">Endereço API Spring Boot</span>
            <span className="text-sm font-semibold text-[#111315] tabular-nums">
              {backendUrl || 'Proxy local'}
            </span>
          </div>
          <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
            <span className="text-[11px] text-[#6B7078] block">Sincronização</span>
            <span className="text-sm font-semibold text-[#157F4B]">
              Banco H2 compartilhado
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <h4 className="text-sm font-semibold text-[#111315]">Gráficos Apache ECharts</h4>
          <p className="text-xs text-[#6B7078] leading-relaxed">
            Visualizações de fluxo mensal e categorias geradas diretamente no backend Java com{' '}
            <code>Jt.echarts(...)</code>.
          </p>
        </div>
        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <h4 className="text-sm font-semibold text-[#111315]">Simulador interativo</h4>
          <p className="text-xs text-[#6B7078] leading-relaxed">
            Controles reativos em Java para testar metas de corte e projeções anuais em tempo real.
          </p>
        </div>
        <div className="surface-card rounded-xl p-5 space-y-1.5">
          <h4 className="text-sm font-semibold text-[#111315]">Portas modulares</h4>
          <p className="text-xs text-[#6B7078] leading-relaxed">
            Cada execução aloca portas livres diferentes automaticamente, evitando conflitos locais.
          </p>
        </div>
      </div>
    </div>
  );
}
