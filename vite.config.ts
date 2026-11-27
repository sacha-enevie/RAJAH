import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// base './' : l'app fonctionne aussi bien à la racine d'un domaine que dans un sous-dossier (GitHub Pages).
export default defineConfig(({ mode }) => ({
  base: './',
  // « npm run build:artifact » : un seul fichier HTML autonome (aperçu claude.ai), sans service worker
  build: mode === 'artifact' ? { outDir: 'dist-artifact' } : undefined,
  resolve: mode === 'artifact' ? { alias: { 'virtual:pwa-register': '/src/stubs/pwa-register.ts' } } : undefined,
  plugins: [
    react(),
    mode === 'artifact' ? viteSingleFile() : VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Rajah — santé & bien-être',
        short_name: 'Rajah',
        description: 'Le compagnon santé de Laurence et Elena',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F6F1E9',
        theme_color: '#F6F1E9',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /openfoodfacts\.org/,
            handler: 'NetworkFirst',
            options: { cacheName: 'off', expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:8787' } },
}))
