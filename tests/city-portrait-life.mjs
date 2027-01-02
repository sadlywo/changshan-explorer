import assert from 'node:assert/strict'
import { boot, issues } from './edge.mjs'

// Use the live city, lighting, animation clock, shop work and camera paths.
// Pin only the camera and wait on game time so captures also work on SwiftShader.
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  for (const [site, eye, look, fov, poses] of [
    ['station', [-0.19, 1.604, -0.84], [0, 1.58, 0], 24, ['station', 'hold', 'glance']],
    ['bun', [-0.23, 1.58, 0.34], [0, 1.53, -0.59], 24, ['bun']],
    ['pie', [0.16, 1.62, 0.32], [0, 1.57, -0.6], 24, ['pie']],
  ]) {
    await page.evaluate(
      ({ site, eye, look, fov }) => {
        const shop = site === 'bun' || site === 'pie'
        if (!qa.jump(shop ? (site === 'pie' ? 2 : 0) : qa.net.extraStops.get(site), 'walk'))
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
      { site, eye, look, fov },
    )
    for (const pose of poses) {
      const start = await page.evaluate(() => qa.stats().t)
      await page.waitForFunction(
        (until) => qa.stats().t >= until,
        start + (pose === 'glance' ? 0.79 : pose === 'hold' ? 0.63 : 0.45),
      )
      await snap(pose)
      console.log(pose, await page.evaluate(() => qa.stats().t))
      assert.equal(await page.evaluate(() => qa.s.mode), 'walk')
    }
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
