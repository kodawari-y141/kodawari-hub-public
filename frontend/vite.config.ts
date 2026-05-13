import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Clarification Q2 / research R2: ローカル開発でも本番と同じ「同一オリジン / CORS 不要」を再現するため
// `/api` を `wrangler dev` のローカルポート (既定 127.0.0.1:8787) にプロキシする。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // host: '127.0.0.1' で IPv4 ループバックに明示的に bind する。
    // Linux CI など localhost が IPv6 (::1) に解決される環境で
    // Playwright の baseURL (http://127.0.0.1:5173) から到達できない問題を避ける。
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
});
