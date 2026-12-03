import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type ProxyOptions } from 'vite';

// Local ports of each backend service (matches backend/services/*/.env.example).
// Route prefixes mirror infrastructure/kong/kong.yml (`/v1/<name>`).
const SERVICE_PORTS: Record<string, number> = {
  auth: 3001,
  customers: 3002,
  accounts: 3003,
  transfers: 3004,
  ledger: 3005,
  risk: 3006,
  notifications: 3007,
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Default: route straight to the locally running services (no Kong needed).
  // Set VITE_USE_GATEWAY=true to send everything through the Kong gateway instead.
  const useGateway = env.VITE_USE_GATEWAY === 'true';
  const gatewayUrl = env.VITE_GATEWAY_URL || 'http://localhost:8000';
  const host = env.VITE_SERVICES_HOST || 'http://localhost';

  const proxy: Record<string, ProxyOptions> = {};

  if (useGateway) {
    proxy['/api'] = {
      target: gatewayUrl,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    };
  } else {
    for (const [name, port] of Object.entries(SERVICE_PORTS)) {
      const target = `${host}:${port}`;
      // /api/health/<name>  ->  <service>/health/live
      proxy[`^/api/health/${name}$`] = {
        target,
        changeOrigin: true,
        rewrite: () => '/health/live',
      };
      // /api/v1/<name>/...  ->  <service>/v1/<name>/...
      proxy[`^/api/v1/${name}`] = {
        target,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      };
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 3000,
      proxy,
    },
  };
});
