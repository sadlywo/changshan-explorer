import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, grass, leaves, rng } from '../world/materials'
import { surface, tau } from './landmarkShapes'

// Small buff pavers and a muted red centre strip in the community-event photos.
// 16 stones per 2.08 m. One shared material lets the differently tinted tiles batch.
const stone = canvas(512, 512, (g) => {
  const r = rng(182)
  g.fillStyle = '#827970'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const x = i * 32,
        y = j * 32,
        v = Math.ceil(224 + r() * 26)
      g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 15) + ')'
      g.fillRect(x + 0.77, y + 0.77, 30.46, 30.46)
      g.fillStyle = '#ffffff94'
      g.fillRect(x + 1, y + 1, 29, 1.84)
      g.fillRect(x + 1, y + 1, 1.3, 29)
      g.fillStyle = '#78564148'
      g.fillRect(x + 1, y + 29, 29, 2)
      g.fillRect(x + 29, y + 1, 2, 29)
      if (r() < 0.027) {
        g.beginPath()
        g.moveTo(x + 0.67, y + 17)
        g.lineTo(x + 7, y + 26)
        g.lineTo(x + 14, y + 31)
        g.strokeStyle = '#756c6688'
        g.stroke()
      }
    }
  for (let j = 0; j < 8100; j++) {
    g.fillStyle = j % 2 ? '#6d5c4a29' : '#ffffff52'
    g.fillRect(r() * 512, r() * 512, r() * 2.94, r() * 2.28)
  }
})
const paving = new T.MeshStandardMaterial({
  map: stone,
  bumpMap: stone,
  bumpScale: 0.016,
  roughness: 0.92,
})

const path = surface('baima-walk', 208, 1, (u, t) => [
  (16.62 - t * 1.87) * Math.sin(u * tau),
  0,
  (11.23 - t * 1.87) * Math.cos(u * tau),
])
const cobbles = canvas(768, 192, (g) => {
  const r = rng(131)
  g.fillStyle = '#857768'
  g.fillRect(0, 0, 768, 192)
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 6; j++) {
      const base = Math.round((j === 0 || j === 5 ? 146 : 192) + r() * 30)
      g.fillStyle = 'rgb(' + base + ',' + (base - 4) + ',' + (base - 18) + ')'
      const h = j === 0 || j === 5 ? 12 : 42,
        y = j === 0 ? 0 : 12 + (j - 1) * 42
      g.fillRect(i * 24 + 0.7, y + 0.7, 22.6, h - 1.4)
      g.fillStyle = '#fffaed6e'
      g.fillRect(i * 24 + 0.85, y + 0.8, 0.88, h - 1.8)
    }
  for (let j = 0; j < 5100; j++) {
    g.fillStyle = j % 2 ? '#46342623' : '#fffade35'
    g.fillRect(r() * 768, r() * 192, r() * 2.2, r() * 2.1)
  }
})
cobbles.wrapS = T.RepeatWrapping
cobbles.repeat.x = 11
const walk = new T.MeshStandardMaterial({
  map: cobbles,
  bumpMap: cobbles,
  bumpScale: 0.012,
  side: T.DoubleSide,
})

const stripe = new T.PlaneGeometry()
const uv = stripe.getAttribute('uv')
for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) * 6) / 16)
export function ground(b: Batch) {
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 4; j++) b.ground(i * 7.98, 0.133, (j - 1.5) * 7.98, 7.98, 7.98, grass)
  b.add(path, 0, 0.139, 0, 1, 1, 1, walk, 0, 0, 0, undefined, false)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 8; j++) {
        const x = side * (1.43 + 2.08 * i),
          z = (j - 3.5) * 2.08
        b.panel(x, 0.146, z, 2.08, 2.08, paving, 0, -Math.PI / 2, '#e9d9c1')
      }
    // Trim slabs line up with the same joints as the central court.
    for (let j = 4; j < 8; j++)
      for (const s of [-1, 1])
        b.panel(
          side * 1.43,
          0.146,
          s * (j === 7 ? 15.25 : (j + 0.5) * 2.08),
          2.08,
          j === 7 ? 1.38 : 2.08,
          paving,
          0,
          -Math.PI / 2,
          '#e9d9c1',
        )
    for (let j = 0; j < 8; j++)
      b.add(
        stripe,
        0,
        0.146,
        side * (j === 7 ? 15.25 : (j + 0.5) * 2.08),
        0.78,
        j === 7 ? 1.38 : 2.08,
        1,
        paving,
        -Math.PI / 2,
        0,
        0,
        new T.Color('#d39c84'),
        false,
      )
    for (let j = -14; j <= 14; j++) {
      if (Math.abs(j) > 7) b.box(side * 2.477, 0.145, j * 1.04, 0.078, 0.027, 1.031, '#aea394')
      if (Math.abs(j) <= 7) b.box(side * 8.754, 0.149, j * 1.038, 0.121, 0.046, 1.031, '#bcafa0')
    }
  }
}

const leaf = new T.CircleGeometry(0.5, 6)
export function planting(b: Batch, s: number) {
  const r = rng(954 + s)
  for (const j of [-1, 1]) {
    const z = j * 12.32,
      x = s * 6.624
    // Three courses of granite under a clipped border, with flowers concentrated at the corners.
    b.ao(x, z, 8.62, 3.741, 0.149)
    b.box(x, 0.252, z, 6.071, 0.217, 1.32, '#8c8276')
    b.box(x, 0.362, z, 6.057, 0.142, 1.227, '#7b5f46')
    for (const d of [-1, 1]) {
      for (let n = -4; n <= 4; n++)
        b.box(x + n * 0.674, 0.386, z + d * 0.629, 0.666, 0.167, 0.14, '#c6c1b3')
      b.box(x + d * 2.967, 0.371, z, 0.132, 0.193, 1.093, '#baafa0')
    }
    b.box(x, 0.442, z, 5.68, 0.108, 1.027, '#593d30')
    for (const d of [-1, 1])
      for (let q = -6; q <= 6; q++) {
        const u = x + q * 0.432,
          v = z + d * 0.38
        b.panel(
          u,
          0.62,
          v,
          0.797,
          0.47,
          leaves,
          0.37 * Math.sin(q),
          0.225 * d,
          q % 2 ? '#a64636' : '#7f4728',
        )
        if (Math.abs(q) >= 3) {
          for (let k = 0; k < 4; k++) {
            const c = k % 2 ? '#d5843d' : '#efa063'
            b.panel(
              u + (r() - 0.5) * 0.38,
              0.734 + r() * 0.132,
              v + (r() - 0.5) * 0.236,
              0.144,
              0.11,
              leaves,
              k * 2.491,
              0.63,
              c,
            )
          }
        }
      }
    for (let k = 0; k < 68; k++) {
      const u = x + (k / 68 - 0.49) * 5.6,
        v = z + (r() - 0.5) * 0.839,
        h = 0.545 + r() * 0.132
      const col = k % 3 ? '#854331' : '#8f5141'
      b.panel(u, h, v, 0.76, 0.504, leaves, k * 2.39, r() * 2.74, col)
      b.panel(
        u,
        h + 0.03,
        v,
        0.727,
        0.452,
        leaves,
        k * 2.39 + 1.57,
        r() * 3,
        k % 3 ? '#a2603e' : '#6f6232',
      )
      if (k % 4 === 2) b.panel(u, h + 0.108, v, 0.293, 0.205, leaves, k * 2.4, 0.573, '#c58552')
    }
  }

  // A broken leaf line by the paving seam, keeping the centre strip clean.
  for (let j = 0; j < 96; j++) {
    const x = s * (4.12 + 4.47 * r()),
      z = (j % 3 === 0 ? 1 : -1) * (8.16 - 2.7 * r() * r())
    const colour = j % 5 === 0 ? '#7a603b' : j % 2 ? '#a2743c' : '#a68c41'
    b.add(
      leaf,
      x,
      0.153 + r() * 0.002,
      z,
      0.055 + r() * 0.075,
      0.046,
      1,
      colour,
      -Math.PI / 2,
      r() * tau,
      0,
      undefined,
      false,
    )
  }
  for (let j = 0; j < 110; j++) {
    const x = s * (9.42 + r() * 3.758),
      z = (r() - 0.5) * 6.73
    b.panel(
      x,
      0.237,
      z,
      0.56 + r() * 0.314,
      0.212 + r() * 0.235,
      leaves,
      j * 2.39,
      0.413,
      ['#677739', '#95a24e', '#5c6c2b', '#919a40'][j % 4],
    )
  }
}
