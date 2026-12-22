import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  server: {
    proxy: { '/api': 'http://127.0.0.1:4378' },
    fs: { deny: ['**/.private/**', '**/.git/**', '*.pem', '.env*'] },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Journal • Jurnal pribadi',
        short_name: 'Journal',
        theme_color: '#11675c',
        background_color: '#f7f9f8',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      workbox: {
        globPatterns: ['**/*.{html,css,js,svg,png,webp,woff2}'],
        navigateFallbackDenylist: [/^\/api/],
      },
    }),
  ],
})
