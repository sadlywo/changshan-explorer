import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// The first row of shops and the crossing are relative to the bun counter.
const frames = [
  ['dawn', 0, 'bun', [-8, 1.71, 3.1], [6.5, 2.35, -0.8], 62],
  ['avenue', 0, 'bun', [-3, 1.73, 6.3], [25, 3.35, 3.3], 61],
  ['crossing', 0, 'bun', [49, 1.81, 7.55], [76, 3.23, 11.8], 61],
  ['kerb', 0, 'bun', [24, 1.67, 3.26], [32, 0.8, 5.31], 56],
  ['garden', 1, 'park', [0, 1.76, 16.7], [0, 2.3, -5], 60],
  ['rest', 1, 'park', [5.36, 1.63, -3.59], [5.15, 0.97, -6.42], 42],
  ['tower', 20, 'post', [-10, 2.84, 35.6], [0, 13.6, 4], 63],
  ['box', 20, 'post', [0, 1.8, 15], [5, 2.7, 9.6], 60],
  ['shop', 19, 'oldtown', [-13.3, 1.8, 11], [0, 3, 1], 60],
  ['plaza', 6, 'wenfeng', [11, 1.74, 16], [0, 3.8, 0], 55],
  ['renmin', 0, null, [57, 1.8, 158], [25, 4, 154], 56],
  ['dusk', 0, 'bun', [-3, 1.73, 6.3], [25, 3.36, 3.3], 61, 18.4],
  ['wet', 0, 'bun', [-3, 1.73, 6.3], [25, 2.35, 3.3], 61, 7.25, true],
  ['night', 0, 'bun', [-3, 1.73, 6.3], [25, 2.35, 3.3], 61, 20, true],
  ['noon', 1, 'park', [7.2, 1.77, -0.87], [4.32, 1.42, -7.57], 49, 12.5],
  ['rail', 11, 'station', [0, 5.57, 47], [0, 7.58, 6], 78],
  ['taxi', 11, 'station', [-12, 1.7, 31], [-20.6, 1.9, 20], 59],
  ['hotel', 10, 'mall', [-3, 1.7, 21], [7, 3.1, 10], 58],
  ['river', 8, null, [-22.4, 2, -418.7], [-35.94, 1.6, -420], 57],
  ['quay', 8, null, [30, 2.7, -433], [8, 0, -388], 55],
  ['water', 8, null, [55, 2.1, -416], [26, 0.5, -619], 62],
  ['fountain', 6, 'wenfeng', [-9, 1.8, 19], [0, 4.1, 0], 58, 18.4],
]
const { page, browser, snap } = await boot()
const logs = []
try {
  await page.click('#start')
  await page.keyboard.press('h')
  for (const row of frames) {
    const [name] = row
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
    const ok = await page.evaluate(([, index, site, eye, to, fov, h = 7.25, rain = false]) => {
      if (site && !qa.net.sites[site]) return false
      if (!site && qa.net.data.edition !== 'illustration') return false
      if (!qa.jump(index, 'walk')) throw Error('jump ' + index)
      qa.s.rain = rain
      qa.s.hour = h
      qa.sync()
      function point([u, y, v]) {
        if (!site) return [u, y, v]
        const { x, z, a } = qa.net.sites[site]
        return [x + u * Math.cos(a) + v * Math.sin(a), y, z - u * Math.sin(a) + v * Math.cos(a)]
      }
      qa.cam(point(eye), point(to), fov)
      return true
    }, row)
    if (!ok) continue
    await page.waitForTimeout(470)
    await snap(name)
    logs.push([name, await page.evaluate(() => qa.stats().info)])
  }
  assert.deepEqual(issues, [])
  fs.writeFileSync(dir + 'renders.json', JSON.stringify(logs))
  console.log('Street cameras', logs.map(([s]) => s).join(' '))
} finally {
  await browser.close()
}
