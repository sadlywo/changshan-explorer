import { boot, issues } from './edge.mjs'
import assert from 'node:assert/strict'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const views = [
    ['steam', 'front', [-1.21, 2.193, 13.41], [0, 3.114, 5.321], 52],
    ['steam', 'shelf', [0.644, 1.752, 4.914], [-1.227, 1.456, 1.122], 68],
    ['steam', 'steamers', [-1.184, 1.958, 3.734], [-2.262, 1.352, 2.736], 52],
    ['steam', 'counter', [0.271, 1.708, 2.238], [0.157, 1.413, -0.698], 63],
    ['steam', 'cake', [-1.091, 1.892, 0.122], [-1.512, 1.217, -0.667], 52],
    ['steam', 'slices', [1.997, 1.72, 0.247], [1.542, 1.223, -0.698], 49],
    ['steam', 'street', [-12.261, 2.156, 13.689], [5.137, 2.748, 4.748], 56],
    ['riverPot', 'front', [0.826, 1.986, 16.158], [0, 3.749, 5.271], 51],
    ['riverPot', 'kitchen', [0.227, 1.629, 4.756], [-0.276, 1.37, -2.473], 71],
    ['riverPot', 'table', [-1.532, 1.651, 3.582], [-3.368, 1.241, 2.91], 59],
    ['riverPot', 'pot', [-2.864, 1.793, 3.226], [-3.392, 1.142, 2.936], 41],
    ['riverPot', 'greens', [-2.871, 1.735, -0.84], [-0.477, 1.369, -2.694], 51],
    ['laneSnack', 'front', [-1.067, 1.886, 14.993], [0, 2.947, 5.211], 51],
    ['laneSnack', 'bar', [-0.13, 1.649, 4.871], [-0.224, 1.54, -0.296], 68],
    ['laneSnack', 'wok', [-1.393, 2.047, 4.121], [-2.561, 1.166, 2.788], 51],
    ['laneSnack', 'spice', [0.411, 1.731, 0.746], [-0.04, 1.319, -0.62], 54],
    ['laneSnack', 'dusk', [4.118, 2.104, 12.029], [0.212, 3.602, 5.05], 66],
    ['riverPot', 'night', [0.406, 1.971, 13.111], [0, 3.524, 5.362], 62],
    ['steam', 'night', [1.018, 2.141, 13.458], [0.109, 3.195, 5.426], 53],
  ]
  let last = ''
  for (const [id, name, eye, look, fov] of views) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id + '-' + name)) continue
    const site = id
    await page.evaluate(
      ([id, name, eye, look, fov, site, move]) => {
        if (move) qa.jump(qa.net.extraStops.get(site), 'walk')
        const { x, z, a } = qa.net.sites[id],
          c = Math.cos(a),
          s = Math.sin(a)
        const at = ([u, y, v]) => [x + u * c + v * s, y, z - u * s + v * c]
        if (['dusk', 'night'].includes(name) && qa.s.hour < 16) qa.action('KeyT')
        const [px, , pz] = at(eye)
        Object.assign(qa.s.person, { x: px, z: pz })
        qa.cam(at(eye), at(look), fov)
      },
      [id, name, eye, look, fov, site, site !== last],
    )
    last = site
    await snap(id + '-' + name)
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
