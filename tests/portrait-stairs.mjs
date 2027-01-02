import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const url = process.env.BASE_URL || 'http://127.0.0.1:5195/'
const dir = 'output/playwright/' + (process.env.RUN || 'portrait-stairs') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const p = await browser.newPage()
  await p.route(url + 'stairs', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await p.goto(url + 'stairs')
  const reports = await p.evaluate(async () => {
    const { stairways, along, stairAt, stairInput } = await import('/src/city/stairFloor.ts')
    const { makePerson } = await import('/src/vehicles/person.ts')
    const { mallHeight } = await import('/src/city/mallFloor.ts')
    const { eastAt } = await import('/src/city/eastFloor.ts')
    const { baimaAt } = await import('/src/city/baimaFloor.ts')
    const { libraryAt } = await import('/src/city/libraryFloor.ts')
    const { departmentAt } = await import('/src/city/departmentFloor.ts')
    const sites = {
      mall: { x: 113, z: -39, a: -0.471 },
      aifei: { x: -41, z: 0, a: 1.38 },
      eastStay: { x: 31, z: -17, a: 0.36 },
      library: { x: 276, z: 148, a: -2.25 },
    }
    const shop = [-78, 86, 0.713, 15.4, 12, 15]
    const net = { sites, shopRooms: new Map([[shop, 8]]) }
    const records = []
    const height = (name, x, z) => {
      if (name === 'library') return libraryAt(sites.library, x, z)?.y
      if (name === 'aifei') return baimaAt(sites.aifei, x, z)?.y
      if (name === 'eastStay') return eastAt(sites, x, z)?.y
      if (name === 'department') {
        const dx = x - shop[0],
          dz = z - shop[1],
          c = Math.cos(shop[2]),
          s = Math.sin(shop[2])
        return departmentAt(shop, dx * c - dz * s, dx * s + dz * c)?.y ?? 0.12
      }
      return mallHeight(sites.mall, x, z)
    }
    for (const f of stairways(net))
      for (const dir of [1, -1]) {
        const { root, update } = makePerson(94, 'commuter')
        const mesh = root.getObjectByProperty('isSkinnedMesh', true)
        const { position, skinIndex } = mesh.geometry.attributes
        const feet = [-1, 1].map((i) => {
          const bone = root.getObjectByName('shoe' + i)
          const shin = root.getObjectByName('shin' + i)
          const id = mesh.skeleton.bones.indexOf(bone)
          const points = []
          for (let n = 0; n < position.count; n++) {
            if (skinIndex.getX(n) !== id || position.getY(n) > -0.056) continue
            points.push(root.position.clone().fromBufferAttribute(position, n))
          }
          return {
            points,
            bone,
            shin,
            now: root.position.clone(),
            last: root.position.clone(),
            on: false,
          }
        })
        const head = root.getObjectByName('head')
        const world = root.position.clone()
        const report = {
          name: f.name,
          dir,
          landing: 0,
          split: 0,
          air: 0,
          stopped: 0,
          penetration: 0,
          skid: 0,
          stretch: 0,
          headStep: 0,
          frames: 0,
        }
        let d = dir === 1 ? -0.82 : f.length + 0.82
        let pause = 0,
          stopped = false,
          t = 1,
          lastHead = Infinity
        const yaw = (root.rotation.y = Math.atan2(-f.dx * dir, -f.dz * dir))
        const hz = dir === 1 ? 60 : 30
        for (let frame = 0; frame < 1600; frame++) {
          const x = f.x + f.dx * d,
            z = f.z + f.dz * d
          const y = height(f.name, x, z)
          if (!Number.isFinite(y)) throw Error(f.name + ' invalid surface ' + d)
          const s = stairAt(net, x, z)
          if (s !== f) throw Error(f.name + ' out of bounds ' + d)
          root.position.set(x, y, z)
          const pos = { x, z, a: yaw }
          const [forward, side] = stairInput(s, pos, 1, 0, false)
          const lateral = stairInput(s, pos, 0, 1, false)
          if (Math.abs(lateral[0]) + Math.abs(lateral[1] - 1) + Math.abs(side) > 1e-6)
            throw Error('lateral drift')
          if (!stopped && dir * (d - f.run * 0.48) > 0) {
            stopped = true
            pause = hz * 0.6
          }
          const speed = pause > 0 ? 0 : forward * 1.58
          update(t, speed, false, false, s)
          root.updateMatrixWorld(true)
          let support = 0
          for (const foot of feet) {
            const { bone, shin, points, now, last } = foot
            let minimum = Infinity
            for (const p of points) {
              world.copy(p).applyMatrix4(bone.matrixWorld)
              const sample = along(f, world.x, world.z) + f.lip
              const index = f.cells.findIndex((c) => sample < c.end)
              const floor = f.cells[index < 0 ? f.cells.length - 1 : index]
              minimum = Math.min(minimum, world.y - floor.height)
            }
            const contact = Math.abs(minimum) <= 0.008
            bone.getWorldPosition(now)
            if (d > 0.015 && d < f.length - 0.015) {
              if (foot.on && contact)
                report.skid = Math.max(report.skid, 1000 * Math.hypot(now.x - last.x, now.z - last.z))
              report.stretch = Math.max(report.stretch, shin.scale.y)
            }
            last.copy(now)
            foot.on = contact
            report.penetration = Math.max(report.penetration, -1000 * minimum)
            if (contact) support++
          }
          const h = head.getWorldPosition(world).y
          if (d > 0.015 && d < f.length - 0.015) {
            report.frames++
            if (!support) report.air++
            if (pause === 1) report.stopped = support
            if (support === 2 && Math.abs(feet[0].now.y - feet[1].now.y) > 0.115) report.split++
            if (d >= f.run && d <= f.run + f.landing && support) report.landing++
          }
          if (Number.isFinite(lastHead))
            report.headStep = Math.max(report.headStep, 1000 * Math.abs(h - lastHead))
          lastHead = h
          if (pause > 0) pause--
          d += (speed * dir) / hz
          t += 1 / hz
          if (d > f.length + 0.82 || d < -0.82) break
        }
        for (const key in report)
          if (typeof report[key] === 'number') report[key] = +report[key].toFixed(4)
        records.push(report)
        mesh.geometry.dispose()
      }
    return records
  })
  fs.writeFileSync(dir + 'stairs.json', JSON.stringify(reports, null, 2))
  console.table(reports)
  assert.equal(reports.length, 12)
  for (const row of reports) {
    const key = row.name + ' ' + row.dir
    assert.ok(
      row.frames > 270 && row.air === 0 && row.split > 12 && row.stopped === 2,
      key + ' contact',
    )
    assert.ok(row.penetration < 3 && row.skid < 2.1, key + ' penetration or slip')
    assert.ok(row.stretch <= 1.003 && row.headStep < (row.dir > 0 ? 23 : 43), key + ' stretch or jump')
    if (!['aifei', 'department'].includes(row.name)) assert.ok(row.landing > 25, key + ' landing')
  }
} finally {
  await browser.close()
}
