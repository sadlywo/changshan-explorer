import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const { page: p, browser, snap } = await boot()
const walks = []
try {
  await p.click('#start')
  for (const [key, end] of [
    ['station', 11.26],
    ['gym', 17.35],
    ['mall', 17.05],
    ['wugu', -8.5],
    ['cheng', -9.7],
    ['huayan', -10.5],
    ['tashanGate', -23.5],
    ['huoran', -0.1],
    ['academy', -2.64],
    ['library', -6.19],
    ['citrus', -3.15],
    ['dechuan', -8.25],
    ['lize', -8.25],
    ['tangxi', -33.5],
    ['expo', -66],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(key)) continue
    const start = await p.evaluate((key) => {
      const { net, s } = qa
      qa.jump(net.extraStops.get(key), 'walk')
      const { x, z, a } = net.sites[key]
      window.lotPoint = () => {
        const dx = s.person.x - x,
          dz = s.person.z - z
        return {
          u: dx * Math.cos(a) - dz * Math.sin(a),
          v: dx * Math.sin(a) + dz * Math.cos(a),
          y: net.y(s.person.x, s.person.z),
        }
      }
      return window.lotPoint()
    }, key)
    await snap(key + '-start')
    const walk = async (to) => {
      await p.keyboard.down('Shift')
      await p.keyboard.down('w')
      try {
        await p.waitForFunction((to) => window.lotPoint().v <= to, to, { timeout: 48000 })
      } catch (e) {
        await snap(key + '-blocked')
        console.log('blocked', key, start, await p.evaluate(() => window.lotPoint()))
        throw e
      } finally {
        await p.keyboard.up('w')
        await p.keyboard.up('Shift')
      }
      return p.evaluate(() => window.lotPoint())
    }
    if (key === 'expo' || key === 'tashanGate') {
      const mid = await walk(key === 'expo' ? 2 : -12.5)
      if (key === 'tashanGate') assert.ok(mid.y > 2 && mid.y < 3.6)
      await snap(key + '-midway')
    }
    const reach = await walk(end)
    await snap(key + '-inside')
    assert.ok(Math.abs(start.u - reach.u) < 0.15)
    if (key === 'tashanGate') assert.ok(start.y < 0.14 && Math.abs(reach.y - 5.24) < 0.01)
    if (key === 'station') assert.ok(reach.y > 1.05)
    if (key === 'huayan') assert.ok(start.y < 0.14 && Math.abs(reach.y - 1.82) < 0.01)
    if (key === 'huoran') assert.ok(Math.abs(reach.y - 5.386) < 0.01)
    if (key === 'academy') assert.ok(reach.y >= 5.24)
    walks.push({ key, start, reach })
    console.log(key, reach)
    fs.writeFileSync(dir + 'explore.json', JSON.stringify({ issues, walks }, null, 2))
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
