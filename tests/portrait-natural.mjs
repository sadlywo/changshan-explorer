import { build } from 'vite'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const dir = 'output/playwright/' + (process.env.RUN || 'portrait-natural') + '/'
fs.mkdirSync(dir, { recursive: true })
// Bundle the actual game and exporter imports in memory. No dependencies on
// a running city instance, previously exported models or its Vite cache.
const result = await build({
  configFile: false,
  logLevel: 'error',
  plugins: [
    {
      name: 'portrait-test',
      resolveId(id) {
        if (id.endsWith('portrait-test')) return '\0portrait-test'
      },
      load(id) {
        if (id === '\0portrait-test')
          return `
        export * as T from 'three'
        export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
        export { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
        export { rig, makePerson } from '/src/vehicles/person.ts'
        export { standingPerson } from '/tools/person-export.ts'
      `
      },
    },
  ],
  build: { write: false, lib: { entry: 'portrait-test', name: 'cast', formats: ['iife'] } },
})
const code = [result].flat()[0].output.find((o) => o.type === 'chunk').code
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent('<body></body>')
  await page.addScriptTag({ content: code })
  const { frames, material, motion } = await page.evaluate(async () => {
    const { T, rig, makePerson, standingPerson, GLTFLoader, GLTFExporter } = cast
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1240, 540)
    const cam = new T.PerspectiveCamera(17, 1240 / 540, 0.001, 5)
    const scene = new T.Scene()
    scene.background = new T.Color(0xb8c2bd)
    const key = new T.DirectionalLight(0xffefd9, 2.7)
    key.position.set(-2, 3, -2)
    scene.add(key, new T.HemisphereLight(0xf2f7ff, 0xeaccb1, 1.86))
    const seed = 94
    const { root, mesh, pose } = rig(seed, 'commuter')
    scene.add(root)
    const { uv, skinIndex } = mesh.geometry.attributes
    const { normalMap, normalScale } = mesh.material
    const lids = mesh.skeleton.bones.find((b) => b.name === 'eyelids')
    // Follow the identical set of iris vertices during the whole blink.
    const pupil = []
    for (let i = 0; i < uv.count; i++) if (skinIndex.getX(i) === 2 && uv.getX(i) > 0.6) pupil.push(i)
    const span = (axis) => {
      const values = pupil.map((i) => uv.getComponent(i, axis))
      return Math.max(...values) - Math.min(...values)
    }
    const width = span(0),
      height = span(1)
    const start = Math.ceil((seed * 0.67) / 4.66) * 4.66 - seed * 0.67
    cam.position.set(0, 1.594, -0.36)
    cam.lookAt(0, 1.594, 0)
    const frames = []
    for (const [name, phase] of [
      ['open', 0.005],
      ['closing', 0.058],
      ['shut', 0.114],
      ['opening', 0.184],
      ['reopen', 0.255],
    ]) {
      pose(
        [0, 0.878, 0],
        0,
        0,
        (i) => [[i * 0.09, 0.08, 0], [i * 0.239, 0.77, -0.094], 0],
        start + phase,
      )
      renderer.render(scene, cam)
      renderer.render(scene, cam)
      frames.push({
        name,
        phase,
        opening: lids.scale.y,
        uvHeight: span(1) / height,
        uvWidth: span(0) / width,
        calls: renderer.info.render.calls,
        image: renderer.domElement.toDataURL('image/jpeg', 0.97),
      })
    }
    root.removeFromParent()
    mesh.geometry.dispose()
    // Exercise the live idle animation independently of the fixed pose.
    const actor = makePerson(seed, 'commuter')
    const head = actor.root.getObjectByName('head')
    const motion = []
    for (let i = 0; i <= 360; i++) {
      actor.update(i / 60, 0)
      const { x, y, z } = head.rotation
      motion.push([x, y, z])
    }
    renderer.dispose()
    // Check the encoded texture, including orientation, through the same
    // serialization and loading path used for downloadable characters.
    const avatar = standingPerson('walker')
    const binary = await new GLTFExporter().parseAsync(avatar, { binary: true })
    const loaded = await new GLTFLoader().parseAsync(binary, '')
    const skin = loaded.scene.getObjectByProperty('isSkinnedMesh', true)
    const normal = skin.material.normalMap
    const material = {
      shared: avatar.getObjectByProperty('isSkinnedMesh', true).material.normalMap === normalMap,
      width: normal.image.width,
      height: normal.image.height,
      scale: normalScale.toArray(),
      loadedScale: skin.material.normalScale.toArray(),
    }
    return { frames, material, motion }
  })
  const info = []
  for (const { image, ...frame } of frames) {
    assert.ok(
      Math.abs(frame.uvHeight - frame.opening) < 1e-5 &&
        Math.abs(frame.uvWidth - 1) < 1e-5 &&
        frame.calls === 1,
    )
    fs.writeFileSync(dir + 'eyes-' + frame.name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
    info.push(frame)
  }
  assert.ok(info[0].opening > 0.82 && info[2].opening < 0.08 && info[4].opening > 0.82)
  for (const i of [1, 3]) assert.ok(info[i].opening > 0.32 && info[i].opening < 0.72)
  assert.ok(material.shared && material.width === 512 && material.height === 256)
  assert.deepEqual(material.loadedScale, material.scale)
  const ranges = motion[0].map((_, axis) => {
    const values = motion.map((p) => p[axis])
    const min = Math.min(...values),
      max = Math.max(...values)
    const step = Math.max(...values.slice(1).map((v, i) => Math.abs(v - values[i])))
    return { min, max, step }
  })
  assert.ok(ranges.every((r) => r.step < 0.019 && r.max - r.min > 0.034))
  assert.ok([ranges[0], ranges[2]].every((r) => r.max < 0.076 && r.min > -0.076))
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + 'eyes.json', JSON.stringify({ info, material, ranges }, null, 2))
  console.table(info)
  console.log(material, ranges)
} finally {
  await browser.close()
}
