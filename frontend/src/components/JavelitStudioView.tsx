import { CheckCircle2, Coffee, ExternalLink, Layers, Radio, Sparkles } from 'lucide-react';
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
    <div className="space-y-6">
      {/* Main Launch Card */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 bg-gradient-to-br from-amber-500/12 via-slate-900/90 to-emerald-500/10 border-amber-500/25">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 shrink-0">
              <Coffee className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-white">Javelit Analytics Studio (Java 22)</h2>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full tabular-nums ${
                    running
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  <Radio className={`w-3.5 h-3.5 ${running ? 'animate-pulse' : ''}`} />
                  {running ? `Online em porta modular :${javelitPort}` : 'Aguardando inicialização'}
                </span>
              </div>
              <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
                O servidor <strong>io.javelit:javelit</strong> roda embarcado dentro do Spring Boot,
                conectado ao mesmo banco H2 e ao <strong>Google Gemini</strong>. Como o Javelit protege
                sua interface contra framing (<code className="text-amber-300">X-Frame-Options: deny</code>),
                abra o estúdio diretamente em uma nova aba dedicada.
              </p>
            </div>
          </div>

          {running && (
            <a
              href={javelitUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold shadow-lg shadow-amber-500/20 transition shrink-0"
            >
              Abrir Javelit Studio
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Live Modular Endpoints Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              Javelit Studio (Modular)
            </span>
            <span className="text-sm font-semibold text-amber-300 tabular-nums">
              {javelitUrl || 'Indisponível'}
            </span>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              Spring Boot API (Modular)
            </span>
            <span className="text-sm font-semibold text-emerald-300 tabular-nums">
              {backendUrl || 'Conectado via Proxy'}
            </span>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 px-4 py-3">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              IA Conectada
            </span>
            <span className="text-sm font-semibold text-violet-300">
              {status?.geminiConfigured ? `Google ${status.geminiModel}` : 'Motor Local'}
            </span>
          </div>
        </div>
      </div>

      {/* Capabilities Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <Layers className="w-5 h-5 text-emerald-400" />
          <h4 className="text-sm font-semibold text-white">Apache ECharts via Java</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Gráficos interativos de fluxo de caixa e distribuição por categoria construídos em Java puro com{' '}
            <code className="text-emerald-300">Jt.echarts(...)</code>.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <h4 className="text-sm font-semibold text-white">Simulador & Chat Gemini em Java</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sliders reativos de corte de gastos (<code className="text-violet-300">Jt.slider</code>) e consultas diretas ao{' '}
            <code className="text-violet-300">FinancialAiService</code>.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-2">
          <CheckCircle2 className="w-5 h-5 text-amber-400" />
          <h4 className="text-sm font-semibold text-white">Sincronização Instantânea</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Todo lançamento criado pelo React ou pelo Javelit é salvo no mesmo banco H2 e atualizado nos dois painéis imediatamente.
          </p>
        </div>
      </div>
    </div>
  );
}
