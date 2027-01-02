import { checkPortraits } from './portrait-fixture.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'output/playwright/' + (process.env.RUN || 'portrait-hair') + '/'
fs.mkdirSync(dir, { recursive: true })
await checkPortraits(async (page) => {
  const { shots, samples, stats, updates } = await page.evaluate(() => {
    const { T, rig } = cast
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1040, 832)
    const scene = new T.Scene()
    scene.background = new T.Color(0xc3cecb)
    const key = new T.DirectionalLight(0xffe5d3, 2.68)
    key.position.set(-3, 2, -2)
    const edge = new T.DirectionalLight(0xf5f5ff, 2.53)
    edge.position.set(2, 3, 1)
    scene.add(key, edge, new T.HemisphereLight(0xfbfbff, 0xdac4af, 1.44))
    const camera = new T.PerspectiveCamera(24, 1.25, 0.005, 9)
    const shots = [],
      samples = [],
      stats = [],
      updates = []
    for (const [id, role, poses] of [
      [
        94,
        'commuter',
        [
          ['front', 0],
          ['right', 0.79],
          ['nape', -2.48],
          ['forehead', -0.28, 1.665, 0.421],
        ],
      ],
      [
        39,
        'resident',
        [
          ['temple', 1.22],
          ['male', -0.34],
        ],
      ],
      [21, 'elder', [['grey', 0.46]]],
      [19, 'customer', [['bob', -0.39]]],
    ]) {
      const { mesh, root, pose } = rig(id, role)
      scene.add(root)
      const { position, skinIndex, uv } = mesh.geometry.attributes
      // The first row of the lip tile lies at its inner margin. Track
      // both vertices in head coordinates, before applying any joint pose.
      const seam = []
      let chin = -1
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) !== 1) continue
        if (
          Math.abs(position.getX(i)) < 0.0006 &&
          Math.abs(uv.getX(i) * 1024 - 949) < 0.05 &&
          Math.abs(uv.getY(i) * 512 - 116) < 0.05
        )
          seam.push(i)
        if (chin < 0 || position.getY(i) < position.getY(chin)) chin = i
      }
      function frame(name, yaw, y = 1.598, d = 0.808, t = 0.12) {
        pose([0, 0.878, 0], 0.015, yaw, (i) => [[i * 0.09, 0.08, 0], [i * 0.239, 0.77, -0.094], 0], t)
        camera.position.set(0, y, -d)
        camera.lookAt(0, y, 0)
        renderer.render(scene, camera)
        renderer.render(scene, camera)
        if (name) shots.push({ name, data: renderer.domElement.toDataURL('image/jpeg', 0.977) })
      }
      for (const shot of poses) frame(...shot)
      stats.push({
        id,
        role,
        triangles: renderer.info.render.triangles,
        calls: renderer.info.render.calls,
        seam: seam.length,
      })
      if (id === 94) {
        // Freeze the camera, head and torso through one full breathing cycle.
        const rest = position.getY(chin)
        const cycle = (2 * Math.PI) / 2.1
        for (let i = 0; i <= 48; i++) {
          const t = 0.12 + (i * cycle) / 48
          frame(i % 6 === 0 ? 'breath-' + i : null, 0, 1.537, 0.342, t)
          const edges = seam.map((n) => position.getY(n))
          samples.push({
            t,
            gap: 1000 * (Math.max(...edges) - Math.min(...edges)),
            chin: 1000 * (rest - position.getY(chin)),
          })
        }
        // Count actual edits to the GPU attributes at 60 Hz, including
        // a second render of each pose, then outside the 7 m near zone.
        for (const distance of [0.8, 7.5]) {
          const vertices = position.version,
            coords = uv.version
          for (let j = 0; j < 96; j++) frame(null, 0, 1.59, distance, 4 + j / 60)
          updates.push({
            distance,
            frames: 96,
            position: position.version - vertices,
            uv: uv.version - coords,
          })
        }
      }
      root.removeFromParent()
      mesh.geometry.dispose()
    }
    renderer.dispose()
    return { shots, samples, stats, updates }
  })
  for (const { name, data } of shots)
    fs.writeFileSync(dir + name + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  fs.writeFileSync(dir + 'breath.json', JSON.stringify({ samples, stats, updates }, null, 2))
  const range = (k) => {
    const v = samples.map((s) => s[k])
    return {
      min: Math.min(...v),
      max: Math.max(...v),
      step: Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]))),
    }
  }
  const gap = range('gap'),
    chin = range('chin')
  console.table(stats)
  console.log({ gap, chin, updates })
  assert.ok(
    updates[0].position > 8 && updates[0].position <= 48 && updates[0].uv > 8 && updates[0].uv <= 48,
  )
  assert.ok(updates[1].position === 0 && updates[1].uv === 0)
  assert.ok(stats.every((s) => s.triangles < 32000 && s.calls === 1 && s.seam === 2))
  assert.ok(gap.min > 0 && gap.min < 0.24 && gap.max > 2.1 && gap.max < 3.4 && gap.step < 0.55)
  assert.ok(Math.abs(chin.min) < 0.02 && chin.max > 1.24 && chin.max < 2.2 && chin.step < 0.4)
  assert.ok(Math.abs(samples[0].gap - samples.at(-1).gap) < 0.02)
  assert.ok(Math.abs(samples[0].chin - samples.at(-1).chin) < 0.02)
})
