import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// ARTIFACT=1: build con rutas relativas y sin service worker, para publicarla como página de prueba.
const isArtifact = process.env.ARTIFACT === '1';

export default defineConfig({
  base: isArtifact ? './' : '/',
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
        start_url: '/',
        display: 'standalone',
        background_color: '#f4f3f0',
        theme_color: '#f4f3f0',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
      },
    }),
  ],
});
