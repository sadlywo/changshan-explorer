import { chromium } from 'playwright'
import fs from 'node:fs'
export const url = process.env.BASE_URL || 'http://127.0.0.1:5186/'
export const dir = 'output/playwright/' + (process.env.RUN || 'before') + '/'
export const issues = []
export async function boot(mobile = false) {
  fs.mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({
    channel: process.env.PW_BROWSER || 'msedge',
    args: ['--disable-background-timer-throttling', '--enable-webgl', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  const start = Date.now()
  page.on('pageerror', (e) => {
    console.error(e)
    issues.push('error ' + e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning') console.log(e.text().substring(0, 200))
    if (e.type() === 'error') issues.push(e.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url() + ' ' + r.status())
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith(url)) issues.push(r.url())
  })
  const city = /city-[\w-]+\.mjs$/.test(process.argv[1] || '')
  await page.goto(url + (city ? '?qa=1' : '?qa=1&classic'))
  await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 40000 })
  const snap = async (name) => {
    await page.evaluate(
      () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))),
    )
    await page.screenshot({ path: dir + name + '.jpg', quality: 92, timeout: 18000 })
  }
  const startup = await page.evaluate(() => ({
    readyMs: performance.now(),
    ...qa.stats(),
    resources: [
      ...performance.getEntriesByType('navigation'),
      ...performance.getEntriesByType('resource'),
    ].map((r) => ({
      file: new URL(r.name).pathname,
      transfer: r.transferSize,
      encoded: r.encodedBodySize,
    })),
    font: document.fonts.check('16px "Microsoft YaHei"', '常山漫游'),
  }))
  fs.writeFileSync(
    dir + (mobile ? 'touch' : 'desktop') + '-boot.json',
    JSON.stringify(startup, null, 2),
  )
  console.log('ready', Date.now() - start, startup.renderer)
  return { browser, page, snap }
}
export const shots = {
  street: [[-59.7, 2.04, -2.27], [-40.7, 3.74, -7.48], 59],
  corner: [[-11, 1.73, -7.64], [9, 3.1, -6], 64],
  parkWest: [[-63, 1.74, 25], [-42, 3, -11.5], 63],
  park: [[-54, 1.72, 22], [-51, 2, -12], 62],
  path: [[-62, 1.71, 59], [-29, 2.16, 59], 63],
  bun: [[-48.58, 1.76, -7.85], [-49, 1.37, -10.25], 54],
  pie: [[27.32, 1.76, -7.95], [27, 1.31, -10.25], 53],
  lane: [[17, 1.75, 42.87], [53, 2.85, 43], 65],
  boat: [[14, 1.76, -125.9], [16, -0.49, -137], 62],
  breakfast: [[-57.8, 1.91, 2.87], [-38.7, 4.55, -7.05], 61],
  bank: [[109, 1.76, -125.5], [162, 5, -162], 62],
}
