package com.finai.service;

import com.finai.dto.FinancialDtos.*;
import com.finai.model.Budget;
import com.finai.model.PaymentMethod;
import com.finai.model.Transaction;
import com.finai.model.TransactionType;
import com.finai.repository.BudgetRepository;
import com.finai.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private static final Locale PT_BR = Locale.of("pt", "BR");

    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;

    public AnalyticsService(TransactionRepository transactionRepository, BudgetRepository budgetRepository) {
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
    }

    public YearMonth parseMonthOrCurrent(String monthParam) {
        if (monthParam == null || monthParam.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(monthParam.trim());
        } catch (Exception e) {
            return YearMonth.now();
        }
    }

    public List<String> getAvailableMonths() {
        List<Transaction> all = transactionRepository.findAllByOrderByDateDescIdDesc();
        Set<YearMonth> months = new TreeSet<>(Comparator.reverseOrder());
        months.add(YearMonth.now());
        for (Transaction t : all) {
            months.add(YearMonth.from(t.getDate()));
        }
        return months.stream().map(YearMonth::toString).toList();
    }

    public DashboardSummary getDashboardSummary(String monthParam) {
        YearMonth target = parseMonthOrCurrent(monthParam);
        YearMonth previous = target.minusMonths(1);

        List<Transaction> currentTxs = transactionRepository.findByDateBetweenOrderByDateDescIdDesc(
                target.atDay(1), target.atEndOfMonth());
        List<Transaction> prevTxs = transactionRepository.findByDateBetweenOrderByDateDescIdDesc(
                previous.atDay(1), previous.atEndOfMonth());
        List<Budget> budgets = budgetRepository.findAll();
        Map<String, Budget> budgetByCat = budgets.stream()
                .collect(Collectors.toMap(b -> b.getCategory().toLowerCase(PT_BR), b -> b, (a, b) -> a));

        BigDecimal totalIncome = sumByType(currentTxs, TransactionType.INCOME);
        BigDecimal totalExpense = sumByType(currentTxs, TransactionType.EXPENSE);
        BigDecimal netBalance = totalIncome.subtract(totalExpense);

        BigDecimal prevIncome = sumByType(prevTxs, TransactionType.INCOME);
        BigDecimal prevExpense = sumByType(prevTxs, TransactionType.EXPENSE);

        double savingsRate = totalIncome.compareTo(BigDecimal.ZERO) > 0
                ? netBalance.multiply(BigDecimal.valueOf(100))
                .divide(totalIncome, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        double expenseChange = percentChange(prevExpense, totalExpense);
        double incomeChange = percentChange(prevIncome, totalIncome);

        // 6-month series ending at target
        List<MonthlySeriesPoint> monthlySeries = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = target.minusMonths(i);
            List<Transaction> mTxs = transactionRepository.findByDateBetweenOrderByDateDescIdDesc(
                    ym.atDay(1), ym.atEndOfMonth());
            BigDecimal mInc = sumByType(mTxs, TransactionType.INCOME);
            BigDecimal mExp = sumByType(mTxs, TransactionType.EXPENSE);
            String shortMonth = ym.getMonth().getDisplayName(TextStyle.SHORT, PT_BR).replace(".", "");
            shortMonth = shortMonth.substring(0, 1).toUpperCase(PT_BR) + shortMonth.substring(1);
            String label = shortMonth + "/" + String.valueOf(ym.getYear()).substring(2);
            monthlySeries.add(new MonthlySeriesPoint(ym.toString(), label, mInc, mExp, mInc.subtract(mExp)));
        }

        // Category breakdown (expenses only)
        Map<String, List<Transaction>> expByCat = currentTxs.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .collect(Collectors.groupingBy(Transaction::getCategory));

        List<CategoryBreakdown> categoryBreakdown = expByCat.entrySet().stream()
                .map(entry -> {
                    String cat = entry.getKey();
                    BigDecimal sum = entry.getValue().stream()
                            .map(Transaction::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    double pct = totalExpense.compareTo(BigDecimal.ZERO) > 0
                            ? sum.multiply(BigDecimal.valueOf(100)).divide(totalExpense, 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    Budget b = budgetByCat.get(cat.toLowerCase(PT_BR));
                    BigDecimal limit = b != null ? b.getMonthlyLimit() : BigDecimal.ZERO;
                    double usage = limit.compareTo(BigDecimal.ZERO) > 0
                            ? sum.multiply(BigDecimal.valueOf(100)).divide(limit, 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new CategoryBreakdown(cat, sum, pct, limit, usage, entry.getValue().size());
                })
                .sorted(Comparator.comparing(CategoryBreakdown::amount).reversed())
                .toList();

        // Daily spending series across the month
        Map<LocalDate, BigDecimal> expByDay = new HashMap<>();
        Map<LocalDate, BigDecimal> incByDay = new HashMap<>();
        for (Transaction t : currentTxs) {
            if (t.getType() == TransactionType.EXPENSE) {
                expByDay.merge(t.getDate(), t.getAmount(), BigDecimal::add);
            } else {
                incByDay.merge(t.getDate(), t.getAmount(), BigDecimal::add);
            }
        }
        List<DailySpendingPoint> dailySpending = new ArrayList<>();
        int days = target.equals(YearMonth.now())
                ? Math.min(LocalDate.now().getDayOfMonth(), target.lengthOfMonth())
                : target.lengthOfMonth();
        for (int d = 1; d <= days; d++) {
            LocalDate date = target.atDay(d);
            dailySpending.add(new DailySpendingPoint(
                    String.format("%02d", d),
                    date,
                    expByDay.getOrDefault(date, BigDecimal.ZERO),
                    incByDay.getOrDefault(date, BigDecimal.ZERO)
            ));
        }

        // Payment method breakdown (expenses)
        Map<PaymentMethod, List<Transaction>> byMethod = currentTxs.stream()
                .filter(t -> t.getType() == TransactionType.EXPENSE)
                .collect(Collectors.groupingBy(Transaction::getPaymentMethod));

        List<PaymentBreakdown> paymentBreakdown = byMethod.entrySet().stream()
                .map(entry -> {
                    PaymentMethod pm = entry.getKey();
                    BigDecimal sum = entry.getValue().stream()
                            .map(Transaction::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    double pct = totalExpense.compareTo(BigDecimal.ZERO) > 0
                            ? sum.multiply(BigDecimal.valueOf(100)).divide(totalExpense, 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new PaymentBreakdown(pm.name(), pm.getLabel(), sum, pct, entry.getValue().size());
                })
                .sorted(Comparator.comparing(PaymentBreakdown::amount).reversed())
                .toList();

        // Budget statuses
        List<BudgetStatus> budgetStatuses = budgets.stream()
                .map(b -> {
                    BigDecimal spent = expByCat.getOrDefault(b.getCategory(), List.of()).stream()
                            .map(Transaction::getAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal remaining = b.getMonthlyLimit().subtract(spent);
                    double usage = b.getMonthlyLimit().compareTo(BigDecimal.ZERO) > 0
                            ? spent.multiply(BigDecimal.valueOf(100)).divide(b.getMonthlyLimit(), 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    String status = usage >= 100.0 ? "EXCEEDED"
                            : (usage >= b.getAlertThresholdPercent() ? "WARNING" : "OK");
                    return new BudgetStatus(b.getId(), b.getCategory(), b.getMonthlyLimit(), spent,
                            remaining, usage, b.getAlertThresholdPercent(), status);
                })
                .sorted(Comparator.comparingDouble(BudgetStatus::usagePercent).reversed())
                .toList();

        int healthScore = currentTxs.isEmpty() ? 0 : computeHealthScore(savingsRate, budgetStatuses, expenseChange);
        String healthLabel = currentTxs.isEmpty() ? "Sem dados"
                : healthScore >= 80 ? "Excelente"
                : healthScore >= 65 ? "Saudável"
                : healthScore >= 45 ? "Atenção"
                : "Crítico";

        return new DashboardSummary(
                target.toString(),
                totalIncome,
                totalExpense,
                netBalance,
                savingsRate,
                expenseChange,
                incomeChange,
                currentTxs.size(),
                healthScore,
                healthLabel,
                monthlySeries,
                categoryBreakdown,
                dailySpending,
                paymentBreakdown,
                budgetStatuses
        );
    }

    public int computeHealthScore(double savingsRate, List<BudgetStatus> budgetStatuses, double expenseChange) {
        double score = 50.0;
        // Savings rate contribution (up to +35)
        if (savingsRate >= 25) score += 35;
        else if (savingsRate >= 15) score += 25;
        else if (savingsRate >= 5) score += 15;
        else if (savingsRate < 0) score -= 20;

        // Budget adherence (up to +15 or penalties)
        long exceeded = budgetStatuses.stream().filter(b -> "EXCEEDED".equals(b.status())).count();
        long warning = budgetStatuses.stream().filter(b -> "WARNING".equals(b.status())).count();
        score += 15 - (exceeded * 8.0) - (warning * 3.0);

        // Month-over-month expense trend
        if (expenseChange > 15) score -= 8;
        else if (expenseChange < -5) score += 5;

        return (int) Math.max(10, Math.min(100, Math.round(score)));
    }

    private BigDecimal sumByType(List<Transaction> txs, TransactionType type) {
        return txs.stream()
                .filter(t -> t.getType() == type)
                .map(Transaction::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private double percentChange(BigDecimal prev, BigDecimal current) {
        if (prev.compareTo(BigDecimal.ZERO) == 0) {
            return current.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
        }
        return current.subtract(prev)
                .multiply(BigDecimal.valueOf(100))
                .divide(prev, 1, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
