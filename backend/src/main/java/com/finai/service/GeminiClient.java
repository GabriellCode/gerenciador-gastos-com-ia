package com.finai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s";

    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String primaryModel;

    public GeminiClient(
            ObjectMapper objectMapper,
            @Value("${finai.ai.gemini-api-key:}") String apiKey,
            @Value("${finai.ai.gemini-model:gemini-2.5-flash}") String primaryModel) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.primaryModel = (primaryModel != null && !primaryModel.isBlank()) ? primaryModel.trim() : "gemini-2.5-flash";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public String getModelName() {
        return primaryModel;
    }

    public Optional<String> generateText(String systemInstruction, String userPrompt, boolean jsonMode) {
        if (!isConfigured()) {
            return Optional.empty();
        }

        List<String> modelsToTry = primaryModel.equals("gemini-2.0-flash")
                ? List.of("gemini-2.0-flash", "gemini-2.5-flash")
                : List.of(primaryModel, "gemini-2.0-flash");

        for (String model : modelsToTry) {
            try {
                Optional<String> result = callGeminiModel(model, systemInstruction, userPrompt, jsonMode);
                if (result.isPresent()) {
                    return result;
                }
            } catch (Exception e) {
                log.warn("Gemini call failed on model {}: {}", model, e.getMessage());
            }
        }
        return Optional.empty();
    }

    private Optional<String> callGeminiModel(String model, String systemInstruction, String userPrompt, boolean jsonMode) throws Exception {
        Map<String, Object> generationConfig = jsonMode
                ? Map.of("temperature", 0.2, "maxOutputTokens", 1024, "responseMimeType", "application/json")
                : Map.of("temperature", 0.55, "maxOutputTokens", 4096);

        Map<String, Object> payload = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemInstruction))
                ),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", userPrompt))
                )),
                "generationConfig", generationConfig
        );

        String body = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(String.format(BASE_URL, model, apiKey)))
                .timeout(Duration.ofSeconds(25))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.warn("Gemini HTTP {} for model {}: {}", response.statusCode(), model,
                    response.body().length() > 300 ? response.body().substring(0, 300) : response.body());
            return Optional.empty();
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (textNode.isMissingNode() || textNode.asText().isBlank()) {
            return Optional.empty();
        }
        return Optional.of(textNode.asText().trim());
    }
}
