import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, issues, dir } from './edge.mjs'

const views = {
  mall: [
    ['service', [-14.614, 1.72, 5.89], [-11.4, 1.53, 4.46], 54],
    ['tea-guests', [8.805, 6.197, -1.77], [9.181, 5.594, 0.723], 54],
    ['entry', [-15.783, 1.72, 13.16], [-16.28, 2.18, 6.71], 59],
    ['stairs', [-15.672, 1.79, 6.86], [-16.28, 3.83, -4.91], 69],
    ['local', [-14.874, 1.795, 2.129], [-20.432, 2.15, 4.175], 68],
    ['landing', [-16.28, 3.989, -4.16], [-16.276, 6.845, -10.16], 58],
    ['balcony', [-18.614, 6.218, -11.51], [-12.62, 3.962, 1.711], 66],
    ['shops', [-9.231, 6.219, -12.63], [2.986, 6.425, -4.99], 63],
    ['books', [-4.82, 6.216, -3.644], [-6.145, 6.258, 0.42], 66],
    ['tea', [6.26, 6.216, -1.94], [8.119, 6.045, 1.459], 63],
    ['bags', [16.875, 6.216, -2.41], [13.561, 5.998, 1.23], 66],
    ['dusk', [-14.813, 1.792, 5.157], [-17.176, 3.575, -4.145], 69],
  ],
  station: [
    ['waiting', [-5.397, 3.276, 4.83], [-8.209, 2.653, 3.57], 53],
    ['steward', [-4.2, 3.318, -6.4], [-2.376, 2.85, -9.784], 59],
    ['entry', [3.6, 2.2, 15.62], [1.8, 4.34, 6], 60],
    ['aisle', [3.65, 3.234, 5.91], [-0.5, 4.12, -8.5], 66],
    ['gates', [-5.65, 3.224, -3.22], [1.84, 4.22, -11.03], 57],
    ['seats', [-6.32, 3.224, 4.824], [-18.6, 3.17, -2.39], 64],
    ['tickets', [32.25, 3.241, 5.25], [30.084, 3.413, 0.156], 62],
    ['exit', [-31.56, 3.241, 5.25], [-32.54, 3.49, 0.153], 69],
    ['square', [3.43, 3.241, 0.15], [2.68, 3.86, 10.52], 62],
  ],
  post: [
    ['front', [4.62, 1.762, 14.239], [3.9, 2.188, 7.14], 62],
    ['lobby', [3.92, 2.061, 8.482], [3.89, 1.65, 2.27], 73],
    ['counter', [3.049, 2.061, 5.253], [4.03, 1.731, 1.74], 63],
    ['stamps', [2.44, 2.061, 6.88], [6.5, 1.717, 5.23], 58],
    ['desk', [5.693, 2.061, 4.613], [1.51, 1.79, 5.287], 58],
    ['street', [4.7, 2.061, 3.92], [3.844, 1.83, 8.498], 62],
  ],
}
const paths = {
  mall: [[-16.28, 14.16, -11.92, 4.58]],
  station: [
    ...[-3.681, 3.681].map((x) => [x, 15.34, -7.8, 1.615]),
    // Approach the outer pair beside the handrails at ±35.
    ...[-29.288, -34.18, 29.288, 34.18].map((x) => [x, 15.3, 3.46, 1.615]),
  ],
  post: [[3.9, 14.01, 3.18, 0.44]],
}
const blocked = {
  mall: [
    [-19.14, 7.49],
    [-14.52, -4.32],
    [-10.36, -4.39],
    [-20.419, 3.95],
    [-20.42, -4.57],
    [-11.86, 4.62],
    [0.72, -8.26],
    [-7.76, 0.73],
    [6.26, 6.67],
    [17.34, 6.67],
    [17.34, -11.244],
    [17.34, -9.236],
  ],
  station: [
    [0, 10.177],
    [11.915, 6.2],
    [-32.118, 6.2],
    [-32.152, 1.46],
    [29.415, 0.36],
    [0, -10],
    [10.23, -3.2],
    [-22.471, -4.912],
    [-25.501, -2.45],
    [24.53, 2.35],
    [-2.967, -9.574],
    [-9.242, 4.223],
    [8.681, 1.433],
    [-8.083, -4.162],
  ],
  post: [
    [5.66, 8.78],
    [2.22, 8.78],
    [3.9, 2.182],
    [1.39, 5.4],
    [6.34, 5.42],
    [1.412, 7.831],
  ],
}

const { page, browser, snap } = await boot()
const report = {}
async function keyboardWalk(id) {
  const [u, start] = paths[id][0]
  const end = { station: 3.38, post: 6.63, mall: -10.71 }[id]
  await page.evaluate(
    ({ id, u, start }) => {
      const { x, z, a } = qa.net.sites[id]
      Object.assign(qa.s.person, {
        x: x + u * Math.cos(a) + start * Math.sin(a),
        z: z - u * Math.sin(a) + start * Math.cos(a),
        a,
      })
      qa.cam()
      qa.v.pitch = id === 'mall' ? 0.171 : 0
      qa.v.first = true
    },
    { id, u, start },
  )
  await page.keyboard.down('Shift')
  for (const [key, target] of [
    ['w', end],
    ['s', start - 1],
  ]) {
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(
        ({ id, target, key }) => {
          const { x, z, a } = qa.net.sites[id]
          const p = qa.s.person
          const offset = (p.x - x) * Math.sin(a) + (p.z - z) * Math.cos(a)
          return key === 'w' ? offset <= target : offset >= target
        },
        { id, target, key },
        { timeout: 22000 },
      )
    } finally {
      await page.keyboard.up(key)
    }
    const inside = await page.evaluate(() => qa.net.indoors(qa.s.person.x, qa.s.person.z))
    assert.equal(inside, key === 'w', id + ' keyboard ' + key)
    if (key === 'w' && !process.env.NO_SCREENSHOTS) await snap(id + '-first-person')
  }
  await page.keyboard.up('Shift')
}
try {
  await page.click('#start')
  await page.keyboard.press('h')
  for (const [id, name] of Object.entries({ station: '常山站', post: '邮政钟楼', mall: '东方广场' })) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue
    const edition = await page.evaluate(() => qa.net.data.edition)
    if (edition !== 'illustration' && id === 'post' && !(await page.evaluate(() => qa.net.sites.post)))
      continue
    assert.ok(
      await page.evaluate(
        (name) =>
          qa.jump(
            qa.net.stops.findIndex((s) => s.name === name),
            'walk',
          ),
        name,
      ),
    )
    const result = await page.evaluate(
      ({ id, paths, blocked }) => {
        const origin = qa.net.sites[id],
          c = Math.cos(origin.a),
          s = Math.sin(origin.a)
        const pos = (u, v) => ({
          x: origin.x + u * c + v * s,
          z: origin.z - u * s + v * c,
          a: origin.a,
        })
        const missed = blocked.filter(([u, v]) => qa.drive.clear(pos(u, v), 'walk', false))
        const routes = paths.map(([u, start, end, y]) => {
          const p = qa.s.person
          Object.assign(p, pos(u, start))
          const offset = () => (p.x - origin.x) * s + (p.z - origin.z) * c
          const from = qa.net.indoors(p.x, p.z)
          const steps = Math.round(((start - end) * 60) / 1.58)
          let maxRise = 0,
            prev = qa.net.y(p.x, p.z)
          for (let j = 0; j < steps; j++) {
            qa.drive.tick(1 / 60, 1, 0, false, false)
            const h = qa.net.y(p.x, p.z)
            maxRise = Math.max(maxRise, Math.abs(h - prev))
            prev = h
          }
          const at = offset(),
            indoors = qa.net.indoors(p.x, p.z)
          if (id === 'mall') {
            const right = () => (p.x - origin.x) * c - (p.z - origin.z) * s
            const walk = (du, dv) => {
              const n = Math.round((Math.hypot(du, dv) * 60) / 1.58)
              for (let i = 0; i < n; i++)
                qa.drive.tick(1 / 60, -Math.sign(dv), Math.sign(du), false, false)
            }
            for (const door of [-4.82, 6.26, 17.34]) {
              // The restaurant stairs now separate the approach to the bag
              // shop from the outer gallery. Walk around the lower newel.
              const turn = door === 17.34 ? -6.54 : end
              if (turn !== end) walk(0, turn - end)
              walk(door - right(), 0)
              walk(0, 4.61 - turn)
              if (
                Math.abs(right() - door) > 0.035 ||
                Math.abs(offset() - 4.61) > 0.035 ||
                !qa.net.indoors(p.x, p.z) ||
                Math.abs(qa.net.y(p.x, p.z) - y) > 0.01
              )
                throw Error('mall room ' + door + ' stopped at ' + [right(), offset()])
              walk(0, turn - 4.61)
              if (turn !== end) {
                walk(6.26 - right(), 0)
                walk(0, end - turn)
              }
            }
            walk(u - right(), 0)
          }
          for (let j = 0; j < steps; j++) qa.drive.tick(1 / 60, -1, 0, false, false)
          const back = offset()
          const ok =
            !from &&
            indoors &&
            Math.abs(at - end) < 0.032 &&
            Math.abs(back - start) < 0.032 &&
            Math.abs(prev - y) < 0.02 &&
            maxRise < 0.17
          return { u, at, back, indoors, y: prev, maxRise, ok }
        })
        return { routes, missed }
      },
      { id, paths: paths[id], blocked: blocked[id] },
    )
    console.log(id, JSON.stringify(result))
    report[id] = result
    if (process.env.KEY_WALK) await keyboardWalk(id)
    if (!process.env.NO_SCREENSHOTS)
      for (const [key, eye, target, fov] of views[id]) {
        await page.evaluate(
          ({ id, key, eye, target, fov }) => {
            const { x, z, a } = qa.net.sites[id]
            const pos = ([u, h, v]) => [
              x + u * Math.cos(a) + v * Math.sin(a),
              h + qa.net.elevation(id),
              z - u * Math.sin(a) + v * Math.cos(a),
            ]
            if (qa.s.hour >= 16 !== (key === 'dusk')) qa.action('KeyT')
            qa.cam(pos(eye), pos(target), fov)
          },
          { id, key, eye, target, fov },
        )
        await snap(id + '-' + key)
      }
  }
  fs.writeFileSync(dir + 'walk.json', JSON.stringify(report, null, 2))
  assert.ok(Object.keys(report).length)
  for (const [id, result] of Object.entries(report)) {
    assert.deepEqual(result.missed, [], id + ' wall and furniture collisions')
    assert.ok(
      result.routes.every((r) => r.ok),
      id + ' walk in and out',
    )
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
