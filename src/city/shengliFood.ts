import * as T from 'three'
import { rng, canvas } from '../world/materials'
import type { Batch } from '../world/batch'
import { rail } from './landmarkShapes'
import { steel, ring, iron } from './westStreet'
const wedge = new T.CylinderGeometry(1, 0.97, 1, 16, 1, false, -Math.PI / 8, Math.PI / 4)
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 42)
const crumb = new T.IcosahedronGeometry(0.5, 1)
const strand = new T.TorusGeometry(0.5, 0.026, 5, 18, 4.4)
const broth = new T.MeshStandardMaterial({
  color: '#b95115',
  roughness: 0.28,
  map: canvas(256, 256, (g) => {
    const r = rng(540)
    g.fillStyle = '#ffc36f'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = i % 3 ? '#ffda7c8f' : '#ca491989'
      g.beginPath()
      g.arc(256 * r(), 256 * r(), r() ** 3 * 9 + 0.6, 0, Math.PI * 2)
      g.fill()
    }
  }),
})
const batter = new T.MeshStandardMaterial({
  roughness: 0.78,
  map: canvas(512, 512, (g) => {
    const r = rng(89)
    g.fillStyle = '#fff8ea'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 28600; i++) {
      g.fillStyle = i % 5 ? '#fefaff71' : '#b9a28e72'
      g.fillRect(512 * r(), 512 * r(), 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < 115; i++) {
      const u = r() * 512,
        v = r() * 512
      for (let j = 0; j < 67; j++) {
        const x = u + (r() - 0.5) * 56,
          y = v + (r() - 0.5) * 45
        g.fillStyle = ['#b0502a91', '#87451aa1', '#d79063a4', '#c9764991'][j % 4]
        g.fillRect(x, y, 1 + r() * 10, 1 + r() * 10)
      }
    }
  }),
})
const pot = new T.LatheGeometry(
  [
    [0, 0],
    [0.409, 0.01],
    [0.493, 0.171],
    [0.519, 0.277],
    [0.521, 0.309],
    [0.489, 0.309],
    [0.479, 0.256],
    [0.441, 0.168],
    [0, 0.092],
  ].map(([r, y]) => new T.Vector2(r, y)),
  44,
)
const green = '#3a8532',
  chile = '#be2712'
const wedgeSide = new T.PlaneGeometry(1, 1)
const sideMat = new T.MeshStandardMaterial({ side: T.DoubleSide })
export function sliceCake(
  b: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
  a: number,
  seed: number,
  fried = false,
) {
  const rand = rng(seed),
    h = 0.103 * r,
    c = Math.cos(a),
    s = Math.sin(a),
    color = fried ? '#e7b259' : '#fff5dc'
  b.add(wedge, x, y + h * 0.5, z, r, h, r, fried ? color : batter, 0, a)
  for (const k of [-1, 1]) {
    const f = a + (k * Math.PI) / 8
    b.add(
      wedgeSide,
      x + Math.sin(f) * r * 0.5,
      y + h * 0.5,
      z + Math.cos(f) * r * 0.5,
      r,
      h,
      1,
      sideMat,
      0,
      Math.PI / 2 + f,
      0,
      new T.Color(color),
    )
  }
  // Radial strips of filling break the otherwise smooth top plane.
  for (let i = 0; i < 47; i++) {
    const l = (rand() - 0.5) * 0.715,
      u = (0.081 + 0.884 * Math.sqrt(rand())) * r
    const cx = x + Math.sin(a + l) * u,
      cz = z + Math.cos(a + l) * u
    const tint =
      i % 17 === 0
        ? '#375323'
        : i % 9 === 0
          ? chile
          : i % 4 === 0
            ? '#aa592e'
            : i % 3 === 0
              ? '#db8c61'
              : fried
                ? '#db9448'
                : '#f6e5bc'
    b.add(
      crumb,
      cx,
      y + h,
      cz,
      (0.022 + rand() * 0.072) * r,
      0.017 * r + rand() * 0.019 * r,
      0.032 * r + rand() * 0.095 * r,
      tint,
      rand() * 0.32,
      a + i,
      0,
    )
  }
  for (let i = 0; i < 10; i++) {
    const v = (rand() - 0.5) * 0.178 * r,
      d = (0.5 + rand() * 0.431) * r
    b.box(
      x + c * v + s * d,
      y + h * 1.131,
      z - s * v + c * d,
      0.022 * r,
      0.017 * r,
      0.065 * r,
      i % 3 ? chile : green,
      0.04,
      a + i,
    )
  }
}
export function hotpot(b: Batch, x: number, y: number, z: number, w: number) {
  const r = rng(871)
  b.add(pot, x, y, z, w, w, w, iron)
  b.add(ring, x, y + 0.309 * w, z, w * 1.04, w * 1.04, w, steel, Math.PI / 2)
  b.add(disk, x, y + 0.249 * w, z, w * 0.944, w * 0.035, w * 0.944, broth)
  for (const k of [-1, 1]) {
    b.add(
      ring,
      x + k * 0.525 * w,
      y + 0.243 * w,
      z,
      w * 0.214,
      w * 0.284,
      w * 0.469,
      steel,
      Math.PI / 2,
      0,
      k * 0.36,
    )
  }
  const top = y + w * 0.272
  for (let i = 0; i < 99; i++) {
    const a = i * 2.4,
      d = Math.sqrt(r()) * 0.399 * w,
      u = x + Math.cos(a) * d,
      v = z + Math.sin(a) * d
    if (i < 11)
      b.add(
        crumb,
        u,
        top + 0.021 * w,
        v,
        w * 0.218,
        w * 0.062,
        w * 0.089,
        i % 4 ? '#ffdba1' : '#e0b371',
        0.21,
        a,
        0.142,
      )
    else if (i < 20)
      b.box(u, top + 0.025 * w, v, w * 0.111, w * 0.08, w * 0.116, '#ffeaab', 0.15, a, 0.14)
    else if (i < 37) b.add(strand, u, top, v, w * 0.218, w * 0.233, w * 0.153, '#f4c27b', 1.37, a)
    else if (i < 64)
      b.box(
        u,
        top + 0.019 * w,
        v,
        w * 0.021,
        w * 0.02,
        w * (0.103 + 0.226 * r()),
        i % 3 ? '#b4b634' : '#475319',
        0.035,
        a,
      )
    else
      b.add(
        crumb,
        u,
        top + 0.029 * w,
        v,
        w * 0.042,
        w * 0.028,
        w * 0.058,
        i % 4 ? chile : '#ffba38',
        r(),
        a,
      )
  }
  for (let i = 0; i < 7; i++)
    rail(
      b,
      [x - 0.022 * w, top + 0.05 * w, z + 0.1 * w],
      [x + w * (0.287 + 0.107 * r()), top + w * 0.093, z + w * (0.26 * r() - 0.1)],
      w * 0.012,
      '#ffe2a2',
    )
}
export function prepared(b: Batch, name: string) {
  if (name === '咸味醅糕' || name === '香煎醅糕') {
    for (let j = 0; j < 4; j++) {
      const a = -1.321 + j * 0.89
      sliceCake(
        b,
        0.014 * Math.sin(a),
        0.035,
        0.014 * Math.cos(a) - 0.052,
        0.136,
        a,
        143 + j * 15,
        name === '香煎醅糕',
      )
    }
    return true
  }
  if (name === '家常水煮鱼') {
    hotpot(b, 0, 0.022, 0, 0.272)
    return true
  }
  return false
}
