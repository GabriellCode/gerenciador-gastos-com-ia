package com.finai.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.context.WebServerInitializedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.ServerSocket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class RuntimeEndpointsRegistry {

    private static final Logger log = LoggerFactory.getLogger(RuntimeEndpointsRegistry.class);

    private final ObjectMapper objectMapper;
    private final String publicHost;
    private final Path runtimeFile;

    private volatile int backendPort = 0;
    private volatile int javelitPort = 0;
    private volatile boolean javelitRunning = false;

    public RuntimeEndpointsRegistry(
            ObjectMapper objectMapper,
            @Value("${finai.runtime.host:localhost}") String publicHost,
            @Value("${finai.runtime.file:../.finai-runtime.json}") String runtimeFilePath) {
        this.objectMapper = objectMapper;
        this.publicHost = (publicHost == null || publicHost.isBlank()) ? "localhost" : publicHost.trim();
        this.runtimeFile = Path.of(runtimeFilePath).toAbsolutePath().normalize();
    }

    @EventListener(WebServerInitializedEvent.class)
    public void onWebServerInitialized(WebServerInitializedEvent event) {
        this.backendPort = event.getWebServer().getPort();
        log.info("FinAI Backend active at {}", getBackendUrl());
        persistRuntimeFile();
    }

    public void registerJavelit(int port, boolean running) {
        this.javelitPort = port;
        this.javelitRunning = running;
        persistRuntimeFile();
    }

    public int getBackendPort() { return backendPort; }
    public int getJavelitPort() { return javelitPort; }
    public boolean isJavelitRunning() { return javelitRunning; }

    public String getBackendUrl() {
        return backendPort > 0 ? "http://" + publicHost + ":" + backendPort : "";
    }

    public String getJavelitUrl() {
        return javelitPort > 0 ? "http://" + publicHost + ":" + javelitPort : "";
    }

    public static int resolveAvailablePort(int preferredPort) {
        if (preferredPort > 0) {
            try (ServerSocket socket = new ServerSocket(preferredPort)) {
                socket.setReuseAddress(true);
                return preferredPort;
            } catch (IOException ignored) {
                log.info("Preferred port {} is busy; allocating an available modular port.", preferredPort);
            }
        }
        try (ServerSocket socket = new ServerSocket(0)) {
            socket.setReuseAddress(true);
            return socket.getLocalPort();
        } catch (IOException e) {
            throw new IllegalStateException("Unable to allocate an available local port", e);
        }
    }

    private synchronized void persistRuntimeFile() {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("host", publicHost);
            payload.put("backendPort", backendPort);
            payload.put("backendUrl", getBackendUrl());
            payload.put("javelitPort", javelitPort);
            payload.put("javelitUrl", getJavelitUrl());
            payload.put("javelitRunning", javelitRunning);
            payload.put("updatedAt", Instant.now().toString());

            if (runtimeFile.getParent() != null) {
                Files.createDirectories(runtimeFile.getParent());
            }
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(runtimeFile.toFile(), payload);
            log.info("Updated modular runtime endpoints file: {}", runtimeFile);
        } catch (Exception e) {
            log.warn("Could not write runtime endpoints file {}: {}", runtimeFile, e.getMessage());
        }
    }

    @PreDestroy
    public void cleanup() {
        try {
            Files.deleteIfExists(runtimeFile);
        } catch (IOException ignored) {}
    }
}
