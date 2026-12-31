import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { browser, page } = await boot()
try {
  await page.click('#start')
  const memory = () => page.evaluate(() => performance.memory?.usedJSHeapSize || 0)
  const runs = []
  for (let [width, height, quality] of [
    [1920, 1080, 'high'],
    [1280, 720, 'low'],
  ]) {
    await page.setViewportSize({ width, height })
    if (quality === 'low') {
      await page.keyboard.press('Escape')
      await page.click('#quality')
    }
    await page.evaluate(() => {
      const begin = performance.now()
      window.stop = false
      const tick = () => {
        const seconds = (performance.now() - begin) * 0.001
        const x = -81.5 * Math.cos((seconds * Math.PI) / 12)
        const dx = 17 * Math.sin((seconds * Math.PI) / 12)
        const y = 1.84 + Math.sin(seconds * 0.8) * 0.23
        qa.cam([x, y, -2.82], [x + dx, 2.56, -10.35], 61)
        if (!window.stop) requestAnimationFrame(tick)
      }
      tick()
    })
    await page.waitForTimeout(5000)
    const heap = [await memory()]
    await page.evaluate(() => (qa.samples.length = 0))
    for (let j = 0; j < 6; j++) {
      await page.waitForTimeout(10000)
      heap.push(await memory())
    }
    const report = await page.evaluate(() => {
      window.stop = true
      const samples = qa.samples,
        ms = samples.map((a) => a[0]).sort((a, b) => a - b)
      const peak = (i) => Math.max(...samples.map((a) => a[i]))
      const duration = ms.reduce((a, b) => a + b, 0)
      const { width, height, renderer } = qa.stats()
      return {
        width,
        height,
        renderer,
        sampleSeconds: duration / 1000,
        frames: ms.length,
        averageFPS: (1000 * ms.length) / duration,
        p50: ms[Math.floor(ms.length * 0.5)],
        p95: ms[Math.floor(ms.length * 0.95)],
        peakCalls: peak(1),
        peakTriangles: peak(2),
        objects: [...samples[0].slice(3), ...samples.at(-1).slice(3)],
      }
    })
    runs.push({ quality, viewport: [width, height], heap, ...report })
    console.log(runs.at(-1))
    fs.writeFileSync(dir + 'perf.json', JSON.stringify({ runs, issues }, null, 2))
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
