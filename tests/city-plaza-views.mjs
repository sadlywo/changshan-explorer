import { boot, issues } from './edge.mjs'
import assert from 'node:assert/strict'
const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  const views = [
    ['entry', [0, 1.89, 18.2], [0, 2.01, 9.1], 58],
    ['foyer', [0, 1.77, 10.53], [0, 2.42, 0.97], 62],
    ['lounge', [-4.19, 1.77, 7.88], [1.693, 2.34, 2.35], 74],
    ['desk', [2.417, 1.791, 4.35], [1.977, 1.842, 0.056], 67],
    ['bouquet', [-1.477, 1.574, 6.97], [0.343, 1.547, 5.44], 51],
    ['ceiling', [1.13, 1.95, 8.62], [-0.48, 3.925, 4.662], 69],
    ['lift', [6, 1.781, 3.19], [6, 1.7, -2.16], 56],
    ['car', [6, 1.743, -2.394], [6, 1.5, -4.617], 61],
    ['upstairs', [5.032, 1.507, -0.996], [15.391, 1.415, -1], 68],
    ['number', [11.39, 1.642, -1.614], [10.759, 1.464, 0.148], 69],
    ['bed', [13.061, 1.424, 1.1], [16.639, 1.121, 3.85], 65],
    ['bedding', [16.22, 1.278, 1], [16.22, 1.137, 3.764], 66],
    ['table', [18.6, 1.257, 2.642], [16.35, 1.217, 0.08], 74],
    ['wash', [12.234, 1.567, 2.407], [9.812, 1.143, 3.353], 70],
    ['window', [18.691, 1.54, 1.374], [20.18, 1.4, 2.561], 68],
    ['view', [19.99, 1.702, 1.92], [33, -3, 0.77], 56],
    ['bed-night', [13.261, 1.35, 1.012], [17.23, 1.006, 3.61], 63],
    ['night', [19.916, 1.68, 1.93], [33, -1, 3.43], 69],
  ]
  for (const [i, [key, eye, look, fov]] of views.entries()) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(key)) continue
    await page.evaluate(
      ([i, key, eye, look, fov]) => {
        const { s, net } = qa
        if (i === 0)
          qa.jump(
            net.stops.findIndex((st) => st.name === '东方广场'),
            'walk',
          )
        const { x, z, a } = net.sites.mall,
          c = Math.cos(a),
          r = Math.sin(a),
          high = i >= 8
        const convert = ([u, y, v]) => [x + u * c + v * r, y + (high ? 45.945 : 0), z - u * r + v * c]
        const [X, , Z] = convert(eye)
        Object.assign(s.person, { x: X, z: Z, a })
        if (net.hotel) net.hotel.level = high ? 18 : i === 0 ? 0 : 1
        if (key.includes('night') && s.hour < 16) qa.action('KeyT')
        qa.cam(convert(eye), convert(look), fov)
      },
      [i, key, eye, look, fov],
    )
    await page.waitForTimeout(234)
    await snap(key)
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
