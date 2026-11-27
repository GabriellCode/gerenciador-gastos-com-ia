package com.finai.javelit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.finai.config.RuntimeEndpointsRegistry;
import com.finai.dto.FinancialDtos.*;
import com.finai.model.Transaction;
import com.finai.repository.TransactionRepository;
import com.finai.service.AnalyticsService;
import com.finai.service.FinancialAiService;
import io.javelit.core.Jt;
import io.javelit.core.Server;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.*;

@Component
public class JavelitStudioRunner {

    private static final Logger log = LoggerFactory.getLogger(JavelitStudioRunner.class);

    private final AnalyticsService analyticsService;
    private final FinancialAiService aiService;
    private final TransactionRepository transactionRepository;
    private final ObjectMapper objectMapper;
    private final RuntimeEndpointsRegistry endpointsRegistry;
    private final boolean enabled;
    private final int configuredPort;

    private Server server;
    private volatile int activePort = 0;
    private volatile boolean running = false;

    public JavelitStudioRunner(
            AnalyticsService analyticsService,
            FinancialAiService aiService,
            TransactionRepository transactionRepository,
            ObjectMapper objectMapper,
            RuntimeEndpointsRegistry endpointsRegistry,
            @Value("${finai.javelit.enabled:true}") boolean enabled,
            @Value("${finai.javelit.port:0}") int configuredPort) {
        this.analyticsService = analyticsService;
        this.aiService = aiService;
        this.transactionRepository = transactionRepository;
        this.objectMapper = objectMapper;
        this.endpointsRegistry = endpointsRegistry;
        this.enabled = enabled;
        this.configuredPort = configuredPort;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        if (!enabled) {
            log.info("Javelit Studio disabled via configuration.");
            endpointsRegistry.registerJavelit(0, false);
            return;
        }
        try {
            this.activePort = RuntimeEndpointsRegistry.resolveAvailablePort(configuredPort);
            this.server = Server.builder(this::renderApp, activePort).build();
            this.server.start();
            this.running = true;
            endpointsRegistry.registerJavelit(activePort, true);
            log.info("FinAI Javelit Studio running at {}", endpointsRegistry.getJavelitUrl());
        } catch (Exception e) {
            this.running = false;
            endpointsRegistry.registerJavelit(0, false);
            log.error("Failed to start embedded Javelit Studio: {}", e.getMessage(), e);
        }
    }

    @PreDestroy
    public void stop() {
        if (this.server != null && this.running) {
            try {
                this.server.stop();
                this.running = false;
                endpointsRegistry.registerJavelit(0, false);
                log.info("Javelit Studio stopped.");
            } catch (Exception e) {
                log.warn("Error stopping Javelit Studio: {}", e.getMessage());
            }
        }
    }

    public boolean isEnabled() { return enabled; }
    public boolean isRunning() { return running; }
    public int getPort() { return activePort; }

    public record TxRow(String data, String descricao, String categoria, String tipo, String metodo, String valor) {}

    private void renderApp() {
        Jt.title("FinAI — Javelit Analytics Studio").use();
        Jt.markdown("Painel interativo em **Java 22 + Javelit + Spring Boot + Google Gemini** conectado ao mesmo banco H2 do frontend React.").use();

        List<String> months = analyticsService.getAvailableMonths();
        String selectedMonth = Jt.selectbox("Mês de referência", months).use();
        DashboardSummary summary = analyticsService.getDashboardSummary(selectedMonth);

        // KPI Row
        var kpis = Jt.columns(4).use();
        Jt.markdown("**Receitas**\n### " + FinancialAiService.brl(summary.totalIncome())).use(kpis.col(0));
        Jt.markdown("**Despesas**\n### " + FinancialAiService.brl(summary.totalExpense())).use(kpis.col(1));
        Jt.markdown("**Saldo Líquido**\n### " + FinancialAiService.brl(summary.netBalance())).use(kpis.col(2));
        Jt.markdown("**Saúde Financeira**\n### " + summary.financialHealthScore() + "/100 (" + summary.healthLabel() + ")").use(kpis.col(3));

        var tabs = Jt.tabs(List.of("Gráficos Interativos", "Consultor Gemini & Simulador", "Transações & Cadastro IA")).use();

        // TAB 1: Interactive ECharts
        var tabCharts = tabs.tab("Gráficos Interativos");
        Jt.subheader("Fluxo de Caixa — Últimos 6 Meses").use(tabCharts);
        Jt.echarts(buildMonthlyCashflowChartJson(summary)).use(tabCharts);

        Jt.subheader("Distribuição de Gastos por Categoria").use(tabCharts);
        Jt.echarts(buildCategoryPieChartJson(summary)).use(tabCharts);

        // TAB 2: AI & Savings Simulator
        var tabAi = tabs.tab("Consultor Gemini & Simulador");
        Jt.subheader("Simulador de Corte de Gastos").use(tabAi);
        double cutPercent = Jt.slider("Percentual de redução nas despesas variáveis (%)")
                .min(5).max(40).value(15).step(5).use(tabAi);

        BigDecimal monthlySaved = summary.totalExpense()
                .multiply(BigDecimal.valueOf(cutPercent / 100.0))
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal yearlySaved = monthlySaved.multiply(BigDecimal.valueOf(12));

        Jt.success(String.format("Reduzindo %.0f%% dos gastos, você economiza **%s/mês** (**%s/ano**)!",
                cutPercent, FinancialAiService.brl(monthlySaved), FinancialAiService.brl(yearlySaved))).use(tabAi);

        Jt.subheader("Pergunte ao Consultor Gemini").use(tabAi);
        String question = Jt.textInput("Sua pergunta financeira")
                .placeholder("Ex.: Onde posso economizar R$ 400 neste mês?")
                .use(tabAi);
        if (Jt.button("Consultar Gemini IA").use(tabAi)) {
            if (question != null && !question.isBlank()) {
                AiChatResponse reply = aiService.chat(new AiChatRequest(question, selectedMonth));
                Jt.info("**[" + reply.model() + "]**\n\n" + reply.reply()).use(tabAi);
            } else {
                Jt.warning("Digite uma pergunta para consultar o Gemini.").use(tabAi);
            }
        }

        // TAB 3: Live Transactions & Smart Parse
        var tabTx = tabs.tab("Transações & Cadastro IA");
        Jt.subheader("Lançamento Rápido por Linguagem Natural (Gemini)").use(tabTx);
        String nlInput = Jt.textInput("Descreva o gasto ou receita")
                .placeholder("Ex.: Almoço executivo 62,50 no pix")
                .use(tabTx);
        if (Jt.button("Interpretar e Salvar com IA").use(tabTx) && nlInput != null && !nlInput.isBlank()) {
            SmartParseResponse parsed = aiService.parseNaturalLanguage(nlInput);
            Transaction saved = transactionRepository.save(new Transaction(
                    parsed.description(), parsed.amount(), parsed.type(), parsed.category(),
                    parsed.paymentMethod(), parsed.date(), parsed.recurring(), true, parsed.notes()
            ));
            Jt.success("Lançamento salvo: " + saved.getDescription() + " (" + FinancialAiService.brl(saved.getAmount()) + " em " + saved.getCategory() + ")").use(tabTx);
        }

        Jt.subheader("Lançamentos de " + selectedMonth).use(tabTx);
        YearMonth ym = analyticsService.parseMonthOrCurrent(selectedMonth);
        List<TxRow> rows = transactionRepository
                .findByDateBetweenOrderByDateDescIdDesc(ym.atDay(1), ym.atEndOfMonth())
                .stream()
                .map(t -> new TxRow(
                        t.getDate().toString(),
                        t.getDescription(),
                        t.getCategory(),
                        t.getType().name().equals("INCOME") ? "Receita" : "Despesa",
                        t.getPaymentMethod().getLabel(),
                        FinancialAiService.brl(t.getAmount())
                ))
                .toList();
        Jt.table(rows).use(tabTx);
    }

    private String buildMonthlyCashflowChartJson(DashboardSummary summary) {
        try {
            List<String> labels = summary.monthlySeries().stream().map(MonthlySeriesPoint::label).toList();
            List<BigDecimal> incomes = summary.monthlySeries().stream().map(MonthlySeriesPoint::income).toList();
            List<BigDecimal> expenses = summary.monthlySeries().stream().map(MonthlySeriesPoint::expense).toList();
            List<BigDecimal> balances = summary.monthlySeries().stream().map(MonthlySeriesPoint::balance).toList();

            Map<String, Object> option = new LinkedHashMap<>();
            option.put("tooltip", Map.of("trigger", "axis"));
            option.put("legend", Map.of("data", List.of("Receitas", "Despesas", "Saldo"), "bottom", 0));
            option.put("grid", Map.of("left", "4%", "right", "4%", "bottom", "14%", "containLabel", true));
            option.put("xAxis", Map.of("type", "category", "data", labels));
            option.put("yAxis", Map.of("type", "value"));
            option.put("series", List.of(
                    Map.of("name", "Receitas", "type", "bar", "data", incomes, "itemStyle", Map.of("color", "#10b981", "borderRadius", List.of(6, 6, 0, 0))),
                    Map.of("name", "Despesas", "type", "bar", "data", expenses, "itemStyle", Map.of("color", "#f43f5e", "borderRadius", List.of(6, 6, 0, 0))),
                    Map.of("name", "Saldo", "type", "line", "smooth", true, "data", balances, "itemStyle", Map.of("color", "#8b5cf6"))
            ));
            return objectMapper.writeValueAsString(option);
        } catch (Exception e) {
            return "{}";
        }
    }

    private String buildCategoryPieChartJson(DashboardSummary summary) {
        try {
            List<Map<String, Object>> data = summary.categoryBreakdown().stream()
                    .map(c -> Map.<String, Object>of("name", c.category(), "value", c.amount()))
                    .toList();
            Map<String, Object> option = new LinkedHashMap<>();
            option.put("tooltip", Map.of("trigger", "item", "formatter", "{b}: R$ {c} ({d}%)"));
            option.put("legend", Map.of("bottom", 0));
            option.put("series", List.of(Map.of(
                    "name", "Despesas",
                    "type", "pie",
                    "radius", List.of("42%", "72%"),
                    "avoidLabelOverlap", true,
                    "itemStyle", Map.of("borderRadius", 8, "borderColor", "#fff", "borderWidth", 2),
                    "data", data
            )));
            return objectMapper.writeValueAsString(option);
        } catch (Exception e) {
            return "{}";
        }
    }
}
