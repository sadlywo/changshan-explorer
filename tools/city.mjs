import { existsSync } from 'node:fs'
import { build, preview } from 'vite'
import { audit } from './validate/audit.mjs'

// The optional local export has its own output directory and never runs during
// production builds. A clean checkout uses only the illustrated city.
if (existsSync('tools/geo/play.mjs')) {
  await import('./geo/play.mjs')
} else {
  await build()
  await audit(process.cwd())
  if (process.argv.includes('--serve')) {
    const server = await preview({ preview: { host: '127.0.0.1', port: 4174, strictPort: true } })
    server.printUrls()
  } else {
    await import('./portable.mjs')
  }
}
