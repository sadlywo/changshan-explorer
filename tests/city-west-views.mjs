import { boot, issues } from './edge.mjs'
import assert from 'node:assert/strict'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const views = [
    ['ximen', 'front', [0.16, 1.776, 9.433], [0, 1.972, 4.295], 48],
    ['ximen', 'cart', [0.929, 1.638, 4.991], [-1.017, 1.129, 3.642], 65],
    ['ximen', 'wok', [-0.122, 1.881, 5.072], [-0.813, 1.142, 4.314], 44],
    ['ximen', 'through', [0.321, 1.64, 1.259], [0.056, 1.743, -4.229], 61],
    ['ximen', 'bakery', [-5.635, 1.933, 14.488], [-5.58, 2.563, 4.939], 49],
    ['ximen', 'oven', [-5.635, 1.911, 3.944], [-5.795, 1.411, -1.138], 64],
    ['ximen', 'plate', [-5.244, 1.734, -0.712], [-5.63, 1.119, -1.414], 44],
    ['ximen', 'block', [-7.6, 4.85, 16.231], [8.111, 3.978, 5.311], 58],
    ['longmen', 'front', [-0.252, 2.405, 12.489], [0, 2.91, 5.825], 47],
    ['longmen', 'tiles', [-3.612, 1.917, 9.548], [0.186, 3.998, 5.562], 53],
    ['longmen', 'hall', [0.076, 1.742, 4.926], [-0.115, 1.405, -1.313], 66],
    ['longmen', 'wonton', [-0.129, 1.669, -1.181], [-0.365, 1.118, -1.619], 35],
    ['longmen', 'kitchen', [0.63, 1.803, 0.309], [0.008, 1.428, -1.908], 64],
    ['longmen', 'grill', [0.551, 1.91, -0.862], [1.082, 1.127, -1.736], 48],
    ['longmen', 'bowl', [-1.17, 1.461, 3.194], [-1.626, 1.001, 3.441], 32],
    ['longmen', 'night', [-2.492, 1.966, 12.738], [0.094, 2.715, 5.487], 51],
    ['ximen', 'night', [0.476, 1.771, 7.522], [-0.071, 1.783, 3.623], 52],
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
