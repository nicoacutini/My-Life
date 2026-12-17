import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// ARTIFACT=1: build con rutas relativas y sin service worker, para publicarla como página de prueba.
// BASE_PATH=/My-Life/: para publicarla en una subcarpeta (GitHub Pages).
const isArtifact = process.env.ARTIFACT === '1';
const base = isArtifact ? './' : process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  build: { outDir: isArtifact ? 'dist-artifact' : 'dist' },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      disable: isArtifact,
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'My Life',
        short_name: 'My Life',
        description: 'Organizá todas las áreas de tu vida en un solo lugar.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#0b0d16',
        theme_color: '#0b0d16',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2}'],
        // Fotos de ejercicios y videos 3D: se bajan cuando se usan y quedan guardados, no en la instalación.
        globIgnores: ['**/art/gym/**', '**/art/ex/**', '**/art/ex3d/**', '**/art/areas3d/**', '**/art/3d/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/art\/(gym|ex|ex3d|areas3d|3d)\//.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'art-extra', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 180 }, rangeRequests: true },
          },
        ],
      },
    }),
  ],
});
