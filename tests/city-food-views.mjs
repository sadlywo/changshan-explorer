import { boot, issues } from './edge.mjs'
import assert from 'node:assert/strict'
const { browser, page, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const views = [
    ['dazhong', 'front', [0.2, 2.24, 16.31], [0, 3.64, 5.28], 45],
    ['dazhong', 'kitchen', [-1.28, 1.82, 4.13], [-0.39, 1.54, -2.57], 64],
    ['dazhong', 'wok', [-0.5, 1.94, -0.81], [-2.08, 1.18, -4.59], 58],
    ['dazhong', 'counter', [2.74, 1.89, 0.37], [0.16, 1.44, -2.18], 65],
    ['donglu', 'front', [-4.74, 2.038, 14.958], [-0.26, 2.8, 5.261], 52],
    ['donglu', 'door', [2.23, 1.566, 9.26], [-0.31, 1.659, 4.78], 62],
    ['donglu', 'menu', [-1.1, 1.91, 1.34], [-2.27, 2.15, -2.45], 58],
    ['youxiang', 'gate', [1.24, 2.471, 34.743], [0, 4.886, 17.786], 56],
    ['donglu', 'diners', [0.324, 1.676, 2.45], [-3.333, 1.234, 3.194], 52],
    ['youxiang', 'axis', [0, 1.921, 21.42], [0, 3.328, -6.425], 66],
    ['youxiang', 'market', [1.492, 1.696, 15.89], [-0.7, 1.625, 3.28], 72],
    ['yaoji', 'front', [0.16, 1.85, 9.96], [0.12, 2.161, 5.303], 71],
    ['yaoji', 'table', [2.401, 1.55, 3.58], [3.066, 0.974, 3.053], 47],
    ['duoyuan', 'racks', [0.267, 1.786, 4.006], [1.277, 1.523, 1.04], 68],
    ['tiantian', 'front', [1.848, 1.95, 13.586], [0.026, 2.929, 5.23], 59],
    ['chungeng', 'front', [0.428, 1.87, 14.59], [0, 2.47, 5.286], 55],
    ['chungeng', 'lobby', [-0.61, 1.878, 4.688], [0.409, 1.81, -2.2], 69],
    ['chungeng', 'blackboard', [-0.56, 1.83, 1.51], [0, 2.03, -2.29], 61],
    ['chungeng', 'plates', [2.652, 1.767, -0.749], [1.513, 1.162, -2.06], 54],
    ['chungeng', 'gallery', [1.927, 1.718, -1.136], [4.841, 1.938, 1.73], 68],
    ['chungeng', 'dusk', [-2.24, 1.65, 11.95], [-0.06, 3.041, 5.267], 57],
    ['youxiang', 'night', [0.23, 2.31, 21.514], [0, 2.51, -5.04], 57],
  ]
  let last = ''
  for (const [id, name, eye, look, fov] of views) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id + '-' + name)) continue
    const site = ['dazhong', 'donglu'].includes(id) ? id : 'youxiang'
    await page.evaluate(
      ([id, name, eye, look, fov, site, move]) => {
        if (move) qa.jump(qa.net.extraStops.get(site), 'walk')
        const { x, z, a } = qa.net.eateries.find((q) => q.key === id) ?? qa.net.sites[id],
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
