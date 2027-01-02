import { checkPortraits } from './portrait-fixture.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'output/playwright/' + (process.env.RUN || 'portrait-gait') + '/'
fs.mkdirSync(dir, { recursive: true })
await checkPortraits(async (page) => {
  const { shots, stats } = await page.evaluate(() => {
    const { T, makePerson } = cast
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(500, 720)
    const scene = new T.Scene()
    scene.background = new T.Color(0xd2d9d8)
    const key = new T.DirectionalLight(0xffefe1, 2.74)
    key.position.set(-3, 2, -3)
    const rim = new T.DirectionalLight(0xf4f7ff, 2.08)
    rim.position.set(2, 3, 2)
    scene.add(key, rim, new T.HemisphereLight(0xf6f7ff, 0xd9c6af, 1.43))
    const plane = new T.Mesh(
      new T.PlaneGeometry(100, 100),
      new T.MeshBasicMaterial({ color: 0xb4bcb9 }),
    )
    plane.position.y = -0.001
    plane.rotation.x = -Math.PI / 2
    scene.add(plane, new T.GridHelper(42, 84, 0x8c9494, 0x919993))
    const camera = new T.OrthographicCamera(-0.725, 0.725, 1.044, -1.044, 0.01, 30)
    const shots = [],
      stats = []
    for (const [name, speed, right, turn, id = 94, role = 'commuter', hz = 60] of [
      ['walk', 1.58, 0, 0],
      ['run', 3.85, 0, 0],
      ['slow', 0.82, 0, 0, 21, 'elder'],
      ['back', -1.58, 0, 0],
      ['side', 0, 1.58, 0],
      ['bend', 1.58, 0, 1.82],
      ['turn', 0, 0, 1.82],
      ['street', 1.16, 0, -0.96, 39, 'resident', 30],
    ]) {
      const { root, update } = makePerson(id, role)
      scene.add(root)
      const mesh = root.getObjectByProperty('isSkinnedMesh', true)
      const { position, skinIndex } = mesh.geometry.attributes
      const spine = root.getObjectByName('spine')
      const feet = [-1, 1].map((i) => {
        const bone = root.getObjectByName('shoe' + i)
        const hand = root.getObjectByName('hand' + i)
        const shin = root.getObjectByName('shin' + i)
        const points = []
        const index = mesh.skeleton.bones.indexOf(bone)
        for (let n = 0; n < position.count; n++) {
          if (skinIndex.getX(n) === index && position.getY(n) < -0.055) {
            const p = new T.Vector3().fromBufferAttribute(position, n)
            points.push({ p, last: new T.Vector3(0, 99, 0), now: new T.Vector3() })
          }
        }
        return {
          bone,
          hand,
          shin,
          points,
          prev: bone.position.clone(),
          palm: hand.position.clone(),
          min: 99,
        }
      })
      const report = {
        name,
        hz,
        contacts: 0,
        slip: 0,
        average: 0,
        flight: 0,
        min: 1,
        stance: 0,
        heel: 0,
        toe: 0,
        hipJump: 0,
        handJump: 0,
        footJump: 0,
        air: 0,
        plant: 0,
        peak: 0,
        rest: 0,
        knee: 0,
      }
      const events = []
      const hips = spine.position.clone()
      const sole = new T.Vector3()
      const total = (hz * 3.7) | 0
      // Exactly 2.25 seconds of travel, from rest to rest. Match the
      // game's positive speed even when its measured displacement is lateral.
      for (let n = 0; n <= total; n++) {
        const time = n / hz,
          t = time - 0.4
        const moving = t > 0 && t <= 2.25
        if (moving) {
          root.rotation.y += turn / hz
          const c = Math.cos(root.rotation.y),
            s = Math.sin(root.rotation.y)
          root.position.x += (right * c - speed * s) / hz
          root.position.z += (-right * s - speed * c) / hz
        }
        update(time, moving ? Math.hypot(speed, right) : 0)
        root.updateMatrixWorld(true)
        let contact = 0
        const atEdge = Math.abs(t) < 0.14 || Math.abs(t - 2.25) < 0.14
        if (atEdge) report.hipJump = Math.max(report.hipJump, hips.distanceTo(spine.position) * 1000)
        hips.copy(spine.position)
        for (const foot of feet) {
          const { bone, hand, points, shin } = foot
          let min = Infinity,
            closest
          for (const point of points) {
            point.now.copy(point.p).applyMatrix4(bone.matrixWorld)
            if (point.now.y < min) {
              min = point.now.y
              closest = point
            }
          }
          report.min = Math.min(min, report.min)
          if (min < 0.0015) {
            contact++
            if (t > 0.02 && t < 2.75 && closest.last.y < 0.0016) {
              // Compare the same vertex in consecutive world frames even
              // during the transfer between heel, midfoot and toe.
              sole.subVectors(closest.now, closest.last)
              const slip = 1000 * Math.hypot(sole.x, sole.z)
              if (slip > 1.2)
                events.push({
                  n,
                  slip,
                  angle: bone.rotation.x,
                  y: bone.position.y,
                  min,
                  z: bone.position.z,
                  last: closest.last.y,
                })
              report.slip = Math.max(report.slip, slip)
              report.average += slip
              report.contacts++
            }
            if (t > 0.48 && moving) {
              report.stance++
              report.heel = Math.max(report.heel, bone.rotation.x)
              report.toe = Math.max(report.toe, -bone.rotation.x)
            }
          }
          if (atEdge) {
            report.handJump = Math.max(report.handJump, hand.position.distanceTo(foot.palm) * 1000)
            report.footJump = Math.max(report.footJump, bone.position.distanceTo(foot.prev) * 1000)
          }
          if (t > 2.96) report.rest = Math.max(report.rest, min, bone.position.distanceTo(foot.prev))
          report.peak = Math.max(report.peak, min)
          if (shin.scale.y > 1.015)
            events.push({
              n,
              scale: shin.scale.y,
              a: bone.rotation.x,
              z: bone.position.z,
              x: bone.position.x,
              y: bone.position.y,
              hip: spine.position.y,
            })
          report.knee = Math.max(report.knee, shin.scale.y)
          for (const point of points) point.last.copy(point.now)
          foot.prev.copy(bone.position)
          foot.palm.copy(hand.position)
        }
        if (moving && t > 0.48 && contact === 0) report.flight++
        if (!moving && t > 2.25 && contact === 2 && !report.plant) report.plant = t - 2.25
        const phase = Math.round(t * 60)
        if (
          hz === 60 &&
          ['walk', 'run', 'slow', 'side', 'turn'].includes(name) &&
          [
            0, 5, 11, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 126, 132, 135, 139, 143,
            148, 153, 160, 168, 186,
          ].includes(phase)
        ) {
          const side = name === 'turn' || name === 'side'
          camera.position.set(side ? -0.5 : -4, 1.28, side ? -4 : -0.79).add(root.position)
          camera.lookAt(root.position.x, 0.89, root.position.z)
          renderer.render(scene, camera)
          renderer.render(scene, camera)
          shots.push({
            name: name + '-' + phase,
            data: renderer.domElement.toDataURL('image/jpeg', 0.96),
          })
        }
      }
      root.removeFromParent()
      mesh.geometry.dispose()
      report.average /= Math.max(1, report.contacts)
      for (const k in report) if (typeof report[k] === 'number') report[k] = +report[k].toFixed(5)
      stats.push({ ...report, events })
    }
    renderer.dispose()
    return { shots, stats }
  })
  for (const { name, data } of shots)
    fs.writeFileSync(dir + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  fs.writeFileSync(dir + 'gait.json', JSON.stringify(stats, null, 2))
  console.table(stats.map(({ events, ...data }) => data))
  for (const row of stats) {
    assert.ok(row.contacts > 60 && row.average < 0.05 && row.slip < 0.6, row.name + ' foot skid')
    assert.ok(row.min > -0.0001 && row.rest < 0.0011, row.name + ' sole contact')
    assert.ok(row.plant > 0.05 && row.plant < 0.5 && row.knee <= 1.004, row.name + ' braking')
    assert.ok(row.handJump < 83 && row.footJump < 125, row.name + ' transition')
  }
  const [walk, run, slow] = stats
  assert.ok(walk.flight === 0 && slow.flight === 0 && run.flight > 12)
  assert.ok(walk.heel > 0.12 && walk.toe > 0.31 && run.toe > walk.toe)
  assert.ok(run.peak > walk.peak && slow.peak < walk.peak)
})
