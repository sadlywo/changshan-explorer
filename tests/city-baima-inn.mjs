import { boot, issues, dir } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const mobile = !!process.env.MOBILE
const { page, browser, snap } = await boot(mobile)
try {
  await page.click('#start')
  const interact = async () =>
    mobile ? page.tap('#prompt', { timeout: 4000 }) : page.keyboard.press('e')
  const visit = async (id, points, blocks = []) => {
    const report = await page.evaluate(
      ({ id, points, blocks }) => {
        const { net, s, drive } = qa
        if (!qa.jump(net.extraStops.get(id), 'walk')) throw Error('jump ' + id)
        const { x, z, a } = net.sites[id],
          c = Math.cos(a),
          r = Math.sin(a)
        const point = ([u, v]) => ({ x: x + u * c + v * r, z: z - u * r + v * c, a })
        const p = s.person,
          start = { ...p }
        const walk = (q) => {
          const len = Math.hypot(p.x - q.x, p.z - q.z)
          p.a = Math.atan2(p.x - q.x, p.z - q.z)
          for (let i = 0; i < Math.round((len * 60) / 1.58); i++) drive.tick(1 / 60, 1, 0, false, false)
          drive.stop()
          return {
            error: Math.hypot(p.x - q.x, p.z - q.z),
            name: net.recordAt(p.x, p.z)?.name,
            y: net.y(p.x, p.z),
            in: net.indoors(p.x, p.z),
          }
        }
        const route = points.map(point),
          out = route.map(walk)
        const near = qa.stats().near
        const wall = blocks.map((q) => drive.clear(point(q), 'walk', false))
        const back = [...route.slice(0, -1).reverse(), start].map(walk)
        route.forEach(walk)
        return { out, back, near, wall }
      },
      { id, points, blocks },
    )
    fs.writeFileSync(
      dir + id + '-' + report.out.at(-1).name + '-path.json',
      JSON.stringify(report, null, 2),
    )
    console.log(id, report.out.at(-1).name, report.near, report.wall)
    assert.ok(
      [...report.out, ...report.back].every((w) => w.error < 0.092),
      JSON.stringify(report),
    )
    assert.ok(report.out.at(-1).in)
    assert.ok(report.wall.every((x) => !x))
    assert.equal(report.near, 'record')
    const { out } = report
    if (out.length > 7) {
      assert.ok(Math.abs(out[6].y - 2.368) < 0.02 && Math.abs(out.at(-1).y - 4.548) < 0.02)
      assert.ok(out.slice(1).every((q) => q.in))
    }
    await interact()
    await page.waitForSelector('#dialog.record', { timeout: 3000 })
  }
  const click = async (id) =>
    mobile ? page.tap('#' + id, { timeout: 3800 }) : page.click('#' + id, { timeout: 3800 })
  if (!process.env.VIEWS) {
    const entrance = [
      [4.84, 6.07],
      [4.84, 4.522],
      [4.84, 3.12],
      [3.48, 2.63],
      [3.322, -3.324],
    ]
    const stairs = [...entrance, [1.8, -3.324], [-1.68, -3.324], [-5.16, -3.324]]
    await visit(
      'aifei',
      [
        [4.84, 6.85],
        [-3.6, 6.85],
        [-3.6, 4.702],
        [-3.57, 0.87],
      ],
      [
        [-4.85, 5.563],
        [-2.2, 1.34],
      ],
    )
    assert.match(await page.innerText('#dialog'), /街角杂货/)
    await click('close')
    await visit(
      'aifei',
      [
        [4.84, 6.85],
        [18, 6.85],
        [18, 4.149],
        [18, -0.854],
      ],
      [
        [16.37, 1.24],
        [20, 4.941],
      ],
    )
    assert.match(await page.innerText('#dialog'), /柚香茶礼/)
    await click('close')
    await visit(
      'aifei',
      [
        [4.84, 4.12],
        [6.12, 3.19],
        [7.946, 3.16],
      ],
      [
        [8.972, 2.229],
        [2.299, 1.484],
      ],
    )
    assert.match(await page.innerText('#dialog'), /大堂/)
    await click('close')
    await visit(
      'aifei',
      [...stairs, [-12.076, -3.34], [-12.076, 0.533], [-13.645, 2.97]],
      [
        [-13.5, 4.12],
        [-10.816, 2.12],
        [-8.684, -1.56],
      ],
    )
    assert.match(await page.innerText('#dialog'), /洗衣房/)
    await click('close')
    await visit(
      'aifei',
      [...stairs, [-9.518, -3.335], [-9.518, 0.159], [-9.364, 3.71]],
      [
        [-7.355, 1.798],
        [-7.622, 5.14],
      ],
    )
    assert.match(await page.innerText('#dialog'), /201 室/)
    await snap('guest')
    const hour = await page.evaluate(() => qa.s.hour)
    await click('innRest')
    assert.notEqual(await page.evaluate(() => qa.s.hour), hour)
    await page.evaluate(() => qa.action('KeyT'))
  }
  if (!mobile && !process.env.SKIP_SCENES) {
    await page.keyboard.press('h')
    const id = 'aifei'
    await page.evaluate((id) => qa.jump(qa.net.extraStops.get(id), 'walk'), id)
    const views = [
      ['front', [3.2, 2.595, 23.86], [3.55, 6.767, 5.08], 58],
      ['row', [-19.712, 3.15, 22.65], [2.8, 7.529, 5], 55],
      ['entry', [4.398, 2.328, 19.024], [3.92, 4.38, 5.318], 47],
      ['shop', [-4.93, 1.73, 10.14], [-3.201, 1.727, 4.21], 55],
      ['stock', [-3.659, 1.866, 5.379], [-3.568, 1.57, 1.044], 73],
      ['tea', [18.01, 1.722, 4.808], [17.505, 1.45, 0.28], 66],
      ['desk', [4.247, 1.827, 2.029], [9.622, 1.754, 2.144], 62],
      ['lobby', [3.783, 1.903, 4.58], [5.815, 1.987, -0.692], 70],
      ['books', [5.251, 1.844, 3.728], [7.18, 1.947, -1.093], 61],
      ['stairs', [3.285, 1.88, -3.342], [-3.712, 4.883, -3.208], 63],
      ['hall', [-4.021, 5.675, -3.385], [-14.411, 6.212, -3.3], 57],
      ['bed', [-9.826, 6.067, 4.334], [-7.183, 5.905, 0.978], 69],
      ['tv', [-6.374, 6.022, 4.414], [-8.791, 5.981, 1.638], 64],
      ['street', [-8.667, 6.176, 3.381], [-8.06, 5.626, 6.711], 67],
      ['laundry', [-11.968, 6.213, -1.285], [-13.687, 5.936, 4.3], 57],
      ['dusk', [3.268, 2.1, 23.17], [4.63, 6.388, 5.07], 56],
      ['lights', [-15.5, 2.264, 22.53], [4.369, 6.58, 5], 51],
      ['late', [4.814, 1.861, 5.349], [6.218, 1.972, -0.755], 67],
    ]
    for (const [name, eye, look, fov] of views) {
      await page.evaluate(
        ([id, name, eye, look, fov]) => {
          const { x, z, a } = qa.net.sites[id],
            co = Math.cos(a),
            si = Math.sin(a)
          const world = ([u, h, v]) => [
            x + u * co + v * si,
            h + qa.net.elevation(id),
            z - u * si + v * co,
          ]
          if (name === 'dusk' && qa.s.hour < 16) qa.action('KeyT')
          const [px, , pz] = world(eye)
          Object.assign(qa.s.person, { x: px, z: pz })
          qa.cam(world(eye), world(look), fov)
        },
        [id, name, eye, look, fov],
      )
      await snap(id + '-' + name)
    }
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
