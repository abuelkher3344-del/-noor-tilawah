import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({command}) => {
  const rawBase =
    process.env.VITE_BASE_PATH || (command === 'build' ? './' : '/');
  const basePath =
    rawBase === './' ? './' : rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        base: basePath,
        scope: basePath,
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'privacy.html',
        ],
        manifest: {
          id: basePath,
          name: 'نور التلاوة — القرآن الكريم والأذان والتفسير',
          short_name: 'نور التلاوة',
          description:
            'تطبيق متكامل للقرآن الكريم بالخط العثماني بصوت 18 شيخاً مع التجويد الملون والتفسير وأذان الحرم المكي بصوت الشيخ علي ملا ومواقيت الصلاة والأذكار.',
          lang: 'ar',
          dir: 'rtl',
          theme_color: '#0F5132',
          background_color: '#F7F4EE',
          display: 'standalone',
          orientation: 'any',
          start_url: basePath,
          scope: basePath,
          categories: ['books', 'education', 'lifestyle'],
          prefer_related_applications: false,
          related_applications: [
            {
              platform: 'play',
              id: 'com.onrender.noor_tilawah.twa',
              url: 'https://play.google.com/store/apps/details?id=com.onrender.noor_tilawah.twa',
            },
          ],
          icons: [
            {
              src: `${basePath}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'المصحف الشريف',
              short_name: 'المصحف',
              description: 'قراءة القرآن الكريم بالرسم العثماني والتجويد والتفسير',
              url: `${basePath}?tab=mushaf`,
              icons: [
                {
                  src: `${basePath}pwa-192x192.png`,
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
            {
              name: 'الأذان ومواقيت الصلاة',
              short_name: 'المواقيت',
              description: 'مواقيت الصلاة وأذان الحرم المكي واتجاه القبلة',
              url: `${basePath}?tab=prayers`,
              icons: [
                {
                  src: `${basePath}pwa-192x192.png`,
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
            {
              name: 'الأذكار والختمة',
              short_name: 'الأذكار',
              description: 'أذكار الصباح والمساء والمسبحة الإلكترونية ومتابع الختمة',
              url: `${basePath}?tab=ibadah`,
              icons: [
                {
                  src: `${basePath}pwa-192x192.png`,
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
            {
              name: 'سياسة الخصوصية',
              short_name: 'الخصوصية',
              description: 'سياسة الخصوصية لتطبيق نور التلاوة',
              url: `${basePath}privacy.html`,
              icons: [
                {
                  src: `${basePath}pwa-192x192.png`,
                  sizes: '192x192',
                  type: 'image/png',
                },
              ],
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/\/\.well-known\//, /\/privacy\.html$/],
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff,woff2}'],
          globIgnores: ['**/.well-known/**', '**/assets/aistudio/**'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 15,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 25,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/api\.alquran\.cloud\/v1\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'quran-api-cache',
                expiration: {
                  maxEntries: 150,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/api\.aladhan\.com\/v1\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'aladhan-prayer-cache',
                networkTimeoutSeconds: 6,
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
          suppressWarnings: true,
        },
      }),
      // Ensures GitHub Pages assets (.nojekyll, .well-known/assetlinks.json, SPA 404.html) exist in dist/
      {
        name: 'github-pages-static-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }

          // When building with an absolute GitHub Pages base path (e.g. /<repo>/),
          // copy index.html to 404.html so SPA deep routes load seamlessly with zero flicker.
          const indexHtml = path.join(distDir, 'index.html');
          const fallback404 = path.join(distDir, '404.html');
          if (basePath.startsWith('/') && fs.existsSync(indexHtml)) {
            fs.copyFileSync(indexHtml, fallback404);
          }

          const publicWellKnown = path.resolve(__dirname, 'public/.well-known');
          const distWellKnown = path.join(distDir, '.well-known');
          if (fs.existsSync(publicWellKnown)) {
            fs.cpSync(publicWellKnown, distWellKnown, {
              recursive: true,
              force: true,
            });
          }

          const publicNoJekyll = path.resolve(__dirname, 'public/.nojekyll');
          if (fs.existsSync(publicNoJekyll)) {
            fs.copyFileSync(publicNoJekyll, path.join(distDir, '.nojekyll'));
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
