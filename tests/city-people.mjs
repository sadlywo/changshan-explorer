import { boot, issues } from './edge.mjs'
import assert from 'node:assert/strict'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  for (const [name, mode, site, eye, look, fov] of [
    ['traveller', 'walk', 'station', [-0.77, 1.51, -1.87], [0, 1.37, 0], 32],
    ['temple-walk', 'walk', 'huayan', [-1.68, 1.38, 3.38], [0, 1.21, 0], 41],
    ['cycle', 'bike', 'gym', [3.68, 1.35, -1.47], [0, 0.88, 0], 36],
    ['steamer', 'walk', 'bun', [0.48, 1.63, 1.28], [0, 1.45, -0.66], 43],
    ['baker', 'walk', 'pie', [-0.71, 1.67, 1.39], [0, 1.44, -0.61], 40],
  ]) {
    await page.evaluate(
      ({ mode, site, eye, look, fov }) => {
        const shop = site === 'bun' || site === 'pie'
        if (!qa.jump(shop ? (site === 'pie' ? 2 : 0) : qa.net.extraStops.get(site), mode))
          throw Error('Unreachable ' + site)
        qa.v.first = false
        const { x, z, a } = shop ? qa.net.sites[site] : qa.drive.pos()
        const c = Math.cos(a),
          s = Math.sin(a)
        function point([u, h, v]) {
          return [x + u * c + v * s, qa.net.y(x, z) + h, z - u * s + v * c]
        }
        qa.cam(point(eye), point(look), fov)
      },
      { mode, site, eye, look, fov },
    )
    await page.waitForTimeout(450)
    await snap(name)
    assert.equal(await page.evaluate(() => qa.s.mode), mode)
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
