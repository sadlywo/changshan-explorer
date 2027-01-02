import { boot, dir, issues } from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { page, browser } = await boot()
try {
  await page.click('#start')
  await page.keyboard.press('h')
  // Let the actual game loop consume key presses at a fixed 60 Hz. Keep
  // unrelated animation callbacks alive for the UI and screenshot capture.
  await page.evaluate(async () => {
    const frame = requestAnimationFrame
    const { stairways, along } = await import('/src/city/stairFloor.ts')
    const three = performance
      .getEntriesByType('resource')
      .find((e) => new URL(e.name).pathname.endsWith('/three.js'))
    const { Raycaster, Vector3 } = await import(
      three?.name || '/node_modules/three/build/three.module.js'
    )
    const routes = stairways(qa.net)
    const model = qa.city.town.children.find((o) => o.name === 'commuter' && o.getObjectByName('spine'))
    if (!model) throw Error('missing player')
    let now = 0,
      cb,
      held,
      stepSize = 1000 / 60
    await new Promise((done) => {
      window.requestAnimationFrame = (fn) => {
        if (fn.name !== 'loop') return frame(fn)
        cb = fn
        if (!held) {
          held = true
          frame((t) => {
            now = t
            done()
          })
        }
        return 0
      }
    })
    const tick = (n = 1) => {
      for (let j = 0; j < n; j++) cb((now += stepSize + 0.000001))
    }
    const p = qa.s.person
    let route,
      dir = 1
    window.stairCheck = {
      tick,
      setup(key, d, heading) {
        const f = (route = routes.find((r) => r.name === key))
        dir = heading
        if (!f) throw Error('missing flight ' + key)
        qa.drive.stop()
        qa.v.first = false
        Object.assign(p, {
          x: f.x + f.dx * d,
          z: f.z + f.dz * d,
          a: Math.atan2(-f.dx * dir, -f.dz * dir),
        })
        tick(3)
      },
      snapshot() {
        const distance = along(route, p.x, p.z)
        return {
          distance,
          mode: qa.s.mode,
          visible: model.visible,
          foot: model.getObjectByName('shoe1').position.y,
          y: model.position.y,
          head: model.getObjectByName('head').position.y,
        }
      },
      journey(key, heading) {
        const f = routes.find((r) => r.name === key)
        const from = heading > 0 ? -0.415 : f.length + 0.415
        const end = heading > 0 ? f.length + 0.415 : -0.415
        this.setup(key, from, heading)
        let frames = 0,
          peak = 0,
          idle = 0
        while (heading * (end - along(route, p.x, p.z)) > 0.001 && frames < 1380 && idle < 15) {
          const prev = along(route, p.x, p.z)
          qa.step()
          const d = along(route, p.x, p.z)
          idle = Math.abs(d - prev) < 0.0001 ? idle + 1 : 0
          if (d > 0.1 && d < f.length - 0.1) peak = Math.max(peak, (60 * Math.abs(d - prev)) / f.tread)
          frames++
        }
        return { key, heading, frames, peak, error: Math.abs(end - along(route, p.x, p.z)) }
      },
      strafe() {
        const { x, z } = p
        for (let i = 0; i < 6; i++) qa.step()
        return Math.hypot(p.x - x, p.z - z)
      },
      // Cross-check against the real rendered steps rather than the ramp
      // or the tread sampler used to drive the skeleton.
      contacts() {
        const surfaces = []
        qa.city.town.traverseVisible((o) => {
          if (
            o.isMesh &&
            !o.isSkinnedMesh &&
            o.parent !== model &&
            !o.material?.transparent &&
            o.geometry?.attributes.position
          )
            surfaces.push(o)
        })
        const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.158)
        return [-1, 1].map((side) => {
          model.getObjectByName('shoe' + side).localToWorld(ray.ray.origin.set(0, -0.0795, -0.043))
          ray.ray.origin.y += 0.08
          const hit = ray.intersectObjects(surfaces, false)[0]
          return hit ? 1000 * (hit.distance - 0.08) : null
        })
      },
      advance(target) {
        let n = 0
        while (dir * (target - along(route, p.x, p.z)) > 0.001 && n < 240) {
          // The simulation always runs at 60 Hz. Retain the final rendered
          // poses and subsample long straight stretches.
          const count = Math.abs(target - along(route, p.x, p.z)) > 0.23 ? 4 : 1
          stepSize = (count * 1000) / 60
          tick()
          n += count
        }
        stepSize = 1000 / 60
        return { ...this.snapshot(), n, target }
      },
      camera(side, low) {
        const f = route
        const y = qa.net.y(p.x, p.z)
        const eye = low ? 0.47 : 1.035,
          h = low ? 0.314 : 0.889
        const behind = f.half > 1.4 ? 0.54 : 1.26
        const point = (r, b, v) => [p.x - f.dz * r - f.dx * b, y + v, p.z + f.dx * r - f.dz * b]
        const dist = side === 0 ? 1.64 : dir < 0 ? (low ? 0.7 : 1.33) : behind
        qa.cam(
          point(Math.min(1.54, f.half - 0.18) * side, dist, eye),
          point(0, 0, h),
          low ? (dir < 0 ? 43 : 39) : 71,
        )
        cb(now)
      },
    }
  })
  const reports = [],
    contacts = []
  for (const [key, start, heading, positions] of [
    ['mall', -0.47, 1, [1.06, 1.53, 2.07, 2.63]],
    ['dining', 3.52, -1, [2.77, 2.28, 1.57]],
    ['library', 0.114, 1, [1.27, 1.78]],
    ['eastStay', 3.18, -1, [2.67, 1.96]],
    ['aifei', -0.26, 1, [1.17, 1.74, 2.38]],
    ['department', 3.153, -1, [2.73, 2.19]],
  ]) {
    await page.evaluate((args) => stairCheck.setup(...args), [key, start, heading])
    await page.keyboard.down('w')
    for (const [id, target] of positions.entries()) {
      const state = await page.evaluate((t) => stairCheck.advance(t), target)
      reports.push({ key, ...state })
      console.log(key, state.distance, state.n, state.y)
      assert.ok(state.visible && state.mode === 'walk' && Math.abs(state.distance - target) < 0.05)
      await page.evaluate(
        ({ key, id }) =>
          stairCheck.camera(
            (key === 'dining' || key === 'aifei') && id === 0 ? 0 : key === 'dining' ? -1 : 1,
            id % 2 === 1,
          ),
        { key, id },
      )
      await page.screenshot({ path: dir + key + '-' + id + '.jpg', quality: 94, timeout: 20000 })
    }
    await page.keyboard.up('w')
    await page.evaluate(() => stairCheck.tick(16))
    const gaps = await page.evaluate(() => stairCheck.contacts())
    contacts.push({ key, gaps })
    console.log('mesh contact', key, gaps)
    await page.screenshot({ path: dir + key + '-stop.jpg', quality: 94 })
  }
  fs.writeFileSync(dir + 'traces.json', JSON.stringify(reports, null, 2))
  const checks = []
  for (const key of ['mall', 'dining', 'library', 'eastStay', 'aifei', 'department']) {
    for (const sign of [1, -1]) {
      if (sign < 0) await page.keyboard.down('Shift')
      await page.keyboard.down('w')
      const result = await page.evaluate(
        ([key, heading]) => stairCheck.journey(key, heading),
        [key, sign],
      )
      await page.keyboard.up('w')
      if (sign < 0) await page.keyboard.up('Shift')
      checks.push(result)
      console.log(key, sign, result.frames, result.peak, result.error)
    }
  }
  await page.evaluate(() => stairCheck.setup('mall', 2.49, 1))
  await page.keyboard.down('d')
  const strafe = await page.evaluate(() => stairCheck.strafe())
  await page.keyboard.up('d')
  fs.writeFileSync(dir + 'travel.json', JSON.stringify({ checks, strafe, contacts }, null, 2))
  assert.equal(contacts.length, 6)
  assert.ok(contacts.every((c) => c.gaps.every((gap) => gap !== null && gap >= -0.5 && gap < 4)))
  assert.ok(Math.abs(strafe - 1.58 * 0.1) < 0.001)
  assert.ok(
    checks.every((e) => e.error < 0.05 && Math.abs(e.peak - (e.heading > 0 ? 2.45 : 3.55)) < 0.01),
  )
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
