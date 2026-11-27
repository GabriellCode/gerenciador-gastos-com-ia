import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  TrendingDown,
  User,
} from 'lucide-react';
import type { AiDiagnosisResponse } from '../types/finance';
import { api } from '../services/api';
import { formatBRL } from '../utils/format';
import { ForecastChart } from './charts/ForecastChart';

interface Props {
  selectedMonth: string;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  model?: string;
}

const DEFAULT_PROMPTS = [
  'Onde posso economizar pelo menos R$ 400 neste mês?',
  'Avalie meus gastos segundo a regra 50/30/20',
  'Quais categorias estão mais próximas de estourar o orçamento?',
  'Qual a previsão de gastos para o próximo mês?',
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AiAdvisorView({ selectedMonth }: Props) {
  const [diagnosis, setDiagnosis] = useState<AiDiagnosisResponse | null>(null);
  const [loadingDiag, setLoadingDiag] = useState(true);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Olá! Sou o **FinAI** com **Google Gemini** conectado em tempo real às suas receitas, despesas e orçamentos. Pergunte qualquer coisa sobre suas finanças!',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadDiagnosis = async (useLlm = true) => {
    setLoadingDiag(true);
    try {
      const res = await api.getAiDiagnosis(selectedMonth, useLlm);
      setDiagnosis(res);
    } finally {
      setLoadingDiag(false);
    }
  };

  useEffect(() => {
    loadDiagnosis(true);
  }, [selectedMonth]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: content }]);
    setSending(true);
    try {
      const res = await api.chatWithAi(content, selectedMonth);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, model: res.model },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Não consegui consultar a IA agora. Tente novamente em instantes.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive AI Summary */}
      <div className="glass-panel rounded-2xl p-6 bg-gradient-to-br from-violet-500/15 via-slate-900/90 to-indigo-500/10 border-violet-500/25">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Diagnóstico Executivo com Gemini IA</h2>
              <p className="text-xs text-slate-400">
                Motor ativo:{' '}
                <span className="text-violet-300 font-semibold">
                  {diagnosis?.modelName ?? 'Carregando...'}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={() => loadDiagnosis(true)}
            disabled={loadingDiag}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600/80 hover:bg-violet-500 text-xs font-semibold text-white transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDiag ? 'animate-spin' : ''}`} />
            Regerar Análise IA
          </button>
        </div>

        {loadingDiag ? (
          <div className="flex items-center gap-2.5 text-sm text-slate-300 py-4">
            <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
            Consultando Google Gemini com seu contexto financeiro real...
          </div>
        ) : (
          diagnosis && (
            <div className="space-y-4">
              <p className="text-sm md:text-base text-slate-200 leading-relaxed">
                {diagnosis.executiveSummary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3">
                  <span className="text-xs text-slate-400 block">Saúde Financeira</span>
                  <span className="text-xl font-bold text-emerald-400 tabular-nums">
                    {diagnosis.healthScore}/100
                  </span>
                </div>
                <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3">
                  <span className="text-xs text-slate-400 block">Previsão Próximo Mês</span>
                  <span className="text-xl font-bold text-violet-300 tabular-nums">
                    {formatBRL(diagnosis.projectedNextMonthExpense)}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-950/60 border border-slate-800 px-4 py-3">
                  <span className="text-xs text-slate-400 block">Potencial de Economia</span>
                  <span className="text-xl font-bold text-amber-300 tabular-nums">
                    {formatBRL(diagnosis.estimatedMonthlySavingsOpportunity)}/mês
                  </span>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Main Grid: Chat + Insights & Forecast */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Gemini Chat */}
        <div className="xl:col-span-7 glass-panel rounded-2xl flex flex-col h-[560px] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-violet-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">Chat com Consultor Gemini</h3>
                <p className="text-[11px] text-slate-400">Respostas baseadas nos seus números reais</p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              Online
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    m.role === 'user'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-violet-500/20 text-violet-300'
                  }`}
                >
                  {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-emerald-500/15 border border-emerald-500/25 text-white'
                      : 'bg-slate-900/90 border border-slate-800 text-slate-200'
                  }`}
                >
                  {renderFormattedText(m.text)}
                  {m.model && (
                    <div className="text-[10px] text-slate-500 mt-2">Respondido por {m.model}</div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-violet-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Gemini está analisando suas finanças...
              </div>
            )}
          </div>

          {/* Prompt chips */}
          <div className="px-4 py-2.5 border-t border-slate-800/70 flex flex-wrap gap-1.5">
            {DEFAULT_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                disabled={sending}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 whitespace-nowrap transition"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-slate-800/80 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte ao Gemini sobre seus gastos, metas ou investimentos..."
              className="flex-1 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-sm font-semibold text-white transition"
            >
              <Send className="w-4 h-4" />
              Enviar
            </button>
          </form>
        </div>

        {/* Right column: Forecast Chart + Insights */}
        <div className="xl:col-span-5 space-y-5">
          {diagnosis && <ForecastChart data={diagnosis.forecast} />}

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-white">Alertas & Oportunidades</h3>
            {diagnosis?.insights.map((ins) => (
              <div
                key={ins.id}
                className={`rounded-xl p-3.5 border ${
                  ins.severity === 'CRITICAL'
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : ins.severity === 'WARNING'
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : ins.severity === 'POSITIVE'
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {ins.severity === 'POSITIVE' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 ${
                          ins.severity === 'CRITICAL'
                            ? 'text-rose-400'
                            : ins.severity === 'WARNING'
                            ? 'text-amber-400'
                            : 'text-sky-400'
                        }`}
                      />
                    )}
                    <span className="text-sm font-semibold text-white">{ins.title}</span>
                  </div>
                  {ins.potentialSavings > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 shrink-0 tabular-nums">
                      <TrendingDown className="w-3 h-3" />
                      {formatBRL(ins.potentialSavings)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {ins.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
