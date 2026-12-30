/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://server.arcgisonline.com https://tilecache.rainviewer.com",
  "connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://air-quality-api.open-meteo.com https://api.met.no https://api.bigdatacloud.net https://api.rainviewer.com",
  "font-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

/** Injects the CSP only at build time: in dev it would block Vite's HMR/websocket. */
function cspPlugin(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return {
        html,
        tags: [{
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
          injectTo: 'head-prepend',
        }],
      };
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cspPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        name: 'allMeteo',
        short_name: 'allMeteo',
        description: 'Consensus weather forecast from multiple sources, radar and charts',
        lang: 'en',
        display: 'standalone',
        background_color: '#11191d',
        theme_color: '#11191d',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: 'index.html',
        // the basic Latin fonts too, so the app looks the same offline
        globPatterns: ['**/*.{js,css,html}', '**/*-latin-[0-9]*.woff2'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(api\.open-meteo\.com|api\.met\.no|geocoding-api\.open-meteo\.com|air-quality-api\.open-meteo\.com|api\.bigdatacloud\.net|api\.rainviewer\.com)\//,
            // network first: a cached response would be shown as "updated just now",
            // and without a readable Date header (CORS) Workbox cannot tell how old it is
            handler: 'NetworkFirst',
            options: {
              cacheName: 'weather-api',
              networkTimeoutSeconds: 5, // below fetchJson's 8 s, so the cache has time to answer
              expiration: { maxEntries: 40, maxAgeSeconds: 3 * 60 * 60 },
            },
          },
          {
            urlPattern: /^https:\/\/(server\.arcgisonline\.com|tilecache\.rainviewer\.com)\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 60 },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
  },
});
