package com.finai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finai.dto.FinancialDtos.*;
import com.finai.model.PaymentMethod;
import com.finai.model.Transaction;
import com.finai.model.TransactionType;
import com.finai.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class FinancialAiService {

    private static final Locale PT_BR = Locale.of("pt", "BR");
    private static final List<String> KNOWN_CATEGORIES = List.of(
            "Alimentação", "Moradia", "Transporte", "Lazer", "Saúde",
            "Educação", "Assinaturas", "Compras", "Salário", "Freelance", "Investimentos", "Outros"
    );

    private final AnalyticsService analyticsService;
    private final TransactionRepository transactionRepository;
    private final GeminiClient geminiClient;
    private final ObjectMapper objectMapper;

    public FinancialAiService(AnalyticsService analyticsService,
                              TransactionRepository transactionRepository,
                              GeminiClient geminiClient,
                              ObjectMapper objectMapper) {
        this.analyticsService = analyticsService;
        this.transactionRepository = transactionRepository;
        this.geminiClient = geminiClient;
        this.objectMapper = objectMapper;
    }

    public AiDiagnosisResponse generateDiagnosis(String monthParam, boolean useLlmSummary) {
        DashboardSummary summary = analyticsService.getDashboardSummary(monthParam);
        if (summary.transactionCount() == 0) {
            return new AiDiagnosisResponse(
                    geminiClient.isConfigured(),
                    geminiClient.isConfigured() ? geminiClient.getModelName() : "Motor Analítico Local",
                    0,
                    "Ainda não há lançamentos registrados neste mês. Adicione suas receitas e despesas (manualmente ou usando a Entrada Inteligente com Gemini) para gerar análises, previsões e recomendações personalizadas.",
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    List.of(),
                    buildForecast(summary)
            );
        }

        List<AiInsight> insights = buildDeterministicInsights(summary);

        // Forecast next 2 months using weighted moving average + trend
        List<ForecastPoint> forecast = buildForecast(summary);
        BigDecimal projectedNext = forecast.stream()
                .filter(ForecastPoint::isForecast)
                .findFirst()
                .map(ForecastPoint::predictedExpense)
                .orElse(summary.totalExpense());

        BigDecimal savingsOpp = insights.stream()
                .map(AiInsight::potentialSavings)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        String executiveSummary = buildFallbackExecutiveSummary(summary, projectedNext, savingsOpp);
        boolean geminiUsed = false;

        if (useLlmSummary && geminiClient.isConfigured()) {
            String context = buildFinancialContextPrompt(summary, projectedNext, savingsOpp);
            String sysPrompt = """
                    Você é o FinAI, um consultor financeiro pessoal brasileiro experiente, direto e empático.
                    Analise os dados financeiros do mês do usuário e responda em português do Brasil com um resumo executivo claro em no máximo 3 frases curtas (sem markdown pesado), destacando o ponto forte, o principal ponto de atenção e uma ação prática imediata com valores em R$.
                    """;
            Optional<String> aiText = geminiClient.generateText(sysPrompt, context, false);
            if (aiText.isPresent()) {
                executiveSummary = aiText.get();
                geminiUsed = true;
            }
        }

        return new AiDiagnosisResponse(
                geminiClient.isConfigured(),
                geminiUsed ? geminiClient.getModelName() : (geminiClient.isConfigured() ? geminiClient.getModelName() + " (pronto)" : "Motor Analítico Local"),
                summary.financialHealthScore(),
                executiveSummary,
                projectedNext,
                savingsOpp,
                insights,
                forecast
        );
    }

    public AiChatResponse chat(AiChatRequest req) {
        DashboardSummary summary = analyticsService.getDashboardSummary(req.month());
        List<ForecastPoint> forecast = buildForecast(summary);
        BigDecimal projectedNext = forecast.stream()
                .filter(ForecastPoint::isForecast)
                .findFirst()
                .map(ForecastPoint::predictedExpense)
                .orElse(summary.totalExpense());

        String context = buildFinancialContextPrompt(summary, projectedNext, BigDecimal.ZERO);

        List<String> suggestions = List.of(
                "Onde estou gastando mais este mês?",
                "Como posso economizar R$ 500 por mês?",
                "Meus gastos cabem na regra 50/30/20?",
                "Qual a previsão de despesas para o próximo mês?"
        );

        if (geminiClient.isConfigured()) {
            String sysPrompt = """
                    Você é o FinAI, um assistente financeiro pessoal inteligente integrado ao Gerenciador de Gastos do usuário.
                    Regras:
                    - Responda sempre em português do Brasil, de forma clara, estruturada (bullet points curtos quando útil) e prática.
                    - Baseie-se SEMPRE nos números reais fornecidos no contexto financeiro do usuário (formatando valores em R$).
                    - Seja objetivo, acionável e nunca invente transações que não existem no contexto.
                    """;
            String userPrompt = context + "\n\nPergunta do usuário:\n" + req.message();
            Optional<String> geminiReply = geminiClient.generateText(sysPrompt, userPrompt, false);
            if (geminiReply.isPresent()) {
                return new AiChatResponse(geminiReply.get(), true, geminiClient.getModelName(), suggestions);
            }
        }

        // Intelligent local fallback when offline or without key
        String fallback = buildLocalChatReply(req.message(), summary, projectedNext);
        return new AiChatResponse(fallback, false, "Motor Analítico Local", suggestions);
    }

    public SmartParseResponse parseNaturalLanguage(String rawText) {
        String text = rawText == null ? "" : rawText.trim();
        if (text.isBlank()) {
            throw new IllegalArgumentException("Informe um texto para a IA interpretar.");
        }

        if (geminiClient.isConfigured()) {
            String sysPrompt = """
                    Você extrai dados de lançamentos financeiros em português do Brasil e retorna SOMENTE JSON válido.
                    Categorias permitidas: Alimentação, Moradia, Transporte, Lazer, Saúde, Educação, Assinaturas, Compras, Salário, Freelance, Investimentos, Outros.
                    Métodos permitidos (paymentMethod): PIX, CARTAO_CREDITO, CARTAO_DEBITO, BOLETO, TRANSFERENCIA, DINHEIRO.
                    Tipos permitidos (type): EXPENSE ou INCOME.
                    Data de referência hoje: %s.
                    Retorne JSON no formato exato:
                    {"description":"string curta limpa","amount":123.45,"type":"EXPENSE","category":"Alimentação","paymentMethod":"PIX","date":"YYYY-MM-DD","recurring":false,"notes":""}
                    """.formatted(LocalDate.now());

            Optional<String> rawJson = geminiClient.generateText(sysPrompt, "Texto do usuário: " + text, true);
            if (rawJson.isPresent()) {
                try {
                    String cleaned = stripCodeFences(rawJson.get());
                    JsonNode node = objectMapper.readTree(cleaned);
                    String desc = node.path("description").asText(text);
                    BigDecimal amount = BigDecimal.valueOf(node.path("amount").asDouble(0.0)).setScale(2, RoundingMode.HALF_UP);
                    TransactionType type = "INCOME".equalsIgnoreCase(node.path("type").asText("EXPENSE"))
                            ? TransactionType.INCOME : TransactionType.EXPENSE;
                    String category = normalizeCategory(node.path("category").asText("Outros"));
                    PaymentMethod pm = parsePaymentMethod(node.path("paymentMethod").asText("PIX"));
                    LocalDate date = parseDateSafe(node.path("date").asText(LocalDate.now().toString()));
                    boolean recurring = node.path("recurring").asBoolean(false);
                    String notes = node.path("notes").asText("Interpretado via Gemini IA");
                    if (amount.compareTo(BigDecimal.ZERO) > 0) {
                        return new SmartParseResponse(desc, amount, type, category, pm, date, recurring, notes, true, 0.95);
                    }
                } catch (Exception ignored) {
                    // Fallback below
                }
            }
        }

        return parseHeuristic(text);
    }

    public String suggestCategoryLocal(String description, TransactionType type) {
        String lower = description == null ? "" : description.toLowerCase(PT_BR);
        if (type == TransactionType.INCOME) {
            if (lower.contains("salário") || lower.contains("salario") || lower.contains("holerite")) return "Salário";
            if (lower.contains("freela") || lower.contains("projeto") || lower.contains("cliente")) return "Freelance";
            if (lower.contains("dividendo") || lower.contains("cdb") || lower.contains("rendimento") || lower.contains("tesouro")) return "Investimentos";
            return "Salário";
        }
        if (containsAny(lower, "mercado", "supermercado", "ifood", "restaurante", "almoço", "almoco", "jantar", "padaria", "café", "cafe", "lanche", "pizza", "hortifruti", "açougue"))
            return "Alimentação";
        if (containsAny(lower, "aluguel", "condomínio", "condominio", "energia", "luz", "água", "agua", "internet", "fibra", "gás", "iptu"))
            return "Moradia";
        if (containsAny(lower, "uber", "99", "combustível", "combustivel", "gasolina", "posto", "estacionamento", "metrô", "metro", "ônibus", "onibus", "pedágio"))
            return "Transporte";
        if (containsAny(lower, "farmácia", "farmacia", "médico", "medico", "academia", "smart fit", "consulta", "remédio", "remedio", "exame", "dentista"))
            return "Saúde";
        if (containsAny(lower, "curso", "alura", "livro", "faculdade", "escola", "udemy", "inglês", "ingles"))
            return "Educação";
        if (containsAny(lower, "netflix", "spotify", "icloud", "amazon prime", "youtube", "assinatura", "disney", "hbo", "google one", "chatgpt", "gemini"))
            return "Assinaturas";
        if (containsAny(lower, "cinema", "bar", "show", "viagem", "hotel", "balada", "lazer", "ingresso", "jogo", "steam"))
            return "Lazer";
        if (containsAny(lower, "amazon", "mercado livre", "shopee", "roupa", "tênis", "tenis", "shopping", "eletrônico", "periférico"))
            return "Compras";
        return "Outros";
    }

    private SmartParseResponse parseHeuristic(String text) {
        String lower = text.toLowerCase(PT_BR);
        // Extract monetary amount e.g. 58,90 or 1200.50 or R$ 45
        Pattern p = Pattern.compile("(?:r\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})*(?:,\\d{1,2})|\\d+(?:[.,]\\d{1,2})?)");
        Matcher m = p.matcher(lower);
        BigDecimal amount = BigDecimal.ZERO;
        if (m.find()) {
            String raw = m.group(1).replace(".", "").replace(",", ".");
            try {
                amount = new BigDecimal(raw).setScale(2, RoundingMode.HALF_UP);
            } catch (Exception ignored) {}
        }

        TransactionType type = containsAny(lower, "recebi", "salário", "salario", "freela", "ganhei", "dividendo", "entrada", "pix recebido")
                ? TransactionType.INCOME : TransactionType.EXPENSE;

        PaymentMethod pm = PaymentMethod.PIX;
        if (containsAny(lower, "crédito", "credito", "cartão", "cartao", "parcelado")) pm = PaymentMethod.CARTAO_CREDITO;
        else if (containsAny(lower, "débito", "debito")) pm = PaymentMethod.CARTAO_DEBITO;
        else if (containsAny(lower, "boleto")) pm = PaymentMethod.BOLETO;
        else if (containsAny(lower, "dinheiro", "espécie")) pm = PaymentMethod.DINHEIRO;
        else if (containsAny(lower, "ted", "transferência", "transferencia")) pm = PaymentMethod.TRANSFERENCIA;

        LocalDate date = LocalDate.now();
        if (lower.contains("ontem")) date = LocalDate.now().minusDays(1);
        else if (lower.contains("anteontem")) date = LocalDate.now().minusDays(2);

        boolean recurring = containsAny(lower, "mensal", "todo mês", "assinatura", "recorrente", "aluguel", "academia");
        String category = suggestCategoryLocal(text, type);
        String cleanDesc = text.replaceAll("(?i)(r\\$\\s*)?\\d+(?:[.,]\\d{1,2})?", "")
                .replaceAll("(?i)\\b(no|na|via|com|em|hoje|ontem|pix|crédito|credito|débito|debito|cartão|cartao|dinheiro|boleto|paguei|gastei|recebi)\\b", "")
                .replaceAll("\\s+", " ").trim();
        if (cleanDesc.length() < 3) cleanDesc = category + " — lançamento rápido";
        else cleanDesc = Character.toUpperCase(cleanDesc.charAt(0)) + cleanDesc.substring(1);

        return new SmartParseResponse(cleanDesc, amount.compareTo(BigDecimal.ZERO) > 0 ? amount : new BigDecimal("50.00"),
                type, category, pm, date, recurring, "Interpretado automaticamente", false, 0.78);
    }

    private List<AiInsight> buildDeterministicInsights(DashboardSummary summary) {
        List<AiInsight> insights = new ArrayList<>();

        // 1. Budget alerts
        for (BudgetStatus b : summary.budgetStatuses()) {
            if ("EXCEEDED".equals(b.status())) {
                BigDecimal excess = b.spent().subtract(b.monthlyLimit());
                insights.add(new AiInsight(
                        "budget-exceeded-" + b.category(),
                        "Orçamento excedido em " + b.category(),
                        String.format("Você gastou %s (%.0f%% do limite de %s). Reduzir gastos discricionários aqui recupera %s.",
                                brl(b.spent()), b.usagePercent(), brl(b.monthlyLimit()), brl(excess)),
                        "CRITICAL", b.category(), excess
                ));
            } else if ("WARNING".equals(b.status())) {
                insights.add(new AiInsight(
                        "budget-warn-" + b.category(),
                        b.category() + " próximo do teto (" + String.format("%.0f%%", b.usagePercent()) + ")",
                        String.format("Restam apenas %s no orçamento de %s neste mês.", brl(b.remaining()), b.category()),
                        "WARNING", b.category(), b.spent().multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP)
                ));
            }
        }

        // 2. Top spending category concentration
        if (!summary.categoryBreakdown().isEmpty()) {
            CategoryBreakdown top = summary.categoryBreakdown().get(0);
            if (top.percentage() >= 30.0) {
                insights.add(new AiInsight(
                        "top-cat-" + top.category(),
                        "Concentração de gastos em " + top.category(),
                        String.format("%s representa %.1f%% das suas despesas totais (%s). Otimizar 10%% economiza %s/mês.",
                                top.category(), top.percentage(), brl(top.amount()),
                                brl(top.amount().multiply(new BigDecimal("0.10")))),
                        "INFO", top.category(), top.amount().multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP)
                ));
            }
        }

        // 3. Savings rate evaluation
        if (summary.savingsRate() >= 20.0) {
            insights.add(new AiInsight(
                    "savings-positive",
                    "Excelente taxa de poupança (" + String.format("%.1f%%", summary.savingsRate()) + ")",
                    String.format("Você está poupando %s neste mês, superando a meta recomendada de 20%% da regra 50/30/20!",
                            brl(summary.netBalance())),
                    "POSITIVE", "Economia", BigDecimal.ZERO
            ));
        } else {
            BigDecimal targetSavings = summary.totalIncome().multiply(new BigDecimal("0.20"));
            BigDecimal gap = targetSavings.subtract(summary.netBalance()).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            insights.add(new AiInsight(
                    "savings-opportunity",
                    "Taxa de poupança abaixo de 20%",
                    String.format("Sua taxa atual é %.1f%%. Faltam %s para atingir o ideal de 20%% de reserva mensal.",
                            summary.savingsRate(), brl(gap)),
                    "WARNING", "Economia", gap
            ));
        }

        // 4. Month over month spike
        if (summary.expenseChangePercent() > 10.0) {
            insights.add(new AiInsight(
                    "mom-spike",
                    "Alta de " + String.format("+%.1f%%", summary.expenseChangePercent()) + " nas despesas",
                    "Seus gastos cresceram acima da média em relação ao mês anterior. Vale revisar compras parceladas e delivery.",
                    "WARNING", "Geral", summary.totalExpense().multiply(new BigDecimal("0.08")).setScale(2, RoundingMode.HALF_UP)
            ));
        }

        return insights.stream().limit(5).toList();
    }

    private List<ForecastPoint> buildForecast(DashboardSummary summary) {
        List<ForecastPoint> points = new ArrayList<>();
        List<MonthlySeriesPoint> series = summary.monthlySeries();
        for (MonthlySeriesPoint p : series) {
            points.add(new ForecastPoint(p.label(), p.expense(), p.expense(), false));
        }

        // Weighted average + mild linear trend of last 4 months
        List<BigDecimal> recent = series.stream().map(MonthlySeriesPoint::expense).toList();
        BigDecimal avg = recent.isEmpty() ? BigDecimal.ZERO
                : recent.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(recent.size()), 2, RoundingMode.HALF_UP);

        BigDecimal last = recent.isEmpty() ? BigDecimal.ZERO : recent.get(recent.size() - 1);
        BigDecimal slope = recent.size() >= 2
                ? last.subtract(recent.get(0)).divide(BigDecimal.valueOf(recent.size()), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        YearMonth baseYm = analyticsService.parseMonthOrCurrent(summary.month());
        for (int i = 1; i <= 2; i++) {
            YearMonth nextYm = baseYm.plusMonths(i);
            String shortMonth = nextYm.getMonth().getDisplayName(TextStyle.SHORT, PT_BR).replace(".", "");
            shortMonth = shortMonth.substring(0, 1).toUpperCase(PT_BR) + shortMonth.substring(1);
            String label = shortMonth + "/" + String.valueOf(nextYm.getYear()).substring(2) + " (IA)";
            BigDecimal pred = avg.multiply(new BigDecimal("0.6"))
                    .add(last.multiply(new BigDecimal("0.4")))
                    .add(slope.multiply(BigDecimal.valueOf(i * 0.35)))
                    .max(BigDecimal.ZERO)
                    .setScale(2, RoundingMode.HALF_UP);
            points.add(new ForecastPoint(label, null, pred, true));
        }
        return points;
    }

    private String buildFinancialContextPrompt(DashboardSummary s, BigDecimal projectedNext, BigDecimal savingsOpp) {
        StringBuilder sb = new StringBuilder();
        sb.append("RESUMO FINANCEIRO DO MÊS ").append(s.month()).append(":\n");
        sb.append("- Receitas totais: ").append(brl(s.totalIncome())).append("\n");
        sb.append("- Despesas totais: ").append(brl(s.totalExpense())).append("\n");
        sb.append("- Saldo líquido: ").append(brl(s.netBalance())).append("\n");
        sb.append("- Taxa de poupança: ").append(String.format("%.1f%%", s.savingsRate())).append("\n");
        sb.append("- Variação despesas vs mês anterior: ").append(String.format("%+.1f%%", s.expenseChangePercent())).append("\n");
        sb.append("- Score de saúde financeira: ").append(s.financialHealthScore()).append("/100 (").append(s.healthLabel()).append(")\n");
        sb.append("- Projeção de despesas próximo mês: ").append(brl(projectedNext)).append("\n");
        if (savingsOpp.compareTo(BigDecimal.ZERO) > 0) {
            sb.append("- Oportunidade estimada de economia: ").append(brl(savingsOpp)).append("\n");
        }
        sb.append("\nGASTOS POR CATEGORIA:\n");
        for (CategoryBreakdown c : s.categoryBreakdown()) {
            sb.append(String.format("  * %s: %s (%.1f%% do total | limite orçamento: %s | uso: %.0f%%)\n",
                    c.category(), brl(c.amount()), c.percentage(),
                    c.budgetLimit().compareTo(BigDecimal.ZERO) > 0 ? brl(c.budgetLimit()) : "sem limite",
                    c.budgetUsagePercent()));
        }
        sb.append("\nHISTÓRICO 6 MESES:\n");
        for (MonthlySeriesPoint m : s.monthlySeries()) {
            sb.append(String.format("  * %s: Receita %s | Despesa %s | Saldo %s\n",
                    m.label(), brl(m.income()), brl(m.expense()), brl(m.balance())));
        }

        YearMonth ym = analyticsService.parseMonthOrCurrent(s.month());
        List<Transaction> topExpenses = transactionRepository
                .findByDateBetweenOrderByDateDescIdDesc(ym.atDay(1), ym.atEndOfMonth())
                .stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .sorted(Comparator.comparing(Transaction::getAmount).reversed())
                .limit(6)
                .toList();
        sb.append("\nMAIORES DESPESAS DO MÊS:\n");
        for (Transaction t : topExpenses) {
            sb.append(String.format("  * %s (%s): %s em %s [%s]\n",
                    t.getDescription(), t.getCategory(), brl(t.getAmount()), t.getDate(), t.getPaymentMethod().getLabel()));
        }
        return sb.toString();
    }

    private String buildFallbackExecutiveSummary(DashboardSummary s, BigDecimal projectedNext, BigDecimal savingsOpp) {
        String topCat = s.categoryBreakdown().isEmpty() ? "Nenhuma" : s.categoryBreakdown().get(0).category();
        return String.format(
                "No mês %s você acumulou %s em receitas e %s em despesas (saldo de %s, taxa de economia de %.1f%%). " +
                "Sua maior categoria de gasto é %s e a projeção para o próximo mês é de %s. " +
                "Com pequenos ajustes nos itens acima do orçamento, há potencial de economizar cerca de %s/mês.",
                s.month(), brl(s.totalIncome()), brl(s.totalExpense()), brl(s.netBalance()),
                s.savingsRate(), topCat, brl(projectedNext), brl(savingsOpp)
        );
    }

    private String buildLocalChatReply(String message, DashboardSummary s, BigDecimal projectedNext) {
        String q = message.toLowerCase(PT_BR);
        if (q.contains("previs") || q.contains("próximo") || q.contains("proximo")) {
            return String.format("Com base nos últimos 6 meses, sua previsão de despesas para o próximo mês é de **%s** (mês atual: %s). " +
                    "Mantendo suas receitas no patamar de %s, seu saldo projetado será positivo em %s.",
                    brl(projectedNext), brl(s.totalExpense()), brl(s.totalIncome()),
                    brl(s.totalIncome().subtract(projectedNext)));
        }
        if (q.contains("economiz") || q.contains("cortar") || q.contains("reduz")) {
            StringBuilder sb = new StringBuilder("Aqui estão os pontos de maior impacto para economizar neste mês:\n");
            s.categoryBreakdown().stream().limit(3).forEach(c ->
                    sb.append(String.format("- **%s**: %s (%.1f%% dos gastos) — um corte de 15%% economiza **%s/mês**.\n",
                            c.category(), brl(c.amount()), c.percentage(),
                            brl(c.amount().multiply(new BigDecimal("0.15"))))));
            return sb.toString();
        }
        String topCats = s.categoryBreakdown().stream().limit(3)
                .map(c -> String.format("**%s** (%s)", c.category(), brl(c.amount())))
                .collect(Collectors.joining(", "));
        return String.format("Resumo do mês %s: Receitas de **%s**, Despesas de **%s** e Saldo de **%s** (taxa de poupança de **%.1f%%**, saúde financeira **%d/100**). Suas principais categorias são: %s.",
                s.month(), brl(s.totalIncome()), brl(s.totalExpense()), brl(s.netBalance()),
                s.savingsRate(), s.financialHealthScore(), topCats);
    }

    private String stripCodeFences(String raw) {
        String s = raw.trim();
        if (s.startsWith("```")) {
            int firstNewline = s.indexOf('\n');
            if (firstNewline > 0) s = s.substring(firstNewline + 1);
            if (s.endsWith("```")) s = s.substring(0, s.length() - 3);
        }
        return s.trim();
    }

    private String normalizeCategory(String cat) {
        return KNOWN_CATEGORIES.stream()
                .filter(k -> k.equalsIgnoreCase(cat))
                .findFirst()
                .orElse("Outros");
    }

    private PaymentMethod parsePaymentMethod(String pm) {
        try {
            return PaymentMethod.valueOf(pm.toUpperCase(Locale.ROOT).trim());
        } catch (Exception e) {
            return PaymentMethod.PIX;
        }
    }

    private LocalDate parseDateSafe(String iso) {
        try {
            return LocalDate.parse(iso.trim());
        } catch (Exception e) {
            return LocalDate.now();
        }
    }

    private boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }

    public static String brl(BigDecimal value) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(PT_BR);
        return nf.format(value != null ? value : BigDecimal.ZERO);
    }
}
