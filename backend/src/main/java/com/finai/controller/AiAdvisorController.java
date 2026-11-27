package com.finai.controller;

import com.finai.dto.FinancialDtos.*;
import com.finai.service.FinancialAiService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiAdvisorController {

    private final FinancialAiService aiService;

    public AiAdvisorController(FinancialAiService aiService) {
        this.aiService = aiService;
    }

    @GetMapping("/diagnosis")
    public AiDiagnosisResponse diagnosis(
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "true") boolean llm) {
        return aiService.generateDiagnosis(month, llm);
    }

    @PostMapping("/chat")
    public AiChatResponse chat(@RequestBody AiChatRequest request) {
        return aiService.chat(request);
    }

    @PostMapping("/smart-parse")
    public SmartParseResponse smartParse(@RequestBody SmartParseRequest request) {
        return aiService.parseNaturalLanguage(request.text());
    }
}
