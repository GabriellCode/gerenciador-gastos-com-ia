import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Send } from 'lucide-react';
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
}

const DEFAULT_PROMPTS = [
  'Onde estou gastando mais neste mês?',
  'Como reduzir minhas despesas em 15%?',
  'Avalie meus gastos na regra 50/30/20',
  'Qual a previsão para o próximo mês?',
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#111315]">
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
      text: 'Olá. Posso responder perguntas sobre seus lançamentos, categorias, orçamentos e projeções do mês selecionado.',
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
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Não foi possível concluir a análise agora. Tente novamente.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Executive Summary */}
      <div className="surface-card rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#111315]">Resumo analítico do mês</h2>
            <p className="text-xs text-[#6B7078] mt-0.5">
              Leitura consolidada das suas entradas, saídas e limites
            </p>
          </div>

          <button
            onClick={() => loadDiagnosis(true)}
            disabled={loadingDiag}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F2F2EE] border border-[#DCDCD6] text-xs font-medium text-[#111315] transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDiag ? 'animate-spin' : ''}`} />
            Atualizar análise
          </button>
        </div>

        {loadingDiag ? (
          <div className="flex items-center gap-2 text-xs text-[#6B7078] py-3">
            <Loader2 className="w-4 h-4 animate-spin text-[#111315]" />
            Consolidando dados do período...
          </div>
        ) : (
          diagnosis && (
            <div className="space-y-4">
              <p className="text-sm text-[#2E3238] leading-relaxed">
                {diagnosis.executiveSummary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
                  <span className="text-[11px] text-[#6B7078] block">Índice financeiro</span>
                  <span className="text-lg font-bold text-[#111315] tabular-nums">
                    {diagnosis.healthScore}/100
                  </span>
                </div>
                <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
                  <span className="text-[11px] text-[#6B7078] block">Previsão próximo mês</span>
                  <span className="text-lg font-bold text-[#111315] tabular-nums">
                    {formatBRL(diagnosis.projectedNextMonthExpense)}
                  </span>
                </div>
                <div className="rounded-lg bg-[#F7F7F5] border border-[#E6E6E2] px-4 py-3">
                  <span className="text-[11px] text-[#6B7078] block">Economia potencial</span>
                  <span className="text-lg font-bold text-[#157F4B] tabular-nums">
                    {formatBRL(diagnosis.estimatedMonthlySavingsOpportunity)}/mês
                  </span>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Chat + Forecast & Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 surface-card rounded-xl flex flex-col h-[540px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ECECE8] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#111315]">Perguntas sobre suas finanças</h3>
              <p className="text-[11px] text-[#6B7078]">Baseado nos lançamentos do mês selecionado</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-[#FAFAF8]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#111315] text-white'
                      : 'bg-white border border-[#E6E6E2] text-[#2E3238]'
                  }`}
                >
                  {m.role === 'user' ? m.text : renderFormattedText(m.text)}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#6B7078]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analisando seus dados...
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#ECECE8] bg-white flex flex-wrap gap-1.5">
            {DEFAULT_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                disabled={sending}
                className="text-xs px-2.5 py-1 rounded-md bg-[#F7F7F5] hover:bg-[#ECECE6] border border-[#E6E6E2] text-[#42464D] transition cursor-pointer"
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
            className="p-3.5 border-t border-[#ECECE8] bg-white flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escreva uma pergunta sobre seus gastos ou metas..."
              className="flex-1 rounded-lg bg-[#F7F7F5] border border-[#E2E2DC] px-3.5 py-2 text-sm text-[#111315] placeholder:text-[#8A8F98] focus:bg-white focus:outline-none focus:border-[#111315]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111315] hover:bg-[#272B30] disabled:opacity-40 text-xs font-semibold text-white transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Enviar
            </button>
          </form>
        </div>

        <div className="xl:col-span-5 space-y-5">
          {diagnosis && <ForecastChart data={diagnosis.forecast} />}

          <div className="surface-card rounded-xl p-5 space-y-3">
            <h3 className="text-[15px] font-semibold text-[#111315]">Pontos de atenção</h3>
            {!diagnosis || diagnosis.insights.length === 0 ? (
              <p className="text-xs text-[#8A8F98]">
                Adicione lançamentos e orçamentos para visualizar alertas personalizados.
              </p>
            ) : (
              diagnosis.insights.map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-lg p-3.5 bg-[#FAFAF8] border border-[#E6E6E2] border-l-3"
                  style={{
                    borderLeftColor:
                      ins.severity === 'CRITICAL'
                        ? '#C83E3E'
                        : ins.severity === 'WARNING'
                        ? '#C98A2B'
                        : ins.severity === 'POSITIVE'
                        ? '#157F4B'
                        : '#2B4C7E',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111315]">{ins.title}</span>
                    {ins.potentialSavings > 0 && (
                      <span className="text-[11px] font-semibold text-[#157F4B] tabular-nums shrink-0">
                        -{formatBRL(ins.potentialSavings)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#52565E] mt-1 leading-relaxed">
                    {ins.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
