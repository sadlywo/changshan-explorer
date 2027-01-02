import * as T from 'three'
import { makePerson } from '../vehicles/person'
import type { Lot } from './types'
import { rng } from '../world/materials'

export const visitorSeed = 94
export const cameraX = -1.28,
  cameraZ = 0.14
const aperture = 0.44
export function studioAngle(depth: number) {
  return Math.PI - Math.atan2(-cameraX, cameraZ + depth / 2 - 1.98)
}

// A separately posed copy keeps the walker's position, umbrella, gait phase
// and first-person visibility untouched. It is only in the scene for this shot.
let sitter: ReturnType<typeof makePerson> | undefined
const key = new T.PointLight('#fff2d6', 7.8, 4.1)
const fill = new T.PointLight('#deedfc', 2.06, 4.7)
export function expose(
  lot: Lot,
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  avatar: T.Group,
  pose: number,
) {
  const [x, z, a, , depth] = lot,
    c = Math.cos(a),
    s = Math.sin(a)
  const turn = studioAngle(depth)
  const point = (u: number, y: number, v: number) =>
    new T.Vector3(x + u * c + v * s, y, z - u * s + v * c)
  const model = (sitter ??= makePerson(visitorSeed, 'commuter'))
  const { root } = model
  const plane = 1.98 - depth / 2
  root.position.copy(point(0, 0.142, plane))
  root.rotation.y = a + turn + (pose === 1 ? -0.62 : pose === 2 ? 0.492 : 0)
  model.update([0.4, 1.313, 3.514][pose], 0)
  const glass = point(cameraX + Math.sin(turn) * aperture, 1.617, cameraZ + Math.cos(turn) * aperture)
  const axis = point(0, 1.614, plane)
  const fov = (2 * Math.atan(0.365 / glass.distanceTo(axis)) * 180) / Math.PI
  const lens = new T.PerspectiveCamera(fov, 0.8, 0.044, 20)
  lens.position.copy(glass)
  lens.lookAt(axis)
  key.position.copy(point(-1.821, 2.385, plane + 1.214))
  fill.position.copy(point(1.148, 1.964, plane + 1.061))
  const size = renderer.getSize(new T.Vector2()),
    scale = renderer.getPixelRatio()
  const visible = avatar.visible
  const capture = document.createElement('canvas')
  capture.width = 960
  capture.height = 1200
  try {
    avatar.visible = false
    scene.add(root, key, fill)
    renderer.setDrawingBufferSize(960, 1200, 1)
    // Character expressions prepare GPU attribute updates on the previous frame.
    renderer.render(scene, lens)
    renderer.render(scene, lens)
    capture.getContext('2d')!.drawImage(renderer.domElement, 0, 0)
  } finally {
    renderer.setDrawingBufferSize(size.x, size.y, scale)
    scene.remove(root, key, fill)
    avatar.visible = visible
  }
  return capture
}

export function develop(
  paper: HTMLCanvasElement,
  frame: HTMLCanvasElement,
  mono: boolean,
  time: string,
) {
  paper.width = 1056
  paper.height = 1400
  const g = paper.getContext('2d', { willReadFrequently: true })!
  g.fillStyle = mono ? '#f4eedc' : '#fffaf0'
  g.fillRect(0, 0, paper.width, paper.height)
  g.save()
  g.translate(48, 48)
  g.filter = mono ? 'grayscale(1) contrast(1.1) brightness(1.03)' : 'saturate(1.07)'
  g.drawImage(frame, 0, 0)
  g.filter = 'none'
  const shade = g.createRadialGradient(480, 528, 268, 480, 558, 808)
  shade.addColorStop(0, '#14100800')
  shade.addColorStop(1, mono ? '#1e180dc0' : '#1b180d91')
  g.fillStyle = shade
  g.fillRect(0, 0, 960, 1200)
  if (mono) {
    const grain = g.getImageData(48, 48, 960, 1200),
      pixels = grain.data,
      random = rng(3326)
    for (let i = 0; i < pixels.length; i += 4) {
      const intensity = pixels[i] + (random() + random() - 1) * 13
      pixels[i] = intensity + 3
      pixels[i + 1] = intensity + 1
      pixels[i + 2] = intensity - 3
    }
    g.putImageData(grain, 48, 48)
  }
  g.restore()
  g.strokeStyle = '#67553b'
  g.lineWidth = 2
  g.strokeRect(43, 43, 970, 1210)
  g.fillStyle = mono ? '#372f24' : '#18463e'
  g.font = 'bold 63px KaiTi,serif'
  g.fillText('常 山 留 影', 51, 1353)
  g.fillStyle = '#745c41'
  g.font = '31px KaiTi,serif'
  g.fillText('红旗街  ·  天马照相馆', 428, 1320)
  g.font = '23px Georgia,serif'
  g.fillText('C H A N G S H A N    /    ' + time, 431, 1361)
  g.translate(932, 1330)
  g.rotate(-0.081)
  g.lineWidth = 4
  g.strokeStyle = g.fillStyle = '#a23324'
  g.strokeRect(-48, -48, 96, 96)
  g.font = 'bold 38px KaiTi,serif'
  g.fillText('常山', -39, -5)
  g.fillText('漫游', -39, 35)
  paper.setAttribute('aria-label', mono ? '红旗街黑白纪念照' : '红旗街彩色纪念照')
}
