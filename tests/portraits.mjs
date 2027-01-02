import fs from 'node:fs'
import { chromium } from 'playwright'
import { build } from 'vite'
import assert from 'node:assert/strict'
const dir = 'output/playwright/' + (process.env.RUN || 'portraits') + '/'
fs.mkdirSync(dir, { recursive: true })
const result = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/portraits.ts', name: 'cast', formats: ['iife'] } },
})
const text = [result].flat()[0].output.find((o) => o.type === 'chunk').code
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<body style="margin:0">')
  await page.addScriptTag({ content: text })
  const report = await page.evaluate(() => cast.check())
  console.log(report)
  assert.ok(report.contacts > 100 && report.maxSkate < 0.005)
  assert.ok(report.maxGap < 0.001 && report.grasped && report.pushing && report.released)
  assert.ok(report.minClearance > 0 && report.minClearance < 0.1)
  const models = await page.evaluate(() => cast.checkGLB())
  console.log(models)
  for (const item of models) {
    assert.ok(item.error < 0.0001 && item.finite && item.material && item.bones === 15)
    assert.ok(Math.abs(item.floor) < 0.04 && item.height > 1.46 && item.height < 1.95)
  }
  for (const key of [
    'street',
    'elder',
    'commuter',
    'shop',
    'driver',
    'cycle',
    'delivery',
    'market',
    'chores',
    'walk',
    'rain',
    'grip',
    'turn',
    'liftLid',
    'serveBun',
  ]) {
    const frame = await page.evaluate((key) => cast.photo(key), key)
    fs.writeFileSync(dir + key + '.jpg', Buffer.from(frame.split(',')[1], 'base64'))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
