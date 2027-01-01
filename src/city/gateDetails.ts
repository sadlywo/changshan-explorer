import * as T from 'three'
import { Batch } from '../world/batch'
import { canvas, night, rng, wall, light } from '../world/materials'
import { rail, type P } from './landmarkShapes'

const sides = [-1, 1]
const base = 0.14,
  ctr = 6.65,
  depth = 3.04,
  edge = 8.66
const radius = 2.47,
  spring = 2.53,
  ledge = 7.36,
  bricks = 0.14
const red = '#813e2b',
  plum = '#562b22',
  dark = '#39241d',
  cap = '#5d6164'

// Combine the dressed faces in local space. The second UV set is for the
// evening illumination painted across the whole elevation, independent of bond.
class Panels {
  private xyz: number[] = []
  private uv: number[] = []
  private uv1: number[] = []
  private rgb: number[] = []
  private faces: number[] = []
  strip(n: number, m: number, point: (u: number, t: number) => [P, number, number, string, number?]) {
    const c = new T.Color()
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [p, u, v, color, gain = 1] = point(i / n, j / m)
        this.xyz.push(...p)
        this.uv.push(u, v)
        this.uv1.push(0.5 + p[0] / 25, p[1] / 8)
        c.set(color).multiplyScalar(gain)
        this.rgb.push(c.r, c.g, c.b)
        if (i && j) {
          const k = this.xyz.length / 3 - 1
          this.faces.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
        }
      }
  }
  mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('uv1', new T.Float32BufferAttribute(this.uv1, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    return g
  }
}

function dressedStone(ashlar: boolean) {
  const rand = rng(73891),
    xTiles = ashlar ? 6 : 12,
    yTiles = ashlar ? 7 : 18
  const map = canvas(864, 576, (g) => {
    const w = g.canvas.width / xTiles,
      h = g.canvas.height / yTiles
    g.fillStyle = ashlar ? '#aa998d' : '#a79f90'
    g.fillRect(0, 0, g.canvas.width, g.canvas.height)
    for (let j = 0; j < yTiles; j++)
      for (let i = -1; i < xTiles; i++) {
        const x = (i + 0.5 * (j % 2)) * w,
          y = j * h
        const v = Math.floor((ashlar ? 117 : 82) + rand() * 34)
        g.fillStyle = ashlar
          ? 'rgb(' + (v + 7) + ',' + (v - 5) + ',' + v + ')'
          : 'rgb(' + (v - 4) + ',' + (v + 1) + ',' + (v + 3) + ')'
        g.fillRect(x, y, w - 2, h - 2)
        g.fillStyle = '#ddd6bd4c'
        g.fillRect(x, y, w - 2, 2)
        g.fillStyle = '#271f205f'
        g.fillRect(x + w - 4, y, 2, h - 2)
        g.fillRect(x, y + h - 4, w - 2, 2)
        for (let k = 0; k < 20; k++) {
          g.fillStyle = rand() > 0.4 ? '#100d0a12' : '#faf7e112'
          g.fillRect(x + rand() * w * 0.75, y + rand() * h * 0.78, rand() * w * 0.26, rand() * h * 0.22)
        }
      }
    const data = g.getImageData(0, 0, 864, 576)
    for (let k = 0; k < data.data.length; k += 4) {
      const v = (rand() + rand() - 1) * 34
      for (let j = 0; j < 3; j++) data.data[k + j] += v
    }
    g.putImageData(data, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

function illumination() {
  // A restrained original wave pattern for the projected light show at dusk.
  const map = canvas(1024, 320, (g) => {
    const wash = g.createLinearGradient(0, 0, 0, 320)
    wash.addColorStop(0, '#341a09')
    wash.addColorStop(0.46, '#792509')
    wash.addColorStop(1, '#361007')
    g.fillStyle = wash
    g.fillRect(0, 0, 1024, 320)
    g.lineWidth = 2
    for (let j = 0; j < 32; j++) {
      g.strokeStyle = j % 8 === 0 ? '#bb6721' : '#96350f'
      g.beginPath()
      for (let x = 0; x <= 1024; x += 4) {
        const v =
          4 + 8 * Math.sin(x * 0.027 + j * 0.15) + 32 * Math.sin(x * 0.0107 + 0.9 * Math.sin(j * 0.1))
        g.lineTo(x, 156 + j * 5 + v)
      }
      g.stroke()
    }
    for (let j = 0; j < 8; j++) {
      g.strokeStyle = j % 3 ? '#853512' : '#cc7928'
      g.lineWidth = j % 3 ? 2 : 6
      g.beginPath()
      g.arc(512, 219, 119 + j * 6, -Math.PI, 0)
      g.stroke()
    }
  })
  map.channel = 1
  return map
}

function curtain(b: Batch) {
  const faces = new Panels(),
    footing = new Panels(),
    passage = new Panels()
  const footingTop = base + bricks * 8
  const plane = (
    p: Panels,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    bottom: number,
    top: number,
    inside = false,
  ) => {
    const coarse = p === footing
    const pitch = coarse ? 3.72 : 4.32,
      courses = coarse ? 1.96 : 2.52
    p.strip(inside ? 10 : 1, 1, (u, t) => {
      const y = bottom + t * (top - bottom),
        x = x0 + u * (x1 - x0),
        z = z0 + u * (z1 - z0)
      return [
        [x, y, z],
        (x0 === x1 ? z : x) / pitch,
        (y - base) / courses,
        '#ffffff',
        inside ? 0.39 + Math.abs(2 * u - 1) ** 2 * 0.57 : 1,
      ]
    })
  }
  for (const s of sides) {
    const z = ctr + s * depth
    for (const q of sides) {
      const x = q * edge
      plane(faces, q * radius, z, x, z, footingTop, ledge)
      plane(footing, q * radius, z, x, z, base, footingTop)
      // Stepped curtain walls set back from the projecting central gatehouse.
      const wing = 12.35 * q,
        wz = ctr + 1.68 * s,
        low = ledge - 1.26
      plane(faces, x, wz, wing, wz, footingTop, low)
      plane(footing, x, wz, wing, wz, base, footingTop)
      if (s < 0) continue
      plane(faces, x, ctr - depth, x, z, footingTop, ledge)
      plane(footing, x, ctr - depth, x, z, base, footingTop)
      plane(faces, wing, ctr - 1.68, wing, wz, footingTop, low)
      plane(footing, wing, ctr - 1.68, wing, wz, base, footingTop)
      plane(footing, q * radius, ctr - depth, q * radius, z, base, footingTop, true)
      plane(passage, q * radius, ctr - depth, q * radius, z, footingTop, spring, true)
    }
    faces.strip(56, 1, (u, t) => {
      const x = radius * Math.cos(u * Math.PI),
        low = spring + radius * Math.sin(u * Math.PI)
      const y = low + t * (ledge - low)
      return [[x, y, z], x / 4.32, (y - base) / 2.52, 'white']
    })
    // Two independently bonded concentric brick arches. Reveal and outer ring
    // share the same spring line and radius as the through passage.
    for (const j of [0, 1]) {
      const step = 0.227
      const offset = s * (0.043 - j * 0.021)
      const face = z + offset
      faces.strip(56, 1, (u, t) => {
        const r = radius + step * (j + t)
        return [
          [r * Math.cos(u * Math.PI), spring + r * Math.sin(u * Math.PI), face],
          t / 12,
          (u * (58 + j * 4)) / 18,
          '#ffffff',
          1.14,
        ]
      })
      for (const q of sides) {
        const x = q * (radius + step * j)
        plane(faces, x, face, x + q * step, face, footingTop, spring)
        plane(footing, x, face, x + q * step, face, base, footingTop)
      }
    }
    // The brick battlements wrap round the platform and drop to a lower wing.
    const merlons = (x0: number, z0: number, x1: number, z1: number, top: number, n: number) => {
      const dx = x1 - x0,
        dz = z1 - z0,
        trim = dx ? 0 : 0.335
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1)
        const x = x0 + u * dx,
          z = z0 + u * dz
        const w = trim ? trim : (Math.abs(dx) / (n - 1)) * 0.74,
          d = trim ? (Math.abs(dz) / (n - 1)) * 0.72 : 0.335
        for (const k of sides) {
          plane(faces, x - w / 2, z + (k * d) / 2, x + w / 2, z + (k * d) / 2, top, top + 0.56)
          plane(faces, x + (k * w) / 2, z - d / 2, x + (k * w) / 2, z + d / 2, top, top + 0.56)
        }
        b.box(x, top + 0.55, z, w + 0.01, 0.037, d + 0.01, '#797877')
      }
    }
    merlons(-8.12, z - s * 0.1675, 8.12, z - s * 0.1675, ledge, 12)
    merlons(s * (edge - 0.1675), ctr - 1.63, s * (edge - 0.1675), ctr + 1.63, ledge, 3)
    for (const q of sides) merlons(q * 9.35, ctr + s * 1.51, q * 11.91, ctr + s * 1.51, ledge - 1.26, 3)
    merlons(s * 12.18, ctr - 0.34, s * 12.18, ctr + 0.34, ledge - 1.26, 2)
    b.box((s * (12.35 + edge)) / 2, ledge - 1.31, ctr, 12.35 - edge, 0.1, 3.36, '#82817e')
    for (let i = 0; i < 12; i++) {
      const x = -8.12 + (i * 16.24) / 11
      b.box(x, 8.04, z - s * 0.173, 0.18, 0.28, 0.17, '#242323')
      b.box(x, 8.07, z - s * 0.074, 0.134, 0.103, 0.084, light, 0.29 * s)
    }
  }
  b.box(0, ledge - 0.05, ctr, edge * 2, 0.1, depth * 2, '#8a8179')
  passage.strip(56, 10, (u, t) => {
    const x = radius * Math.cos(u * Math.PI),
      y = spring + radius * Math.sin(u * Math.PI)
    return [
      [x, y, ctr + (2 * t - 1) * (depth + 0.043)],
      (t * 2 * (depth + 0.043)) / 4.32,
      (u * 56) / 18,
      '#ffffff',
      0.32 + 0.62 * Math.abs(2 * t - 1) ** 2,
    ]
  })
  const granite = dressedStone(true),
    brick = dressedStone(false)
  const finish = (p: Panels, map: T.Texture, project = false) => {
    const mat = new T.MeshStandardMaterial({
      map,
      side: T.DoubleSide,
      roughness: 0.92,
      bumpMap: map,
      bumpScale: 0.025,
      vertexColors: true,
    })
    if (project) {
      mat.emissiveMap = illumination()
      mat.emissive.set('#d9b384')
      mat.emissiveIntensity = 0.048
      night.push(mat)
    }
    b.add(p.mesh(), 0, 0, 0, 1, 1, 1, mat)
  }
  finish(footing, granite)
  finish(faces, brick, true)
  finish(passage, brick)
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      b.box(s * 2.425, 1.33, ctr + j * 1.1, 0.108, 0.083, 0.212, '#242225')
      b.box(s * 2.37, 1.332, ctr + j * 1.1, 0.021, 0.048, 0.164, light)
    }
  }
}

function gateTablet(b: Batch) {
  const map = canvas(768, 352, (g) => {
    const rand = rng(174)
    g.fillStyle = '#cb916c'
    g.fillRect(0, 0, 768, 352)
    for (let j = 0; j < 4500; j++) {
      g.fillStyle = rand() > 0.5 ? '#f5ead11b' : '#55331f12'
      g.fillRect(rand() * 768, rand() * 352, rand() * 13, rand() * 5)
    }
    g.strokeStyle = '#824d36'
    g.lineWidth = 4
    g.strokeRect(8, 8, 752, 336)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 227px "STKaiti","KaiTi","FangSong",serif'
    Array.from('門瀾觀').forEach((c, j) => {
      const x = 137 + 247 * j
      g.fillStyle = '#f2c385'
      g.fillText(c, x + 2, 188, 212)
      g.fillStyle = '#281f20'
      g.fillText(c, x, 184, 212)
    })
  })
  const tablet = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.029,
    emissive: '#975522',
    emissiveMap: map,
  })
  night.push(tablet)
  for (const s of sides) {
    const z = ctr + depth * s
    b.box(0, 6.46, z, 3.11, 1.475, 0.093, '#876449')
    b.box(0, 6.46, z + s * 0.039, 3.055, 1.425, 0.128, '#dbac80')
    b.panel(0, 6.46, z + s * 0.106, 2.935, 1.3, tablet, s > 0 ? 0 : Math.PI)
  }
}

// Each successive tier projects beyond the column grid. Stretchers and arms
// sit below the purlins, with smaller intercolumnar bracket sets.
function timberwork(b: Batch, upper: boolean, plaster: T.Material) {
  const width = upper ? 5.68 : 6.94,
    reach = upper ? 1.81 : 2.37
  const y = upper ? 10.74 : ledge,
    top = upper ? 13.67 : 10.63
  const marks = [-1, -0.72, -0.265, 0.265, 0.72, 1]
  if (!upper) {
    b.box(0, 8.37, ctr, 10.67, 2.18, 2.41, dark)
    for (const s of sides)
      for (let j = -20; j <= 20; j++) {
        b.box(0.253 * j, 8.49, ctr + s * 1.224, 0.044, 2.13, 0.103, j % 4 ? red : plum)
      }
  }
  const py = upper ? 10.64 : top - 1.34
  b.box(
    0,
    (py + top) / 2,
    ctr,
    2 * width - 0.075,
    top - py,
    2 * reach - 0.087,
    plaster,
    0,
    0,
    0,
    '#ecd4b3',
  )
  for (let k = 0; k < 4; k++) {
    const s = k % 2 === 0 ? 1 : -1
    const short = k > 1,
      w = short ? reach : width,
      r = short ? width : reach
    const at = (u: number, v: number): [number, number] =>
      short ? [s * (r + v), ctr + u] : [u, ctr + s * (r + v)]
    const beam = (u: number, h: number, v: number, a: number, c: number, d: number, col: string) => {
      const [x, z] = at(u, v)
      b.box(x, h, z, short ? d : a, c, short ? a : d, col)
    }
    beam(0, top - 1.42, 0, w * 2 + 0.18, 0.405, 0.234, '#743726')
    beam(0, top - 1.225, 0, w * 2 + 0.19, 0.048, 0.251, '#a8613e')
    beam(0, top - 0.68, 0, w * 2 + 0.41, 0.185, 0.315, plum)
    beam(0, top - 0.46, 0.355, w * 2 + 0.82, 0.129, 0.159, red)
    beam(0, top - 0.32, 0.857, w * 2 + 1.44, 0.154, 0.218, '#8b432b')
    beam(0, top - 0.29, 0.972, w * 2 + 1.41, 0.035, 0.043, '#c98353')
    const posts = short ? [-1, 0, 1] : marks
    function brackets(u: number, small: boolean) {
      const k = small ? 0.68 : 1
      for (let j = 0; j < 3; j++) {
        const v = j * 0.281 * k,
          h = top - 0.808 + j * 0.203 + (1 - k) * 0.54
        beam(u, h, v, (0.41 + j * 0.32) * k, 0.141, 0.288, plum)
        beam(u, h + 0.064, v + 0.14 * k, 0.151 * k, 0.146, 0.694 * k, '#8a412b')
        for (const q of sides)
          beam(u + q * (0.137 + j * 0.16) * k, h + 0.092, v, 0.146 * k, 0.094, 0.316, '#aa623a')
      }
    }
    for (let j = 0; j < posts.length; j++) {
      const u = w * posts[j]
      if (!short || j === 1) {
        const [x, z] = at(u, 0)
        b.pole(x, (top + y) / 2, z, upper ? 0.294 : 0.349, top - y, red)
        b.pole(x, y + 0.192, z, 0.401, 0.384, plum)
        b.pole(x, top - 0.892, z, 0.397, 0.105, '#a25932')
      }
      brackets(u, false)
      if (j > 0) brackets((u + w * posts[j - 1]) / 2, true)
    }
  }
}

function roofscape(b: Batch) {
  const tiles = new Panels()
  for (const upper of [false, true]) {
    const w = upper ? 7.35 : 8.86,
      d = upper ? 3.62 : 4.23
    const eave = upper ? 13.67 : 10.63,
      height = upper ? 1.82 : 1.04
    const shoulder = upper ? 0.425 : 0.36,
      inward = upper ? 5.0 : 5.31
    const hip = upper ? 5.44 : 6.15
    const pos = (k: number, u: number, v: number): P => {
      const t = k > 1 ? v * (1 - shoulder) + shoulder : v
      const s = k % 2 === 0 ? 1 : -1
      const length =
        t < shoulder
          ? hip + (inward - hip) * (1 - t / shoulder)
          : hip + ((w - hip) * (t - shoulder)) / (1 - shoulder)
      const x = k > 1 ? s * length : u * length,
        z = k > 1 ? d * t * u : s * d * t
      const lift = (Math.abs(x) / w) ** 7 * (Math.abs(z) / d) ** 1.6 * (upper ? 0.67 : 0.55)
      const rise = height * (1 - t) ** 1.77
      return [x, eave + rise + lift, ctr + z]
    }
    for (let k = 0; k < 4; k++) {
      const side = k > 1,
        units = Math.round((2 * (side ? d : w)) / 0.203)
      const start = !upper && !side ? shoulder : 0
      const point = (u: number, t: number) => pos(k, 2 * u - 1, t * (1 - start) + start)
      // Rounded cap tiles catch oblique light along the hip and gable.
      tiles.strip(units * 3, upper ? 10 : 7, (u, t) => {
        const p = point(u, t)
        const wave = (1 + Math.cos(u * units * Math.PI * 2)) * 0.5
        p[1] += wave * 0.047
        return [p, u * units, t * 13, '#ffffff', 0.68 + wave * 0.42]
      })
      // The fascia is curved with the same function as the tile bed.
      for (let j = 0; j < 2; j++)
        tiles.strip(36, 1, (u, t) => {
          const p = point(u, 1)
          p[1] -= 0.126 * (t + j)
          return [p, u * units, t, j ? '#d08b6e' : '#eceae4']
        })
      tiles.strip(34, 4, (u, t) => {
        const p = point(u, t)
        p[1] -= 0.244
        return [p, u * units, 0.44, '#844732']
      })
      for (let j = 0; j <= units; j++) {
        const [x, y, z] = point(j / units, 1)
        const s = k % 2 === 0 ? 1 : -1
        // The eight-sided end disks belong to the roof mesh itself,
        // avoiding a cylinder and separate ornamental stud at every tile.
        tiles.strip(8, 1, (u, t) => {
          const angle = u * 2 * Math.PI,
            dx = 0.061 * t * Math.cos(angle),
            dy = 0.061 * t * Math.sin(angle)
          const finish = s * (0.034 - 0.031 * t)
          return [
            [x + (side ? finish : dx), y - 0.022 + dy, z + (side ? dx : finish)],
            u * 2,
            0.47,
            'white',
            0.32 + 2.45 * t,
          ]
        })
        const near = point(j / units, 0.68)
        rail(b, [near[0], near[1] - 0.264, near[2]], [x, y - 0.237, z], 0.092, '#7e402d', 0.104)
      }
      if (!side)
        for (const u of [-1, 1]) {
          for (let j = 0; j < 12; j++) {
            const a = pos(k, u, shoulder + ((1 - shoulder) * j) / 12),
              c = pos(k, u, shoulder + ((1 - shoulder) * (j + 1)) / 12)
            for (let i = 0; i < 2; i++) {
              a[1] += 0.089 + i * 0.057
              c[1] += 0.089 + i * 0.057
              rail(b, a, c, i ? 0.115 : 0.211, i ? '#777572' : cap, 0.148)
            }
          }
          const q = pos(k, u, 1)
          b.sphere(q[0], q[1] + 0.399, q[2], 0.12, 0.315, 0.132, cap)
          if (upper) {
            const a = pos(k, u, 0),
              c = pos(k, u, shoulder)
            tiles.strip(1, 1, (v, t) => {
              const x = a[0] + v * (c[0] - a[0]),
                z = a[2] + v * (c[2] - a[2])
              return [[x, c[1] - 0.21 + (1 - v) * t * (a[1] - c[1]), z], v * 6, t, '#844732']
            })
            rail(b, a, c, 0.203, cap, 0.25)
          }
        }
    }
    if (upper) {
      const y = eave + height
      for (let i = 0; i < 5; i++)
        b.box(0, y + i * 0.122, ctr, 10.22 + i * 0.042, 0.144, 0.4 - i * 0.04, i % 2 ? cap : '#4f5256')
      for (const s of sides) {
        // Scroll-shaped ridge finials, turned inward above the raised end block.
        b.box(5.077 * s, y + 0.34, ctr, 0.532, 0.856, 0.422, '#4a4846')
        b.box(5.101 * s, y + 0.78, ctr, 0.637, 0.115, 0.449, '#6b645c')
        for (let j = 0; j < 9; j++) {
          const scroll = (i: number): P => [
            s * (4.748 + 0.333 * Math.cos(i * 0.447)),
            y + 0.67 + 0.614 * Math.sin(i * 0.447),
            ctr,
          ]
          rail(b, scroll(j), scroll(j + 1), 0.201, '#525253', 0.126)
        }
        b.sphere(s * 4.77, y + 1.077, ctr, 0.49, 0.46, 0.344, cap)
        b.pole(s * 5.197, y + 0.929, ctr, 0.13, 0.317, cap)
      }
    }
  }
  const map = canvas(64, 128, (g) => {
    g.fillStyle = '#484e55'
    g.fillRect(0, 0, 64, 128)
    g.fillStyle = '#232b33'
    g.fillRect(0, 0, 64, 9)
    g.fillStyle = '#707679'
    g.fillRect(0, 10, 64, 6)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const m = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.61,
    emissiveMap: map,
    emissive: '#205298',
  })
  night.push(m)
  b.add(tiles.mesh(), 0, 0, 0, 1, 1, 1, m)
}

export function guanlan(b: Batch) {
  curtain(b)
  gateTablet(b)
  const plaster = wall.clone()
  plaster.emissive.set('#966034')
  night.push(plaster)
  timberwork(b, false, plaster)
  timberwork(b, true, plaster)
  roofscape(b)
}
