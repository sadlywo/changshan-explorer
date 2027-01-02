import { checkPortraits } from './portrait-fixture.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'output/playwright/' + (process.env.RUN || 'portrait-clothes') + '/'
fs.mkdirSync(dir, { recursive: true })
await checkPortraits(async (page) => {
  const { shots, reports, contacts } = await page.evaluate(() => {
    const { T, makePerson, makeBike } = cast
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1040, 832)
    const scene = new T.Scene()
    scene.background = new T.Color(0xc4cec9)
    const cam = new T.PerspectiveCamera(25, 1.25, 0.004, 8)
    const key = new T.DirectionalLight(0xffefd9, 2.46)
    key.position.set(-2, 3, -2)
    const rim = new T.DirectionalLight(0xfff7ec, 1.92)
    rim.position.set(2, 3, 3)
    scene.add(key, rim, new T.HemisphereLight(0xf1f7ff, 0xe5c7b5, 1.71))
    const shots = [],
      reports = []
    function shoot(name, x, y, z, yaw, distance, lift = 0.052) {
      cam.position.set(x + distance * Math.sin(yaw), y + lift, z - distance * Math.cos(yaw))
      cam.lookAt(x, y, z)
      renderer.render(scene, cam)
      renderer.render(scene, cam)
      shots.push({ name, data: renderer.domElement.toDataURL('image/jpeg', 0.964) })
    }
    let material
    for (const [id, role] of [
      [94, 'commuter'],
      [21, 'elder'],
      [39, 'resident'],
      [19, 'customer'],
      [27, 'cleaner'],
      [22, 'clerk'],
      [32, 'courier'],
      [20, 'driver'],
    ]) {
      const { root, update } = makePerson(id, role)
      scene.add(root)
      update(0.41, 0)
      const mesh = root.getObjectByProperty('isSkinnedMesh', true)
      material ??= mesh.material
      const { geometry: g, skeleton } = mesh
      const { skinIndex, position, normal, uv } = g.attributes
      const byBone = Object.fromEntries(skeleton.bones.map((b) => [b.name, 0]))
      for (let i = 0; i < g.index.count; i += 3)
        byBone[skeleton.bones[skinIndex.getX(g.index.getX(i))].name]++
      const bytes =
        g.index.array.byteLength +
        Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, 0)
      for (const o of root.children) if (o !== mesh) o.visible = false
      const s = root.scale.x
      shoot('body-' + role, 0, 1.117 * s, -0.02, -0.16, 1.82 * s)
      const calls = renderer.info.render.calls
      const finite = [position, normal, uv].every((a) => a.array.every(Number.isFinite))
      const vertices = position.count
      const triangles = g.index.count / 3
      const feet = []
      for (const side of [-1, 1]) {
        const bone = skeleton.bones.findIndex((b) => b.name === 'shoe' + side)
        const p = new T.Vector3()
        let min = 1,
          max = -1
        for (let i = 0; i < position.count; i++)
          if (skinIndex.getX(i) === bone) {
            p.fromBufferAttribute(position, i).applyMatrix4(skeleton.bones[bone].matrixWorld)
            min = Math.min(min, p.y)
            max = Math.max(max, p.y)
          }
        feet.push([min, max])
      }
      reports.push({
        role,
        id,
        vertices,
        triangles,
        calls,
        bytes,
        finite,
        feet,
        shared: mesh.material === material,
        byBone,
      })
      if (role === 'commuter') {
        shoot('sleeve', -0.2, 1.04 * s, 0, -1.08, 1.48 * s)
        shoot('wrist', -0.215, 0.84 * s, -0.086, -0.92, 0.609)
        shoot('waist', 0, 1.13 * s, -0.096, -0.24, 0.998)
        shoot('shoes', 0, 0.12 * s, -0.023, -0.67, 0.868, 0.15)
        shoot('rucksack', 0, 1.18 * s, 0.21, -2.62, 1.52)
        update(0.8, 1.4)
        shoot('step', 0, 0.45 * s, -0.014, -1.06, 2.2)
      }
      scene.remove(root)
      g.dispose()
    }
    const bike = makeBike()
    scene.add(bike.root)
    bike.update(1, 1, 0, false, true, false, false)
    shoot('handle', -0.256, 1.056, -0.342, -0.56, 0.44, 0.082)
    shoot('armbend', -0.199, 1.171, -0.201, -1.41, 1.16)
    // Measure the actual finger surfaces relative to the two grip axes,
    // after applying both the rider's IK and the handlebar's steering.
    const contacts = []
    const rider = bike.root.getObjectByProperty('isSkinnedMesh', true)
    const { position, skinIndex } = rider.geometry.attributes
    const p = new T.Vector3()
    for (const turn of [-0.32, 0, 0.32]) {
      bike.update(2, 1, turn, false, true, false, false)
      bike.root.updateMatrixWorld(true)
      for (const side of [-1, 1]) {
        const grip = bike.root.getObjectByName(side === -1 ? 'leftGrip' : 'rightGrip')
        const index = rider.skeleton.bones.findIndex((b) => b.name === 'hand' + side)
        const matrix = grip.matrixWorld
          .clone()
          .invert()
          .multiply(rider.skeleton.bones[index].matrixWorld)
        const gaps = [Infinity, Infinity, Infinity, Infinity]
        let penetration = 0
        for (let i = 0; i < position.count; i++)
          if (skinIndex.getX(i) === index) {
            p.fromBufferAttribute(position, i).applyMatrix4(matrix)
            const delta = Math.hypot(p.y, p.z) * 1000 - 21
            penetration = Math.max(penetration, -delta)
            if (p.z > -0.012) continue
            // Four patches centred along the grip axis from index to pinkie.
            for (let k = 0; k < 4; k++)
              if (Math.abs(side * p.x * 1000 - (k - 1.46) * 18.1) < 6)
                gaps[k] = Math.min(gaps[k], delta)
          }
        contacts.push({ side, turn, gaps, penetration })
      }
    }
    renderer.dispose()
    return { shots, reports, contacts }
  })
  for (const { name, data } of shots)
    fs.writeFileSync(dir + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  fs.writeFileSync(dir + 'body.json', JSON.stringify(reports, null, 2))
  console.table(
    reports.map(({ role, vertices, triangles, calls, bytes }) => ({
      role,
      vertices,
      triangles,
      calls,
      bytes,
    })),
  )
  console.log({
    grips: contacts.length,
    maxPenetration: Math.max(...contacts.map((c) => c.penetration)),
    maxGap: Math.max(...contacts.flatMap((c) => c.gaps.map(Math.abs))),
  })
  fs.writeFileSync(dir + 'grip.json', JSON.stringify(contacts, null, 2))
  assert.ok(contacts.every((c) => c.penetration < 1 && c.gaps.every((g) => Math.abs(g) < 0.5)))
  for (const r of reports) {
    assert.ok(r.shared && r.calls === 1 && r.finite)
    assert.ok(r.feet.every(([low, high]) => Math.abs(low) < 0.002 && high > 0.083 && high < 0.16))
    assert.ok(r.triangles < 32000 && r.bytes < 1600000)
  }
})
