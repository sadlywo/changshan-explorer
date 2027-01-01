import * as T from 'three'
import { canvas, night, rng } from '../world/materials'
import type { Batch } from '../world/batch'
import type { P } from './landmarkShapes'

// All five leaves share the same mesh buffers, including the two-sided soffits.
// Each cell supplies a full UV quadrilateral for glass and planting.
export class Sheets {
  private positions: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private color = new T.Color()
  quad(a: P, b: P, c: P, d: P, color: string, u = 0, v = 0, U = 1, V = 1) {
    const j = this.positions.length / 3
    this.positions.push(...a, ...b, ...c, ...d)
    this.indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    this.uv.push(u, v, U, v, U, V, u, V)
    const tint = this.color.set(color)
    for (let k = 0; k < 4; k++) this.colors.push(tint.r, tint.g, tint.b)
  }
  emit(b: Batch, material: T.Material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, material)
    mesh.name = '常山文博 · ' + material.name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.applyMatrix4(b.parent)
    b.group.add(mesh)
  }
}

// Reflected skyline and office blinds are illustrative. A separate map illuminates
// only the back-lit portions of the facade without hiding the window framing.
function windows(lit: boolean) {
  return canvas(1024, 512, (g) => {
    const r = rng(9271)
    const grad = g.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, '#8da8b0')
    grad.addColorStop(0.5, '#35515d')
    grad.addColorStop(1, '#14232b')
    g.fillStyle = lit ? '#050a11' : grad
    g.fillRect(0, 0, 1024, 512)
    for (let j = 0; j < 8; j++) {
      const x = 128 * j
      g.fillStyle = lit ? '#06121b' : j % 3 ? '#2d46591e' : '#c1efff15'
      g.fillRect(x, 0, 127, 512)
      if (!lit) {
        g.fillStyle = '#27394480'
        const h = 224 + r() * 125
        g.fillRect(x, h, 127, 512 - h)
        for (let i = 0; i < 5; i++) {
          g.fillStyle = '#b0d4ea12'
          g.fillRect(x + 8, h + i * 44 + 5, 93, 29)
        }
        g.fillStyle = '#def2ec30'
        g.fillRect(x, 0, 5, 512)
        g.fillStyle = '#12232e'
        g.fillRect(x + 123, 0, 5, 512)
      }
      for (let i = 0; i < 4; i++) {
        const y = i * 128
        const active = (j * 12 + i * 17 + Math.floor(j / 2) * i) % 7 < 3
        if (lit) {
          if (active) {
            const glow = g.createLinearGradient(x, y, x, y + 115)
            glow.addColorStop(0, '#281f14')
            glow.addColorStop(0.24, '#ba8a51')
            glow.addColorStop(1, '#372e25')
            g.fillStyle = glow
            g.fillRect(x + 4, y + 4, 117, 99)
            g.fillStyle = '#ffdc9c'
            g.fillRect(x + 12, y + 19, 89, 3)
            g.fillStyle = '#392c22'
            for (let k = 1; k < 6; k++) g.fillRect(x + 20 * k, y + 6, 1.8, 96)
          }
        } else {
          g.fillStyle = '#13202e80'
          g.fillRect(x, y + 102, 123, 26)
          g.fillStyle = '#b5d2c810'
          g.fillRect(x, y + 96, 123, 6)
          if (active) for (let k = 0; k < 7; k++) g.fillRect(x + 10 + 15 * k, y + 17, 7, 77)
        }
      }
    }
  })
}

export function materialSet() {
  const flat = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.71 })
  const panes = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    map: windows(false),
    emissiveMap: windows(true),
    emissive: '#ffdcaa',
    emissiveIntensity: 0.05,
    roughness: 0.22,
    metalness: 0.11,
  })
  panes.map!.wrapS = panes.emissiveMap!.wrapS = T.RepeatWrapping
  const backlight = new T.MeshStandardMaterial({
    color: '#fae6c7',
    side: T.DoubleSide,
    vertexColors: true,
    emissive: '#ffd795',
    emissiveIntensity: 0.05,
  })
  const sedum = canvas(512, 512, (g) => {
    const r = rng(8209)
    g.fillStyle = '#929d4c'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 13500; i++) {
      g.fillStyle = i % 2 ? '#27481420' : '#ead68328'
      g.fillRect(r() * 512, r() * 512, r() * 9, r() * 7)
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = '#5964332e'
      g.fillRect(0, i * 28.5, 512, 1)
    }
  })
  sedum.wrapS = sedum.wrapT = T.RepeatWrapping
  const garden = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    map: sedum,
    roughness: 1,
  })
  flat.name = '铝板与木饰线'
  panes.name = '幕墙'
  garden.name = '种植面'
  backlight.name = '檐下灯带'
  night.push(backlight, panes)
  return { flat, panes, garden, backlight }
}
