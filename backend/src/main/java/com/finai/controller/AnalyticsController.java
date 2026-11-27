package com.finai.controller;

import com.finai.dto.FinancialDtos.DashboardSummary;
import com.finai.service.AnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/summary")
    public DashboardSummary summary(@RequestParam(required = false) String month) {
        return analyticsService.getDashboardSummary(month);
    }

    @GetMapping("/months")
    public List<String> availableMonths() {
        return analyticsService.getAvailableMonths();
    }
}
