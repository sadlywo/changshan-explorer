import { createServer } from 'vite'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'output/playwright/portrait-next/' + (process.env.RUN || 'after') + '/'
fs.mkdirSync(dir, { recursive: true })
const base = process.env.BASE_URL || 'http://127.0.0.1:5192/'
const server = process.env.BASE_URL
  ? undefined
  : await createServer({
      optimizeDeps: { entries: ['tests/portrait-focus.ts'] },
      server: { host: '127.0.0.1', port: 5192, strictPort: true, hmr: false },
    })
await server?.listen()
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route(base + 'faces', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await p.goto(base + 'faces')
  const {
    reports: result,
    samples,
    distantStable,
  } = await p.evaluate(async () => (await import('/tests/portrait-focus.ts')).renderPortraits())
  const [rest, glance, smile, other] = samples
  console.table(samples)
  assert.ok(
    distantStable &&
      samples.every(({ fixed, gaze }) => fixed === 0 && Math.abs(gaze[0] - gaze[1]) < 0.001),
  )
  assert.ok(Math.abs(rest.gaze[0]) < 0.4 && glance.gaze[0] > 1.95 && glance.turn < 0.15)
  assert.ok(smile.lip - rest.lip > 1.6 && smile.brow - rest.brow > 0.82 && smile.turn > 0.95)
  assert.ok(other.gaze[0] < -1.4 && other.turn > -0.55)
  fs.writeFileSync(dir + 'expression.json', JSON.stringify({ samples, distantStable }, null, 2))
  const stats = []
  for (const { name, frame, ...info } of result) {
    assert.ok(info.finite && info.draws === 1 && info.triangles < 32000)
    stats.push({ name, ...info })
    fs.writeFileSync(dir + name + '.jpg', Buffer.from(frame.split(',')[1], 'base64'))
  }
  fs.writeFileSync(dir + 'stats.json', JSON.stringify(stats, null, 2))
  console.table(stats)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
