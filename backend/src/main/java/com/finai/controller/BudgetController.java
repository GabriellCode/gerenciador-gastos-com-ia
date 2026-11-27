package com.finai.controller;

import com.finai.dto.FinancialDtos.BudgetStatus;
import com.finai.dto.FinancialDtos.BudgetUpdateRequest;
import com.finai.model.Budget;
import com.finai.repository.BudgetRepository;
import com.finai.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetRepository budgetRepository;
    private final AnalyticsService analyticsService;

    public BudgetController(BudgetRepository budgetRepository, AnalyticsService analyticsService) {
        this.budgetRepository = budgetRepository;
        this.analyticsService = analyticsService;
    }

    @GetMapping
    public List<BudgetStatus> list(@RequestParam(required = false) String month) {
        return analyticsService.getDashboardSummary(month).budgetStatuses();
    }

    @PutMapping
    public Budget upsert(@RequestBody BudgetUpdateRequest req) {
        Budget budget = budgetRepository.findByCategoryIgnoreCase(req.category())
                .orElseGet(() -> new Budget(req.category(), req.monthlyLimit(), 80));
        budget.setMonthlyLimit(req.monthlyLimit());
        if (req.alertThresholdPercent() != null) {
            budget.setAlertThresholdPercent(req.alertThresholdPercent());
        }
        return budgetRepository.save(budget);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!budgetRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        budgetRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
