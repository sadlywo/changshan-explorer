import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dir, issues, url } from './edge.mjs'
import { chromium } from 'playwright'

// Each pose is local to the street. Use the same camera on both builds.
// A 3:2 frame matches the source photograph without applying an image crop.
const views = [
  ['street', [1.7, 1.73, -0.62], [-4.76, 1.89, -3.83], 69],
  ['plates', [2.917, 2.035, 2.434], [-4.761, 2.746, -2.663], 47.1],
  ['row', [3.38, 2.05, 2.73], [-4.66, 2.785, -2.921], 43.18],
  ['arch', [-0.297, 1.745, 0.309], [-4.76, 2.304, 0], 64],
  ['clinic', [-1.94, 1.639, -0.149], [-4.783, 2.929, -0.021], 62],
  ['court', [-3.674, 1.811, 0.134], [-9.588, 1.94, 0.077], 51],
  ['craft', [-0.286, 1.639, -4.243], [-4.773, 1.985, -4.81], 57],
  ['corner', [-1.241, 1.727, -5.896], [-3.928, 1.899, -8.979], 66],
  ['roof', [-0.333, 3.361, -3.39], [-4.515, 3.822, -6.044], 42],
  ['side', [0.261, 1.658, -9.361], [-3.693, 1.948, -9.752], 56],
  ['tiles', [-1.657, 3.776, -1.494], [-4.386, 4.272, -0.878], 51],
  ['reverse', [-0.83, 1.679, -11.649], [-4.436, 2.402, -6.142], 69],
  ['night', [3.38, 2.05, 2.73], [-4.66, 2.785, -2.921], 43.18],
]
const browser = await chromium.launch({
  channel: process.env.PW_BROWSER || 'msedge',
  args: ['--enable-webgl', '--enable-unsafe-swiftshader'],
})
fs.mkdirSync(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 900 } })
  page.on('pageerror', (error) => issues.push(error.message))
  page.on('console', (event) => {
    if (event.type() === 'error') issues.push(event.text())
  })
  await page.goto(url + '?qa=1', { waitUntil: 'domcontentloaded', timeout: 165000 })
  await page.waitForFunction(() => window.qa?.stats().frame > 2, null, { timeout: 165000 })
  const snap = async (id) => {
    await page.evaluate(
      () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))),
    )
    await page.screenshot({ path: dir + id + '.jpg', quality: 93, timeout: 48000 })
  }
  await page.click('#start')
  const trace = await page.evaluate(() => {
    const { s, v, net, drive } = qa
    qa.jump(4, 'walk')
    v.first = true
    const { x, z, a } = net.sites.beimen,
      c = Math.cos(a),
      r = Math.sin(a)
    const pt = ([u, t]) => ({ x: x + u * c + t * r, z: z - u * r + t * c, a })
    const p = s.person
    drive.stop()
    Object.assign(p, pt([0, 2.785]))
    const route = []
    function go(u, t) {
      const next = pt([u, t])
      p.a = Math.atan2(p.x - next.x, p.z - next.z)
      const frames = Math.round((Math.hypot(next.x - p.x, next.z - p.z) * 60) / 1.58)
      for (let i = 0; i < frames; i++) drive.tick(1 / 60, 1, 0, false, false)
      drive.stop()
      const contact = net.recordAt(p.x, p.z)
      const sample = {
        u,
        t,
        error: Math.hypot(next.x - p.x, next.z - p.z),
        inside: net.indoors(p.x, p.z),
        name: contact?.name,
        viewed: false,
      }
      if (contact) {
        qa.action('KeyE')
        const card = document.querySelector('#dialog.record')
        sample.viewed = !!card && card.textContent.includes(contact.name)
        card?.querySelector('#close')?.click()
      }
      route.push(sample)
    }
    for (const [u, t] of [
      [-8.143, 0.02],
      [-8.18, -6.64],
      [-7.954, -10.46],
    ]) {
      go(0, t)
      go(u, t)
      go(0, t)
    }
    go(0, 2.785)
    const misses = [
      [-4.68, -1.59],
      [-4.68, 1.51],
      [-4.93, -4.029],
      [-4.332, -7.708],
      [-3.71, -8.839],
      [-3.71, -11.57],
      [-9.974, 0.09],
    ].filter((l) => drive.clear(pt(l), 'walk', false))
    return { route, misses }
  })
  fs.writeFileSync(dir + 'route.json', JSON.stringify(trace, null, 2))
  console.log(
    'west row',
    trace.route.filter((p) => p.inside).map((p) => p.name),
    'misses',
    trace.misses,
    'max error',
    Math.max(...trace.route.map((p) => p.error)),
  )
  if (!process.env.NO_SCREENSHOTS) {
    await page.keyboard.press('h')
    for (const [id, eye, look, fov] of views) {
      await page.evaluate(
        ([id, eye, look, fov]) => {
          const { x, z, a } = qa.net.sites.beimen,
            c = Math.cos(a),
            s = Math.sin(a)
          const ray = ([u, y, t]) => [x + u * c + t * s, y, z - u * s + t * c]
          if (id === 'street' || id === 'night') {
            qa.s.hour = id === 'night' ? 20.25 : 10.15
            qa.sync()
          }
          qa.cam(ray(eye), ray(look), fov)
        },
        [id, eye, look, fov],
      )
      await snap(id)
    }
  }
  assert.deepEqual(
    trace.route.filter((p) => p.inside).map((p) => p.name),
    ['济时医馆', '中医文创馆', '济时造物局'],
  )
  assert.ok(
    trace.route.every((p) => p.error < 0.042 && (!p.inside || p.viewed)),
    JSON.stringify(trace.route),
  )
  assert.deepEqual(trace.misses, [])
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
