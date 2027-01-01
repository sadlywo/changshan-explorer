import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// Local eye / look-at / vertical FOV. Use the same takes on both city layouts.
const views = {
  post: [
    ['plaza', [-16, 5.6, 35], [1, 13.6, 6], 54],
    ['street', [4, 1.74, 33.7], [3.9, 12, 7], 57],
    ['dial', [0.4, 22.4, 18], [3.9, 24.2, 9], 41],
    ['lobby', [1.19, 1.62, 15.7], [3.61, 2.52, 8.76], 51],
    ['bike', [-10.1, 1.67, 18.13], [-15.06, 1.51, 13.36], 52],
    ['dusk', [16, 2.6, 35], [3, 12, 7], 56],
  ],
  oldtown: [
    ['street', [11, 2.35, 11.7], [-4, 3.7, 0], 54],
    ['shop', [0.2, 1.66, 7.5], [0, 2.6, 0], 57],
    ['lane', [11, 1.81, 4.9], [-20, 2.65, 2], 61],
    ['dusk', [-9, 2.4, 11.83], [2, 2.75, 0.6], 58],
  ],
  corner: [
    ['store', [14.3, 1.94, 13.67], [1.5, 6.3, -2], 54],
    ['dusk', [16, 2.5, 11.7], [1, 6.7, 0], 56],
  ],
  wenfeng: [
    ['main', [-6, 9.5, 25], [0, 1.8, -4], 44],
    ['front', [3.97, 1.77, -2.55], [0, 4.63, -12.4], 55],
    ['walk', [0, 1.72, 25], [0, 4, -9], 46],
    ['top', [0, 43, 23], [0, 0, 1], 57],
    ['dusk', [3.9, 3.1, -24.1], [0, 4, -12], 50],
  ],
  wenchang: [
    ['spire', [-31, 8, 53], [0, 23, 0], 46],
    ['court', [-11, 6.1, 19], [0, 9, 6], 57],
    ['roof', [-16.5, 30, 18], [0, 33.7, 0], 49],
    ['door', [1.2, 5.95, 14.8], [0, 7.25, 8], 59],
    ['steps', [0, 1.75, 40], [0, 12, 12], 64],
    ['lookout', [0, 6, 11], [0, 3.5, 38], 59],
    ['dusk', [-23, 12, 46], [0, 23, 0], 53],
  ],
  heritage: [
    ['east', [1.35, 1.76, 18.6], [0, 3.29, 10.5], 54],
    ['moon', [0, 1.72, 5.97], [0, 2.6, -2.5], 64],
    ['dusk', [0, 1.72, 0.836], [0, 1.66, -3.57], 55],
  ],
  pagoda: [
    ['park', [8.7, 2.5, 23], [0, 11.97, 0], 59],
    ['arch', [-3.9, 1.65, 6], [0, 3.5, 0], 56],
    ['dusk', [0, 2.2, 29], [0, 12.8, 0], 55],
  ],
  beimen: [
    ['wall', [-5.4, 2.3, 30.8], [0, 7.6, 6.5], 48],
    ['arch', [-0.8, 1.8, 15], [0, 4, 8], 63],
    ['dusk', [0.8, 1.8, 7], [0, 3, -5], 60],
  ],
}
const { page: p, browser, snap } = await boot()
const report = []
try {
  await p.click('#start')
  await p.keyboard.press('h')
  for (const [id, index] of Object.entries({
    wenchang: 18,
    heritage: 17,
    pagoda: 5,
    beimen: 4,
    post: 20,
    oldtown: 19,
    corner: 19,
    wenfeng: 6,
  })) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    if (!(await p.evaluate((key) => !!qa.net.sites[key], id))) continue
    const stop =
      id === 'corner'
        ? await p.evaluate(() => qa.net.stops.findIndex((s) => s.name === '百货大楼'))
        : index
    assert.ok(await p.evaluate((i) => qa.jump(i, 'walk'), stop < 0 ? index : stop))
    for (const [key, eye, to, fov] of views[id]) {
      const shot = await p.evaluate(
        ({ id, eye, to, fov, key }) => {
          const { x, z, a } = qa.net.sites[id]
          const pos = ([u, h, v]) => [
            x + u * Math.cos(a) + v * Math.sin(a),
            h,
            z - u * Math.sin(a) + v * Math.cos(a),
          ]
          if (qa.s.hour >= 16 !== (key === 'dusk')) qa.action('KeyT')
          qa.cam(pos(eye), pos(to), fov)
          return { id, key, eye, to, fov, hour: qa.s.hour }
        },
        { id, eye, to, fov, key },
      )
      await p.waitForTimeout(210)
      await snap(id + '-' + key)
      report.push({ ...shot, ...(await p.evaluate(() => qa.stats().info)) })
    }
  }
  fs.writeFileSync(dir + 'cameras.json', JSON.stringify(report, null, 2))
  assert.deepEqual(issues, [])
  console.log(report.map((r) => [r.id, r.key, r.calls, r.triangles]))
} finally {
  await browser.close()
}
