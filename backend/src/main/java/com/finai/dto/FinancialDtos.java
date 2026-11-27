package com.finai.dto;

import com.finai.model.PaymentMethod;
import com.finai.model.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class FinancialDtos {

    private FinancialDtos() {}

    public record DashboardSummary(
            String month,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            BigDecimal netBalance,
            double savingsRate,
            double expenseChangePercent,
            double incomeChangePercent,
            int transactionCount,
            int financialHealthScore,
            String healthLabel,
            List<MonthlySeriesPoint> monthlySeries,
            List<CategoryBreakdown> categoryBreakdown,
            List<DailySpendingPoint> dailySpending,
            List<PaymentBreakdown> paymentBreakdown,
            List<BudgetStatus> budgetStatuses
    ) {}

    public record MonthlySeriesPoint(
            String month,
            String label,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal balance
    ) {}

    public record CategoryBreakdown(
            String category,
            BigDecimal amount,
            double percentage,
            BigDecimal budgetLimit,
            double budgetUsagePercent,
            int count
    ) {}

    public record DailySpendingPoint(
            String day,
            LocalDate date,
            BigDecimal expense,
            BigDecimal income
    ) {}

    public record PaymentBreakdown(
            String method,
            String label,
            BigDecimal amount,
            double percentage,
            int count
    ) {}

    public record BudgetStatus(
            Long id,
            String category,
            BigDecimal monthlyLimit,
            BigDecimal spent,
            BigDecimal remaining,
            double usagePercent,
            int alertThresholdPercent,
            String status // OK, WARNING, EXCEEDED
    ) {}

    public record AiInsight(
            String id,
            String title,
            String description,
            String severity, // POSITIVE, INFO, WARNING, CRITICAL
            String category,
            BigDecimal potentialSavings
    ) {}

    public record AiDiagnosisResponse(
            boolean geminiActive,
            String modelName,
            int healthScore,
            String executiveSummary,
            BigDecimal projectedNextMonthExpense,
            BigDecimal estimatedMonthlySavingsOpportunity,
            List<AiInsight> insights,
            List<ForecastPoint> forecast
    ) {}

    public record ForecastPoint(
            String label,
            BigDecimal actualExpense,
            BigDecimal predictedExpense,
            boolean isForecast
    ) {}

    public record AiChatRequest(
            String message,
            String month
    ) {}

    public record AiChatResponse(
            String reply,
            boolean usedGemini,
            String model,
            List<String> suggestedQuestions
    ) {}

    public record SmartParseRequest(String text) {}

    public record SmartParseResponse(
            String description,
            BigDecimal amount,
            TransactionType type,
            String category,
            PaymentMethod paymentMethod,
            LocalDate date,
            boolean recurring,
            String notes,
            boolean usedGemini,
            double confidence
    ) {}

    public record BudgetUpdateRequest(
            String category,
            BigDecimal monthlyLimit,
            Integer alertThresholdPercent
    ) {}

    public record SystemStatusResponse(
            boolean backendOnline,
            int backendPort,
            String backendUrl,
            boolean javelitEnabled,
            boolean javelitRunning,
            int javelitPort,
            String javelitUrl,
            boolean geminiConfigured,
            String geminiModel
    ) {}
}
