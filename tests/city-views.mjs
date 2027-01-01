import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
const { page: p, browser, snap } = await boot()
try {
  await p.waitForTimeout(580)
  console.log(await p.evaluate(() => [qa.stats(), qa.city.stats(), qa.s.person]))
  await snap('intro')
  await p.click('#chooseCity')
  await p.waitForTimeout(420)
  await snap('map')
  await p.keyboard.press('Escape')
  await p.click('#start')
  await p.waitForTimeout(480)
  await snap('foot')
  const tests = process.env.STOPS
    ? process.env.STOPS.split(',').map(Number)
    : await p.evaluate(() => qa.net.stops.map((_, i) => i))
  const rows = []
  for (let i of tests) {
    const mark = await p.evaluate((i) => [qa.jump(i, 'walk'), qa.net.stops[i].name, qa.s.person], i)
    await p.waitForTimeout(680)
    const result = await p.evaluate(() => ({
      town: qa.city.stats(),
      draw: qa.stats().info.calls,
      tri: qa.stats().info.triangles,
      heap: qa.stats().mem,
      dt: qa.samples.slice(-10).map((x) => x[0].toFixed()),
    }))
    console.log(i, mark[0], mark[1], result.town.high, result.draw, result.tri, result.dt.join(','))
    rows.push({ mark, result })
    await snap('stop-' + i)
    if ([4, 8, 9, 11, 14].includes(i)) {
      await p.keyboard.press('v')
      await p.waitForTimeout(420)
      await snap('bird-' + i)
      await p.keyboard.press('v')
    }
  }
  console.log('errors', issues)
  fs.writeFileSync(dir + 'locations.json', JSON.stringify({ rows, issues }, null, 2))
} finally {
  await browser.close()
}
