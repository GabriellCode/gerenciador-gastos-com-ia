import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const RUNTIME_FILE = path.resolve(__dirname, '../.finai-runtime.json');

function resolveBackendTarget(): string | null {
  if (process.env.VITE_API_URL) {
    return process.env.VITE_API_URL.replace(/\/$/, '');
  }
  try {
    if (fs.existsSync(RUNTIME_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_FILE, 'utf-8'));
      if (parsed?.backendUrl) {
        return String(parsed.backendUrl).replace(/\/$/, '');
      }
    }
  } catch {
    // Ignore transient reads while backend updates the file
  }
  return null;
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function dynamicBackendProxyPlugin(): Plugin {
  return {
    name: 'finai-dynamic-backend-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api')) {
          return next();
        }
        const target = resolveBackendTarget();
        if (!target) {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'Backend FinAI ainda não registrou seu endereço modular (.finai-runtime.json).',
            })
          );
          return;
        }

        const targetUrl = new URL(req.url, target);
        const proxyReq = http.request(
          {
            hostname: targetUrl.hostname,
            port: targetUrl.port,
            path: targetUrl.pathname + targetUrl.search,
            method: req.method,
            headers: {
              ...req.headers,
              host: targetUrl.host,
            },
          },
          (proxyRes) => {
            res.statusCode = proxyRes.statusCode || 502;
            Object.entries(proxyRes.headers).forEach(([k, v]) => {
              if (v !== undefined) res.setHeader(k, v);
            });
            proxyRes.pipe(res);
          }
        );

        proxyReq.on('error', (err) => {
          if (!res.headersSent) {
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: `Falha ao conectar ao backend (${target}): ${err.message}` }));
          }
        });

        req.pipe(proxyReq);
      });
    },
  };
}

export default defineConfig(async () => {
  const configuredPort = Number(process.env.VITE_PORT || 0);
  const dynamicPort = configuredPort > 0 ? configuredPort : await getFreePort();

  return {
    plugins: [react(), tailwindcss(), dynamicBackendProxyPlugin()],
    server: {
      port: dynamicPort,
      strictPort: true,
    },
  };
});
