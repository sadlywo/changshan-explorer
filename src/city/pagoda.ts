import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng } from '../world/materials'

// 文峰塔 • 石基、空筒砖壁、真假券门、菱角牙子叠涩。见 docs/文峰塔详模.md。
// All radii below are measured to the middle of a face, not the corner.
const apothem = 2.4,
  half = 1 / Math.sqrt(3)
const floor = [0.89, 5.19, 9.1, 12.81, 16.39, 19.85, 23.12, 26.26]
type Point = [number, number, number]
const grey = 0x96908a,
  soot = 0x595958,
  mortar = 0xddd5c8

// One seamless 4.8 m square. Underlying staggered brickwork is exposed in
// patches where limewash wears off. No image files or image-derived masks.
function limewash() {
  const n = 640,
    rand = rng(1813)
  const map = canvas(n, n, (g) => {
    const data = g.createImageData(n, n)
    const field = Float32Array.from({ length: 256 * 256 }, () => rand() - 0.5)
    function noise(x: number, y: number, nx: number, ny = nx) {
      const u = (x * nx) / n,
        v = (y * ny) / n
      const a = Math.floor(u),
        b = Math.floor(v),
        ax = u - a,
        by = v - b
      const i = a % nx,
        j = (a + 1) % nx,
        k = 256 * (b % ny),
        l = 256 * ((b + 1) % ny)
      return (
        (field[k + i] * (1 - ax) + field[k + j] * ax) * (1 - by) +
        (field[l + i] * (1 - ax) + field[l + j] * ax) * by
      )
    }
    for (let y = 0, p = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const speck = rand() - 0.5
        const patina = 0.62 * noise(x, y, 4) + 0.46 * noise(x, y, 12) + 0.36 * noise(x, y, 24)
        const chips = noise(x, y, 96) + noise(x, y, 192) * 0.69 + speck * 0.54
        const streak = noise(x, y, 136, 6) + noise(x, y, 32, 4)
        const v = (y + chips * 0.7 + noise(x, y, 14) * 1.5 + n) % n
        const row = Math.floor(v / 10)
        const u = (x + (row % 2) * 20 + field[row] * 5 + chips * 1.1 + n) % n
        const brick = field[row * 256 + Math.floor(u / 40)]
        const seam = v % 10 < 1.3 || u % 40 < 1.3
        const wear = T.MathUtils.clamp(
          (patina + brick * 0.34 + chips * 0.24 + streak * 0.065 - 0.142) * 16,
          0,
          1,
        )
        const exposed = seam ? 191 : 120 + brick * 62 + (v % 10 < 2.4 ? 20 : 0)
        const lime = 231 - patina * 31 - Math.max(0, streak) * 42 + brick * 10 - (seam ? 8 : 0)
        const value = T.MathUtils.lerp(lime, exposed, wear) + chips * 20 + speck * 35
        data.data[p++] = value + 7 + brick * 5
        data.data[p++] = value + 2
        data.data[p++] = value - 9 - noise(x, y, 8) * 15
        data.data[p++] = 255
      }
    }
    g.putImageData(data, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.013,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.96,
  })
}

function shell(close: boolean, material: T.Material) {
  // Build the six elevations in local tangent, height, radius coordinates.
  // Keep a single draw call, including the mouldings and the roof.
  const position: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const tint = new T.Color()
  let c = 1,
    s = 0,
    offset = 0,
    vertical = 0
  function panel(a: Point, b: Point, d: Point, e: Point, colour: number, shade = 1) {
    const start = position.length / 3
    tint.setHex(colour)
    // Horizontal caps use planar UVs, avoiding stretched brickwork on the slopes.
    const ramp = a[0] !== b[0] && Math.abs(d[1] - b[1]) < Math.abs(d[2] - b[2]) * 0.85
    let v = 0
    for (const [x, y, z] of [a, b, d, e]) {
      position.push(c * x + s * z, y, c * z - s * x)
      uv.push((x + z * 0.65 + offset) / 4.8, ((ramp ? -z : y) + vertical) / 4.8)
      const gain = v++ < 2 ? 1 : shade
      colors.push(tint.r * gain, tint.g * gain, tint.b * gain)
    }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function front(x1: number, x2: number, y: number, h: number, z: number, col: number, shade = 1) {
    panel([x1, y, z], [x2, y, z], [x2, y + h, z], [x1, y + h, z], col, shade)
  }
  function band(y: number, r: number, ty: number, tr: number, col: number, shade = 1) {
    panel([-r * half, y, r], [r * half, y, r], [tr * half, ty, tr], [-tr * half, ty, tr], col, shade)
  }

  function plinth() {
    const limits = [0.12, 0.245, 0.478, 0.683, floor[0]]
    const widths = [2.51, 2.48, 2.42, 2.495]
    for (let j = 0; j < widths.length; j++) {
      const y = limits[j],
        next = limits[j + 1],
        r = widths[j],
        l = r * half
      const pieces = close ? (j % 2) + 3 : 1
      for (let k = 0; k < pieces; k++) {
        const a = -l + (2 * l * k) / pieces,
          b = -l + (2 * l * (k + 1)) / pieces
        front(
          a,
          b,
          y,
          next - y - 0.025,
          r,
          j === 2 ? 0x958b80 : k % 2 ? 0xb3aea2 : 0xbfb5a3,
          j === 2 ? 0.56 : 0.9,
        )
        if (close && k > 0) front(a - 0.007, a + 0.007, y, next - y - 0.025, r + 0.001, 0x524d43)
      }
      band(next - 0.025, r, next, r - 0.02, 0x92887b)
      band(next, r - 0.02, next, widths[j + 1] ?? apothem, 0xc2beae)
    }
  }

  function elevation(level: number, side: number, radius: number) {
    const y = floor[level],
      cap = floor[level + 1] - 1.02
    const open = (level + side) % 2 === 0
    const bottom = y + (level ? 0.17 : 0)
    const archR = level ? 0.328 - level * 0.013 : 0.363
    const spring = bottom + (level ? 1.48 - level * 0.075 : 1.78)
    const cavity = radius - (0.94 - level * 0.041)
    const inner = open ? cavity : radius - 0.147
    const width = radius * half,
      brick = level ? 0xfffefe : 0xf5e6cf
    const cut = close ? 16 : 6
    if (bottom > y) band(y, radius, bottom, radius, brick)
    // Both real and blind arches have reveals. True openings connect to the
    // dark hexagonal cavity so the deep jamb and the opposite wall can be seen.
    for (const dir of [-1, 1]) {
      front(dir * archR, dir * width, bottom, cap - bottom, radius, brick, 0.76)
      panel(
        [dir * archR, bottom, radius],
        [dir * archR, spring, radius],
        [dir * archR, spring, inner],
        [dir * archR, bottom, inner],
        0xa79884,
        open ? 0.19 : 0.56,
      )
      if (open) front(dir * archR, dir * inner * half, y, cap - y, inner, 0x564d40)
    }
    if (!open) {
      front(-archR, archR, bottom, spring - bottom, inner, 0xddd3bf, 0.79)
      front(-cavity * half, cavity * half, y, cap - y, cavity, 0x3f3a32)
    } else {
      if (bottom > y) front(-archR, archR, y, bottom - y, inner, 0x554738)
      band(cap, inner, floor[level + 1], inner, 0x504439)
    }
    panel(
      [-archR, bottom, radius],
      [archR, bottom, radius],
      [archR, bottom, inner],
      [-archR, bottom, inner],
      0xc0af96,
      open ? 0.15 : 0.72,
    )
    for (let k = 0; k < cut; k++) {
      const arc = (t: number, r: number, z: number): Point => [
        r * Math.cos((Math.PI * t) / cut),
        spring + r * Math.sin((Math.PI * t) / cut),
        z,
      ]
      const a = arc(k, archR, radius),
        b = arc(k + 1, archR, radius),
        d = arc(k, archR, inner),
        e = arc(k + 1, archR, inner)
      panel(a, b, [b[0], cap, radius], [a[0], cap, radius], brick, 0.77)
      panel(a, b, e, d, 0x877764, open ? 0.12 : 0.65)
      if (open) panel(d, e, [e[0], cap, inner], [d[0], cap, inner], 0x594d3d)
      else panel(d, e, [e[0], spring, inner], [d[0], spring, inner], 0xafa693)
      if (close) {
        const z = radius + 0.003
        const col = level ? (k % 3 ? 0xe4ded4 : 0xc6bdac) : k % 3 ? 0xb9a285 : 0xcbb394
        panel(
          arc(k + 0.04, archR, z),
          arc(k + 0.96, archR, z),
          arc(k + 0.96, archR + 0.19, z),
          arc(k + 0.04, archR + 0.19, z),
          col,
        )
      }
    }
    if (close && level <= 1) {
      const hole = (x: number, h: number, z: number) => {
        front(x - 0.075, x + 0.075, h, 0.155, z + 0.007, 0x392f29, 0.37)
        front(x - 0.074, x + 0.074, h, 0.019, z + 0.008, 0x907a65)
      }
      for (const dir of [-1, 1]) hole(dir * (width - 0.24), y + 0.97, radius)
      if (!open) hole(0, y + 0.97, inner)
      if (!level) hole(0, y + 2.59, radius)
    }
    // The inscription is recorded in a second-floor blind arch. Its full
    // wording and orientation are unknown. Only the stone insert is shown.
    if (level === 1 && side === 0) front(-0.248, 0.248, bottom + 0.11, 0.7, inner + 0.011, grey)
    band(cap, radius, cap, cavity, 0x443730)
    band(y, cavity, y, 0.0001, 0x3e3429)
    band(cap, cavity, cap, 0.0001, 0x3a3128)
  }

  function cornice(level: number, r: number, next: number) {
    const y = floor[level + 1],
      belt = y - 1.02
    band(belt, r, belt + 0.048, r + 0.066, 0x756958)
    band(belt + 0.048, r + 0.066, belt + 0.089, r + 0.066, 0xd8c9b0)
    band(belt + 0.089, r + 0.066, y - 0.57, r + 0.066, mortar, 0.48)
    band(y - 0.57, r + 0.066, y - 0.51, r + 0.12, 0x706960)
    const lift = (t: number) => 0.255 * Math.pow(Math.abs(t), 5)
    const rim = (t: number, z: number, h: number, scale = 1): Point => [
      t * z * half,
      y + h + lift(t) * scale,
      z,
    ]
    const edges = close ? 14 : 4
    for (let i = 0; i < edges; i++) {
      const a = (2 * i) / edges - 1,
        b = (2 * (i + 1)) / edges - 1
      const strip = (
        z: number,
        h: number,
        scale: number,
        z2: number,
        h2: number,
        scale2: number,
        col: number,
      ) => {
        panel(
          rim(a, r + z, h, scale),
          rim(b, r + z, h, scale),
          rim(b, r + z2, h2, scale2),
          rim(a, r + z2, h2, scale2),
          col,
        )
      }
      if (close) {
        for (let j = 0; j < 3; j++) {
          const z = 0.12 + 0.085 * j,
            h = -0.51 + 0.11 * j
          strip(z, h, j / 4, z + 0.085, h + 0.073, (j + 1) / 4, 0x514e49)
          strip(z + 0.085, h + 0.073, (j + 1) / 4, z + 0.085, h + 0.11, (j + 1) / 4, 0x858079)
          // Projected diagonal brick ends form a deep row of sawteeth.
          const tip = rim((a + b) * 0.5, r + z + 0.1, h + 0.014, (j + 1) / 4)
          const top = rim((a + b) * 0.5, r + z + 0.1, h + 0.073, (j + 1) / 4)
          const u = rim(a, r + z, h, j / 4),
            v = rim(b, r + z, h, j / 4)
          panel(u, tip, top, rim(a, r + z + 0.044, h + 0.073, (j + 1) / 4), 0x9a9185)
          panel(tip, v, rim(b, r + z + 0.044, h + 0.073, (j + 1) / 4), top, 0x726b64)
          panel(u, v, tip, tip, 0x50433c)
        }
      } else strip(0.12, -0.51, 0, 0.375, -0.18, 0.75, soot)
      strip(0.375, -0.18, 0.75, 0.434, -0.092, 1, soot)
      strip(0.434, -0.092, 1, 0.434, -0.048, 1, 0xb4aba0)
      if (level === 6) {
        strip(0.434, -0.048, 1, -0.52, 0.2, 0.35, i % 2 ? 0x61605d : 0x666560)
        strip(-0.52, 0.2, 0.35, 0.08 - r, 0.85, 0, i % 2 ? 0x63615e : 0x676560)
        if (close) {
          // Rounded courses converge on the finial. Use a stronger hip at each corner.
          const hip = i === 0
          const lip = hip ? 0.102 : 0.046
          for (const sign of [-1, 1]) {
            const amt = sign * (hip ? 0.042 : 0.027)
            const foot = rim(a, r + 0.455, -0.054 + lip)
            const bend = rim(a, r - 0.52, 0.2 + lip, 0.35)
            const end = rim(a, 0.12, 0.863, 0)
            const lo = rim(a + amt, r + 0.455, -0.054)
            const mid = rim(a + amt, r - 0.52, 0.2, 0.35)
            panel(lo, foot, bend, mid, 0x767470)
            panel(mid, bend, end, end, 0x716e67)
            panel(lo, foot, rim(a, r + 0.455, -0.066), lo, 0x474641)
          }
        }
      } else {
        strip(0.434, -0.048, 1, 0.04, 0.049, 0.43, 0xbeb7a9)
        strip(0.04, 0.049, 0.43, next - r, 0.135, 0, 0xe3dacc)
      }
    }
    if (close) {
      // Projecting corner supports, cast shadow beneath the whitewashed belt.
      const x = (r + 0.066) * half
      for (const sign of [-1, 1]) {
        const ledge = (w: number, h: number, z: number): Point => [
          sign * (x - w + z * half),
          belt + h,
          r + 0.066 + z,
        ]
        panel(
          ledge(0, -0.19, -0.055),
          ledge(0.036, -0.19, -0.055),
          ledge(0.117, 0.067, 0.038),
          ledge(0, 0.067, 0.038),
          0xb8a784,
        )
        panel(
          ledge(0.036, -0.19, -0.055),
          ledge(0.036, -0.19, -0.065),
          ledge(0.117, 0.067, -0.064),
          ledge(0.117, 0.067, 0.038),
          0x897866,
        )
        panel(
          ledge(0, 0.067, 0.038),
          ledge(0.117, 0.067, 0.038),
          ledge(0.117, 0.067, 0),
          ledge(0, 0.067, 0),
          0xd6c3ad,
        )
        for (const h of [-0.08, 0.003]) {
          const w = h < 0 ? 0.07 : 0.106
          const z = h < 0 ? 0.017 : 0.046
          panel(
            ledge(0, h, z),
            ledge(w, h, z),
            ledge(w, h + 0.027, z),
            ledge(0, h + 0.027, z),
            0xc9b89a,
          )
          panel(ledge(0, h, z), ledge(w, h, z), ledge(w, h, z - 0.042), ledge(0, h, z - 0.042), soot)
          panel(
            ledge(w, h, z),
            ledge(w, h, z - 0.042),
            ledge(w, h + 0.027, z - 0.042),
            ledge(w, h + 0.027, z),
            grey,
          )
        }
        const ridge = (d: number, z: number, h: number): Point => [
          sign * ((r + z) * half - d),
          y + h,
          r + z,
        ]
        panel(
          ridge(0, 0.08, 0.09),
          ridge(0, 0.434, 0.17),
          ridge(0, 0.5, 0.326),
          ridge(0, 0.08, 0.257),
          0x68635c,
        )
        panel(
          ridge(0, 0.08, 0.257),
          ridge(0, 0.5, 0.326),
          ridge(0.064, 0.5, 0.326),
          ridge(0.064, 0.08, 0.257),
          0x928b80,
        )
        panel(
          ridge(0.064, 0.08, 0.09),
          ridge(0.064, 0.434, 0.17),
          ridge(0.064, 0.5, 0.326),
          ridge(0.064, 0.08, 0.257),
          0x695f57,
        )
        panel(
          ridge(0, 0.434, 0.17),
          ridge(0.064, 0.434, 0.17),
          ridge(0.064, 0.5, 0.326),
          ridge(0, 0.5, 0.326),
          0x514b45,
        )
        panel(
          ridge(0, 0.08, 0.09),
          ridge(0, 0.08, 0.257),
          ridge(0.064, 0.08, 0.257),
          ridge(0.064, 0.08, 0.09),
          0x695f57,
        )
      }
    }
  }
  for (let side = 0; side < 6; side++) {
    c = Math.cos((side * Math.PI) / 3)
    s = Math.sin((side * Math.PI) / 3)
    offset = side * 1.74
    vertical = side * 0.75
    plinth()
    for (let level = 0; level < 7; level++) {
      const radius = apothem - 0.109 * level
      offset += 2.079 + level * 0.317
      vertical = side * 0.75 + level * 0.975
      elevation(level, side, radius)
      cornice(level, radius, radius - 0.109)
    }
    // Understated dark finial. Its current profile above the roof is unverified.
    const hub = floor[7] + 0.83
    band(hub - 0.16, 0.285, hub + 0.32, 0.19, soot)
    band(hub + 0.32, 0.19, hub + 0.32, 0.135, soot)
    band(hub + 0.32, 0.135, hub + 2.15, 0.068, 0x473f38)
    for (let n = 0; n < 5; n++) {
      const y = hub + 0.32 + n * 0.323,
        r = 0.315 - n * 0.026
      band(y, 0.075, y + 0.055, r, 0x494039)
      band(y + 0.055, r, y + 0.149, 0.075, 0x776b56)
      if (n < 4 && close) {
        const end = r - 0.026
        panel(
          [-0.016, y + 0.053, r],
          [0.016, y + 0.053, r],
          [0.016, y + 0.379, end],
          [-0.016, y + 0.379, end],
          0x514940,
        )
      }
    }
    band(hub + 1.97, 0.13, 29.63, 0.005, 0x544639)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function pagoda(b: Batch) {
  const tower = new T.LOD(),
    lime = limewash()
  tower.name = '塔山公园 · 文峰塔'
  tower.addLevel(shell(true, lime), 0)
  tower.addLevel(shell(false, lime), 78, 0.09)
  tower.applyMatrix4(b.parent)
  b.group.add(tower)
  b.ao(0, 0, 9, 9, 0.131)
}
