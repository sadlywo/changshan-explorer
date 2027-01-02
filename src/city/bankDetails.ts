import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng } from '../world/materials'
import { rail, type P } from './landmarkShapes'

function masonry(vertical: boolean) {
  const r = rng(vertical ? 18 : 90)
  const map = canvas(512, 512, (g) => {
    g.fillStyle = vertical ? '#5b5448' : '#8d8173'
    g.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 12; j++) {
      const y = (j * 512) / 12
      for (let i = -1; i <= 5; i++) {
        const x = (i * 512) / 6 + ((j % 2) * 512) / 12
        const v = (vertical ? 134 : 179) + Math.ceil(31 * r())
        g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 13) + ')'
        g.fillRect(x + 0.8, y + 0.8, 83.6, 41.1)
        g.fillStyle = '#fdf9e732'
        g.fillRect(x + 1, y + 1, 81, 1.9)
        g.fillRect(x + 1, y + 1, 1.5, 39)
        g.fillStyle = '#4c3d293b'
        g.fillRect(x + 1, y + 40, 82, 1.6)
      }
    }
    for (let i = 0; i < 17500; i++) {
      g.fillStyle = i % 2 ? '#4639201b' : '#fff7ed33'
      g.fillRect(512 * r(), 512 * r(), 3 * r(), (vertical ? 14 : 4) * r())
    }
    if (vertical) {
      const stain = g.createLinearGradient(0, 250, 0, 501)
      stain.addColorStop(0, '#36352600')
      stain.addColorStop(0.88, '#554f2e9c')
      stain.addColorStop(1, '#283528cd')
      g.fillStyle = stain
      g.fillRect(0, 252, 512, 260)
      for (let i = 0; i < 500; i++) {
        g.fillStyle = '#29372a23'
        g.fillRect(r() * 512, 412 + r() * 72, 2 + r() * 6, 98)
      }
    } else {
      for (const y of [0, 476]) {
        g.fillStyle = '#877765'
        g.fillRect(0, y, 512, 36)
        g.fillStyle = '#ceb995'
        g.fillRect(0, y + 6, 512, 4)
        g.fillRect(0, y + 26, 512, 4)
      }
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.022, roughness: 0.94 })
}
export const quay = masonry(false),
  wall = masonry(true)
const cord = new T.TorusGeometry(0.202, 0.014, 4, 25)
const warm = '#bb9460'
export function wharf(b: Batch, y: number) {
  // Two short mooring lines lead from the deck directly to the horns.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      b.add(cord, s * 3.866, y + 0.207 + i * 0.033, 5.582, 0.919, 0.919, 1, warm, Math.PI / 2)
    const start: P = [s * 3.826, y + 0.258, 5.606],
      mid: P = [s * 3.297, y + 0.083, 6.29],
      end: P = [s * 2.994, y + 0.163, 6.959]
    rail(b, start, mid, 0.026, warm)
    rail(b, mid, end, 0.026, warm)
    b.box(s * 2.994, y + 0.126, 6.959, 0.219, 0.052, 0.054, '#c8c6b6')
    for (let j = -5; j <= 5; j++)
      b.box(0.174 + s * 5.847, y + 0.065, 4.41 + j * 0.209, 0.031, 0.017, 0.031, '#463b30')
    for (let j = -5; j <= 5; j++) {
      b.box(0.164 + j * 0.421, y + 1.463, 7.347 + s * 0.566, 0.032, 0.013, 1.173, '#617973', s * 0.23)
    }
  }
  // Stowed rope, deck cleaning supplies, and a low work box.
  for (let j = 0; j < 8; j++)
    b.add(cord, -2.931, y + 0.081 + 0.028 * j, 4.842, 1.13, 0.96, 1, warm, Math.PI / 2, j * 0.039)
  b.box(-4.436, y + 0.281, 4.278, 0.93, 0.451, 0.667, '#364e4f')
  b.box(-4.436, y + 0.522, 4.278, 0.976, 0.105, 0.701, '#708783')
  for (const s of [-1, 1]) b.box(-4.436 + s * 0.264, y + 0.429, 4.624, 0.067, 0.166, 0.024, '#bdc2b0')
  b.pole(3.217, y + 0.278, 4.121, 0.367, 0.413, '#38668a')
  b.pole(3.217, y + 0.482, 4.121, 0.395, 0.032, '#7e9daa')
  b.pole(3.217, y + 0.501, 4.121, 0.353, 0.012, '#253e50')
  b.add(cord, 3.217, y + 0.492, 4.121, 0.945, 1, 1, '#595e59')
  b.ao(3.217, 4.121, 0.934, 0.84, y + 0.07)
  b.ao(-4.436, 4.278, 1.5, 1.4, y + 0.069)
  for (let i = 0; i < 16; i++) {
    const x = 1.25 + Math.cos(i * 2.391) * 0.28
    b.ground(
      x,
      y + 0.07,
      3.998 + Math.sin(i * 0.768) * 0.4,
      0.094,
      0.041,
      i % 2 ? '#af823e' : '#807739',
      0,
      0.472 * i,
    )
  }
  // Weatherproof maintenance ladder and stainless-steel rungs.
  for (const s of [-1, 1]) {
    b.pole(4.45 + s * 0.302, -1.46, 0.367, 0.067, 3.264, '#737e7b')
    for (const height of [-0.31, -2.66])
      b.box(4.45 + s * 0.302, height, 0.184, 0.068, 0.054, 0.378, '#747e7c')
  }
  for (let i = 0; i < 11; i++) b.box(4.45, -0.158 - 0.274 * i, 0.375, 0.602, 0.053, 0.065, '#a6afab')
}
