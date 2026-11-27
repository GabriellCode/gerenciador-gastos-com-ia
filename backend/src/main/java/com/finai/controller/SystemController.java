package com.finai.controller;

import com.finai.config.RuntimeEndpointsRegistry;
import com.finai.dto.FinancialDtos.SystemStatusResponse;
import com.finai.javelit.JavelitStudioRunner;
import com.finai.service.GeminiClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/system")
public class SystemController {

    private final JavelitStudioRunner javelitRunner;
    private final GeminiClient geminiClient;
    private final RuntimeEndpointsRegistry endpointsRegistry;

    public SystemController(JavelitStudioRunner javelitRunner,
                            GeminiClient geminiClient,
                            RuntimeEndpointsRegistry endpointsRegistry) {
        this.javelitRunner = javelitRunner;
        this.geminiClient = geminiClient;
        this.endpointsRegistry = endpointsRegistry;
    }

    @GetMapping("/status")
    public SystemStatusResponse status() {
        return new SystemStatusResponse(
                true,
                endpointsRegistry.getBackendPort(),
                endpointsRegistry.getBackendUrl(),
                javelitRunner.isEnabled(),
                javelitRunner.isRunning(),
                endpointsRegistry.getJavelitPort(),
                endpointsRegistry.getJavelitUrl(),
                geminiClient.isConfigured(),
                geminiClient.getModelName()
        );
    }
}
