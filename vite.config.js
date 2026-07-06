import path from "path"
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'


export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const AEMET_API_KEY = env.VITE_AEMET_API_KEY;
  const BASE_PATH = env.VITE_BASE_PATH || '/';
  const API_TARGET = env.VITE_API_TARGET || 'http://192.168.1.4:3001';

  return {
    base: BASE_PATH,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'favicon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
        scope: BASE_PATH,
        manifest: {
          name: 'MeteoAreal - Estación Meteorológica',
          short_name: 'MeteoAreal',
          description: 'Estación Meteorológica Personal - Datos en tiempo real',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          start_url: BASE_PATH,
          orientation: 'portrait',
          display: 'standalone',
          categories: ['weather', 'utilities'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ],
          screenshots: [
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Vista principal de la estación meteorológica'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Dashboard meteorológico completo'
            }
          ]
        },
        workbox: {
          // Estrategias de caché optimizadas
          runtimeCaching: [
            {
              // API de datos meteorológicos - Network First (datos frescos prioritarios)
              urlPattern: /^https?:\/\/.*\/weewx\/api\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'weewx-api-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 5 * 60 // 5 minutos
                },
                networkTimeoutSeconds: 10,
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              // APIs externas (AEMET, MeteoGalicia) - Network First con fallback
              urlPattern: /^https?:\/\/.*(aemet|meteogalicia).*\/api\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'external-api-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 15 * 60 // 15 minutos
                },
                networkTimeoutSeconds: 15,
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              // Imágenes - Cache First (no cambian frecuentemente)
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'images-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 30 * 24 * 60 * 60 // 30 días
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              // Fuentes - Cache First
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 365 * 24 * 60 * 60 // 1 año
                }
              }
            },
            {
              // Archivos de fuentes - Cache First
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 365 * 24 * 60 * 60 // 1 año
                }
              }
            },
            {
              // CDN externos (weather icons, etc) - Stale While Revalidate
              urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'cdn-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 7 * 24 * 60 * 60 // 7 días
                }
              }
            },
            {
              // JS y CSS - Stale While Revalidate
              urlPattern: /\.(?:js|css)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'static-resources',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 7 * 24 * 60 * 60 // 7 días
                }
              }
            }
          ],
          // Archivos que se cachean en la instalación
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          // Limpieza de cachés antiguos
          cleanupOutdatedCaches: true,
          // Permitir que el SW tome control inmediatamente
          clientsClaim: true,
          skipWaiting: true
        },
        devOptions: {
          enabled: false // Desactivado en desarrollo para evitar problemas
        }
      })
    ],
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/weewx': {
          target: API_TARGET,
          changeOrigin: true,
          secure: false,
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.log('Proxy Error:', err);
            });
            proxy.on('proxyReq', (proxyReq, req, _res) => {
              console.log('Proxy Request:', req.method, req.url, '->', 'http://192.168.1.4' + req.url);
            });
            proxy.on('proxyRes', (proxyRes, req, _res) => {
              console.log('Proxy Response:', proxyRes.statusCode, req.url);
            });
          }
        },
        // Proxy SIMPLIFICADO para AEMET
        '/api/proxy/aemet': {
          target: 'https://opendata.aemet.es/opendata/api/',
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/api\/proxy\/aemet/, ''),
          configure: (proxy, _options) => {
            proxy.on('proxyReq', (proxyReq, req, _res) => {
              // Siempre añadir la API key como header
              proxyReq.setHeader('api_key', AEMET_API_KEY);
            });
          }
        },
        // Proxy para MeteoGalicia (redirige al backend local que tiene el proxy real)
        '/api/proxy/meteogalicia': {
          target: API_TARGET,
          changeOrigin: true,
          secure: false
        },
        // Backend Local (Generic API fallback)
        '/api': {
          target: API_TARGET,
          changeOrigin: true,
          secure: false
        },
        '/mqtt-ws': {
          target: 'wss://areal.duckdns.org:8001',
          ws: true,
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/mqtt-ws/, ''),
          configure: (proxy, _options) => {
            proxy.on('error', (err, _req, _res) => {
              console.log('❌ Proxy Error:', err);
            });
            proxy.on('proxyReqWs', (proxyReq, req, socket, options, head) => {
              console.log('✅ Proxy: Enviando WebSocket upstream...');
              socket.on('error', (err) => console.error('❌ Socket Error:', err));
            });
            proxy.on('open', (proxySocket) => {
              console.log('✅ Proxy: Socket Upstream Abierto');
            });
          }
        }
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true
    }
  }
})
