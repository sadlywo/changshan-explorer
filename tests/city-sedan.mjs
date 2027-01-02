import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page, browser, snap } = await boot()
try {
  await page.click('#start')
  const report = await page.evaluate(() => {
    const { s, net, drive } = qa
    const index = net.stops.findIndex((t) => t.name === '大街花轿行')
    if (index < 0 || !qa.jump(index, 'walk')) throw Error('Missing alley entrance')
    const { x, z } = net.sites.sedan
    const p = s.person
    const path = [],
      opened = []
    let stamp = false
    const start = [p.x - x, p.z - z]
    const walk = (u, v) => {
      const px = x + u,
        pz = z + v,
        len = Math.hypot(p.x - px, p.z - pz)
      p.a = Math.atan2(p.x - px, p.z - pz)
      const frames = Math.round((len * 60) / 1.58)
      for (let i = 0; i < frames; i++) drive.tick(1 / 60, 1, 0, false, false)
      drive.stop()
      if (!stamp && qa.stats().near === 'postcard') {
        qa.action('KeyE')
        stamp = !!document.querySelector('#dialog.postcard #paper canvas')
        document.querySelector('#dialog #close')?.click()
      }
      const rec = net.recordAt(p.x, p.z)
      if (rec && !opened.includes(rec.name)) {
        qa.action('KeyE')
        const el = document.getElementById('dialog')
        if (el.classList.contains('record') && el.textContent.includes(rec.name)) opened.push(rec.name)
        el.querySelector('button#close')?.click()
      }
      path.push({
        u,
        v,
        actual: [+(p.x - x).toFixed(3), +(p.z - z).toFixed(3)],
        error: +Math.hypot(p.x - px, p.z - pz).toFixed(4),
        room: rec?.name,
        inside: net.indoors(p.x, p.z),
        y: net.y(p.x, p.z),
      })
    }
    for (const point of [
      [-7.83, 9.82],
      [0, 9.82],
      [0, 3.27],
      [0, -1.74],
      [-3.477, -1.72],
      [-3.477, -4.86],
      [3.61, -4.86],
      [3.61, -1.72],
      [0, -1.72],
      [0, 9.81],
      [-12.37, 9.81],
      [-12.37, 1.13],
      [-12.37, -2.07],
      [-10.31, -2],
      [-12.37, -1.97],
      [-12.37, 9.82],
      [12.13, 9.82],
      [12.13, 2.98],
      [13.53, 2.98],
      [13.53, -3.64],
      [10.86, -2.91],
      [13.53, -2.91],
      [13.53, 3.13],
      [12.13, 3.13],
      [12.13, 9.81],
      [-7.83, 9.81],
      start,
    ])
      walk(...point)
    const through = [
      [0, -3.68],
      [2.37, 1.02],
      [-2.37, 1.02],
      [-7.83, 26.671],
      [0, 8.4],
      [12.13, 5.22],
      [-12.37, 3.01],
      [-15.76, -1.61],
      [-8.73, -2.67],
      [11.13, -0.67],
      [16.42, -2.23],
      [8.99, -3.92],
      [1.707, 5.83],
      [2.62, -5.969],
      [-10.071, 3],
      [16.7, 2.5],
    ].map(([u, v]) => drive.clear({ x: x + u, z: z + v, a: 0 }, 'walk', false))
    return { start, path, opened, through, stamp }
  })
  fs.writeFileSync(dir + 'alley.json', JSON.stringify(report, null, 2))
  const failures = report.path.filter((p) => p.error > 0.09)
  console.log(
    'Entrance, exhibits, door checks and deviations',
    report.start,
    report.opened,
    report.through,
    failures.slice(0, 3),
  )
  await page.keyboard.press('h')
  for (const [name, eye, target, fov] of [
    ['entrance', [-7.83, 1.716, 33.64], [-7.83, 2.062, 20], 60],
    ['alley', [-7.83, 1.873, 16.42], [-7.822, 2.131, 2.473], 65],
    ['alleyRow', [-16.63, 2.063, 10.62], [1.38, 2.869, 1.796], 70],
    ['row', [17.691, 2.18, 10.15], [-1.96, 3.329, 2.238], 73],
    ['roof', [0, 52, 0.131], [0, 0, 0], 35],
    ['courtyard', [-0.614, 1.75, 9.721], [0.143, 2.661, -0.431], 64],
    ['bridal', [-0.943, 1.774, 2.361], [0.146, 1.58, -3.47], 53],
    ['front', [0.093, 1.66, -1.612], [0, 1.548, -3.61], 70],
    ['chair', [2.94, 1.768, -1.476], [0.162, 1.475, -3.852], 57],
    ['close', [-1.022, 1.839, -1.849], [0.22, 1.738, -3.895], 55],
    ['workshop', [-12.45, 1.716, 1.952], [-13.74, 1.61, -2.888], 69],
    ['craft', [-13.631, 2.041, -0.396], [-15.78, 1.236, -1.625], 62],
    ['shade', [-12.51, 1.906, -0.079], [-8.88, 1.767, -2.948], 54],
    ['well', [13.404, 1.938, 3.316], [10.683, 1.494, -2.174], 64],
    ['sky', [12.227, 1.839, 1.144], [11.277, 5.442, -0.847], 77],
    ['bench', [13.601, 1.79, -3.839], [16.17, 1.361, -0.97], 68],
    ['dusk', [-12.473, 1.82, 6.526], [-12.37, 2.017, -1.241], 63],
    ['night', [0.738, 1.741, 6.586], [-0.111, 1.892, -1.69], 63],
  ]) {
    await page.evaluate(
      ([name, eye, target, fov]) => {
        const { x, z } = qa.net.sites.sedan
        const map = ([u, y, v]) => [x + u, y, z + v]
        if (name === 'dusk') qa.action('KeyT')
        Object.assign(qa.s.person, { x: x + eye[0], z: z + eye[2] })
        qa.cam(map(eye), map(target), fov)
      },
      [name, eye, target, fov],
    )
    await snap(name)
  }
  assert.deepEqual(failures, [])
  assert.equal(report.stamp, true)
  assert.deepEqual(report.opened, ['大街 25 号花轿行', '前进弄 3 号民居', '大街 22 号民居'])
  assert.deepEqual(report.through, [
    false,
    false,
    false,
    true,
    true,
    true,
    true,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ])
  assert.ok(report.path.every((e) => e.inside === (!!e.room && !(e.u === 0 && e.v > 0))))
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
