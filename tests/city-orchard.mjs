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
        const near = qa.stats().near,
          active = net.workshopAt(p.x, p.z)?.activity
        const wall = blocks.map((q) => drive.clear(point(q), 'walk', false))
        const back = [...route.slice(0, -1).reverse(), start].map(walk)
        route.forEach(walk)
        return { out, back, near, active, wall }
      },
      { id, points, blocks },
    )
    fs.writeFileSync(dir + id + '-path.json', JSON.stringify(report, null, 2))
    console.log(id, report.active, report.near, report.wall)
    assert.ok(
      [...report.out, ...report.back].every((w) => w.error < 0.092),
      JSON.stringify(report),
    )
    assert.ok(report.out.at(-1).in)
    assert.ok(report.wall.every((x) => !x))
    assert.equal(report.near, 'record')
    await interact()
    await page.waitForSelector('#dialog.record', { timeout: 3000 })
  }
  const click = async (id) =>
    mobile ? page.tap('#' + id, { timeout: 3800 }) : page.click('#' + id, { timeout: 3800 })
  await visit(
    'academy',
    [
      [0, 8.177],
      [0, 5.93],
      [0, 2.41],
      [0, -1.41],
      [0, -2.87],
    ],
    [
      [1.18, 5.36],
      [-4.98, 2.4],
      [5.11, 2.41],
      [0, -4.21],
      [4, -1.07],
      [6.45, -5.77],
    ],
  )
  await click('draw')
  const area = await page.locator('#sheet').boundingBox()
  const checksum = () => page.evaluate(() => document.getElementById('sheet').toDataURL().length)
  const blank = await checksum()
  const tap = async (x, y) => {
    const u = area.x + area.width * x,
      v = area.y + area.height * y
    if (mobile) await page.touchscreen.tap(u, v)
    else await page.mouse.click(u, v)
  }
  await tap(0.44, 0.41)
  assert.notEqual(await checksum(), blank)
  await click('undo')
  assert.equal(await checksum(), blank)
  const touch = mobile ? await page.context().newCDPSession(page) : undefined
  for (let j = 0; j < 3; j++) {
    const pigment = j === 0 ? 'ink1' : 'ink0'
    await click(pigment)
    await page.waitForSelector('#' + pigment + '[aria-pressed=true]', { timeout: 1250 })
    for (let i = 0; i <= 38; i++) {
      const x = area.x + (0.043 + i * 0.021) * area.width
      const y =
        area.y +
        area.height *
          (0.365 +
            j * 0.148 +
            0.108 * Math.sin(i * 0.5 + j * 1.81) +
            0.105 * Math.sin(i * 0.212 - j * 1.7))
      if (touch)
        await touch.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y }],
        })
      else {
        await page.mouse.move(x, y)
        if (!i) await page.mouse.down()
      }
    }
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
  }
  await touch?.detach()
  const marked = await page.evaluate(() => {
    const c = document.getElementById('sheet')
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
    let columns = 0
    for (let x = 0; x < c.width; x++) {
      for (let y = 0; y < c.height; y++)
        if (data[(y * c.width + x) * 4] < 110) {
          columns++
          break
        }
    }
    return columns / c.width
  })
  console.log('ink coverage', marked)
  if (marked <= 0.74) await snap('narrow')
  assert.ok(marked > 0.74, 'strokes should span the paper')
  await click('seal')
  await page.waitForSelector('#seal[aria-pressed=true]', { timeout: 1250 })
  await tap(0.902, 0.76)
  const ink = await checksum()
  assert.ok(ink > blank)
  await snap('ink-sheet')
  if (!mobile) {
    const download = page.waitForEvent('download', { timeout: 5500 })
    await click('png')
    const png = await download
    await png.saveAs(dir + 'ink.png')
    const data = fs.readFileSync(dir + 'ink.png')
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [1280, 512])
  }
  await click('hang')
  await snap('ink-hung')
  await interact()
  await click('draw')
  assert.equal(await checksum(), ink)
  await click('blank')
  assert.equal(await checksum(), blank)
  await click('original')
  const wing = (u, t) => [-(u + t) * Math.SQRT1_2, -7 + (u - t) * Math.SQRT1_2]
  await visit('library', [
    [0, 6],
    [0, 2.26],
    [0, -3.1],
    [0, -8.69],
    [-4.21, -8.69],
    wing(5.12, 4.915),
    wing(11.565, 4.915),
  ])
  await click('read')
  assert.equal(await page.isDisabled('#prev'), true)
  await snap('book-1')
  await click('next')
  await snap('book-2')
  await click('next')
  await snap('book-3')
  assert.equal(await page.isDisabled('#next'), true)
  await click('prev')
  await click('close')
  const money = await page.evaluate(() => qa.s.money)
  await visit(
    'citrus',
    [
      [0, 10.85],
      [0, 7],
      [0, 4.3],
      [0, -0.9],
      [0, -3.16],
    ],
    [
      [0, -4.61],
      [1.87, 8.656],
      [4.02, -0.1],
      [-8.71, -0.77],
      [-6.81, -8.43],
      [0, -10.92],
      [-1.034, -5.582],
    ],
  )
  await click('pick')
  await click('more')
  await click('more')
  await click('less')
  await snap('weigh')
  assert.match(await page.innerText('#weight'), /0\.600/)
  await click('close')
  assert.equal(await page.evaluate(() => qa.s.money), money)
  await interact()
  await click('pick')
  await click('more')
  await click('pay')
  assert.equal(await page.evaluate(() => qa.s.money), money - 6)
  if (mobile) await click('bag')
  else await page.keyboard.press('b')
  assert.match(await page.innerText('#dialog'), /常山胡柚 × 2/)
  await click('eat0')
  await click('close')
  assert.equal(await page.evaluate(() => qa.s.bag[0].count), 1)
  await page.reload()
  await page.waitForFunction(() => window.qa?.stats().frame > 2)
  assert.deepEqual(await page.evaluate(() => [qa.s.money, qa.s.bag[0]]), [
    money - 6,
    { name: '常山胡柚', count: 1 },
  ])
  await page.click('#start')
  if (mobile || process.env.SKIP_SCENES) {
    assert.deepEqual(issues, [])
  } else {
    await page.keyboard.press('h')
    for (const [id, views] of Object.entries({
      academy: [
        ['front', [-2.92, 1.59, 12.75], [0, 3.17, 6.02], 47],
        ['arch', [0.08, 1.71, 9.62], [0, 1.91, 0.3], 56],
        ['garden', [-1.3, 1.86, 4.57], [0.17, 1.93, -1.34], 71],
        ['paint', [0.39, 1.771, -1.35], [0.19, 2.024, -5.5], 66],
        ['ink', [-1.63, 1.85, -2.72], [0.22, 1.36, -4.62], 52],
        ['wall', [2.932, 1.86, -2.03], [-0.616, 2.425, -6.17], 57],
      ],
      citrus: [
        ['front', [-2.78, 2.02, 33.86], [0, 11.79, 5.36], 54],
        ['store', [-2.88, 1.697, 16.13], [0, 3.38, 7.49], 64],
        ['entry', [0, 1.71, 7.38], [0.13, 1.55, -3.93], 66],
        ['counter', [-0.839, 1.71, -1.78], [0.081, 1.46, -5.1], 62],
        ['scale', [0.425, 1.642, -4.003], [0.038, 1.481, -4.612], 43],
        ['clerk', [0.512, 1.762, -3.344], [-0.788, 1.468, -5.526], 48],
        ['fruit', [0.54, 1.86, 0.71], [4.38, 1.162, -0.586], 59],
        ['dusk', [0.284, 1.788, 4.16], [0.11, 1.68, -3.6], 65],
      ],
    })) {
      if (process.env.ONLY && id !== process.env.ONLY) continue
      await page.evaluate((id) => qa.jump(qa.net.extraStops.get(id), 'walk'), id)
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
            if (name === 'dusk') qa.action('KeyT')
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
  }
} finally {
  await browser.close()
}
