import {defineConfig} from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

// 화면 확인은 데모 백엔드로: API_TARGET=http://localhost:8081 VITE_DEMO_MODE=true npm run dev
const apiTarget = process.env.API_TARGET ?? "http://localhost:8080";
const useOtherBackend = process.env.API_TARGET !== undefined;

export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: true,
        cookieDomainRewrite: "localhost",   // 추가
        cookiePathRewrite: "/",              // 추가
        configure: (proxy) => {
          // 데모 백엔드는 CORS 허용 목록에 5173이 없어서, 프록시 요청에서는 Origin을 뺀다
          if (useOtherBackend) proxy.on("proxyReq", (req) => req.removeHeader("origin"));
        },
      },
      "/ws": {
        target: apiTarget.replace(/^http/, "ws"),
        ws: true,
      },
    },
  },
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
