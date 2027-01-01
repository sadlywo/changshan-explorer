import { defineConfig } from 'vite'
import { illustration } from './tools/validate/illustration.mjs'
export default defineConfig(({ mode }) => ({
  base: process.env.SITE_BASE || './',
  publicDir: false,
  build: { chunkSizeWarningLimit: 3000 },
  server: {
    host: '127.0.0.1',
    fs: {
      deny: [
        '**/references-private/**',
        '**/.env*',
        '**/.git/**',
        '**/output/**',
        '**/research/**',
        '**/tools/geo/**',
      ],
    },
  },
  plugins:
    mode === 'urban'
      ? []
      : [
          {
            name: 'illustrated-town',
            transformIndexHtml: {
              order: 'post',
              handler(html) {
                const data = illustration()
                return html.replace(
                  '</body>',
                  () => '<script type="application/json" id="urban-data">' + data + '</script></body>',
                )
              },
            },
          },
        ],
}))
