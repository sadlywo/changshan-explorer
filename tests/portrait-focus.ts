import * as T from 'three'
import { rig } from '../src/vehicles/person'
import { pupilScale } from '../src/vehicles/fabric'
import { lookAround } from '../src/vehicles/expression'

export function renderPortraits() {
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.setSize(1184, 740)
  const cam = new T.PerspectiveCamera(26, 1.6, 0.01, 8)
  const scene = new T.Scene()
  scene.background = new T.Color(0xb8c2bd)
  const key = new T.DirectionalLight(0xffefd9, 2.32)
  key.position.set(-2, 3, -2)
  const rim = new T.DirectionalLight(0xffecd6, 2.28)
  rim.position.set(2, 3, 3)
  scene.add(key, rim, new T.HemisphereLight(0xf2f7ff, 0xeaccb1, 1.54))
  const shots: [string, number, string, number, number?][] = [
    ['player', 94, 'commuter', -0.34],
    ['worker', 39, 'resident', 0.32],
    ['elderFace', 21, 'elder', -0.49],
    ['profile', 39, 'resident', 1.21],
    ['customer', 19, 'customer', -0.02],
    ['side', 94, 'commuter', 0.78],
    ['blink', 94, 'commuter', -0.32, Math.ceil((94 * 0.67) / 4.66) * 4.66 + 0.114 - 94 * 0.67],
    ['coat', 94, 'commuter', -0.43],
  ]
  let shared: T.Material | undefined
  const reports = shots.map(([name, id, role, yaw, clock = 0.42]) => {
    const { mesh, root, pose } = rig(id, role)
    if (
      !(mesh.material instanceof T.MeshStandardMaterial) ||
      !mesh.material.map ||
      !mesh.material.roughnessMap ||
      !mesh.geometry.hasAttribute('uv')
    )
      throw Error('人物纹理不完整 ' + name)
    if (shared && mesh.material !== shared) throw Error('重复创建人物材质 ' + name)
    shared = mesh.material
    scene.add(root)
    pose([0, 0.878, 0], 0.015, yaw, (i) => [[i * 0.09, 0.08, 0], [i * 0.239, 0.77, -0.094], 0], clock)
    const coat = name === 'coat'
    cam.position.set(0, 1.607, coat ? -1.84 : -0.75)
    cam.lookAt(0, coat ? 1.31 : 1.594, 0)
    renderer.render(scene, cam)
    const frame = renderer.domElement.toDataURL('image/jpeg', 0.972)
    const { calls, triangles } = renderer.info.render
    const finite = Object.values(mesh.geometry.attributes).every((a) => a.array.every(Number.isFinite))
    root.removeFromParent()
    mesh.geometry.dispose()
    return { name, frame, draws: calls, triangles, finite }
  })
  // Freeze the skull at the same yaw for all four frames. Pupil movement
  // cannot be faked by rotating the head, and the mouth and brow remain in view.
  const { mesh, root, pose } = rig(94, 'commuter')
  scene.add(root)
  const { position, skinIndex, uv } = mesh.geometry.attributes
  const base = position.array.slice(),
    atlas = uv.array.slice()
  const frames = [
    ['rest', 0.16],
    ['saccade', 0.55],
    ['smile', 1.35],
    ['other', 4.39],
  ] as const
  const samples = []
  cam.position.set(0, 1.607, -0.622)
  cam.lookAt(0, 1.594, 0)
  function setTime(t: number) {
    pose([0, 0.878, 0], 0.015, 0, (i) => [[i * 0.09, 0.08, 0], [i * 0.239, 0.77, -0.094], 0], t)
    renderer.render(scene, cam)
    renderer.render(scene, cam)
  }
  for (const [name, time] of frames) {
    setTime(time)
    const gaze = [0, 0]
    let lip = 0,
      brow = 0,
      fixed = 0
    for (let i = 0; i < position.count; i++) {
      const bone = skinIndex.getX(i)
      const dy = 1000 * (position.getY(i) - base[3 * i + 1])
      const y = base[3 * i + 1]
      const delta = (uv.getX(i) - atlas[2 * i]) / pupilScale[0]
      if (bone === 2 && Math.abs(delta) > 0.001) gaze[base[3 * i] > 0 ? 1 : 0] = delta
      if (bone === 1) {
        if (y > 0.005 && y < 0.018) lip = Math.max(lip, dy)
        if (y > 0.081 && y < 0.099) brow = Math.max(brow, dy)
      } else fixed = Math.max(fixed, Math.abs(dy))
    }
    samples.push({ name, gaze, lip, brow, fixed, turn: lookAround(time, 94) })
    reports.push({
      name,
      frame: renderer.domElement.toDataURL('image/jpeg', 0.972),
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      finite: position.array.every(Number.isFinite) && uv.array.every(Number.isFinite),
    })
  }
  // After leaving the 7 m range the original UV and position buffers must
  // stay untouched even when the same actor returns to a different pose.
  const before = [position.array.slice(), uv.array.slice()]
  cam.position.set(0, 1.607, -12)
  cam.far = 30
  cam.updateProjectionMatrix()
  setTime(1.35)
  const distantStable = [position, uv].every((attribute, j) =>
    attribute.array.every((n, i) => n === before[j][i]),
  )
  root.removeFromParent()
  mesh.geometry.dispose()
  renderer.dispose()
  return { reports, samples, distantStable }
}
