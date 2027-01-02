import * as T from 'three'
import { rig } from '../src/vehicles/person'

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
  renderer.dispose()
  return reports
}
