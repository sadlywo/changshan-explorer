import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light } from '../world/materials'
import { surface, rail, skin, type Landmark, type LocalBox } from './landmarkShapes'
import { limestone, nameBoard, paving, tile } from './tashanMaterials'

const grey = '#66665e',
  metal = '#5c594b',
  battens = '#6f736e',
  lip = '#a39882',
  ash = '#42464a'
const pi = Math.PI
const letters = nameBoard('塔山公园', true),
  floor = paving()
const boxes: LocalBox[] = []
for (const s of [-1, 1]) {
  boxes.push(
    [s * 2.8, 0, 0.794, 1.87, 8.26],
    [s * 6.14, 0, 0.802, 1.86, 6.62],
    [s * 7.7, 0, 2.6, 0.5, 3.05],
  )
}

function frieze(b: Batch, x: number, h: number, inner: boolean) {
  // A rectangular granite plinth, tall post and curved cheek stones pointing along the path.
  b.ao(x, 0, 2.23, 3.19, 0.152)
  b.box(x, 0.361, 0, 0.79, 0.516, 1.85, limestone, 0, 0, 0, '#c7c4b9')
  b.box(x, 0.635, 0, 0.793, 0.044, 1.862, lip)
  b.box(x, 0.685, 0, 0.618, 0.058, 1.77, '#96917f')
  b.box(x, h / 2 + 0.25, 0, 0.479, h - 0.55, 0.586, limestone)
  for (const side of [-1, 1]) {
    const face = side * 0.291
    b.box(x, h / 2 + 0.432, face, 0.404, h - 1.23, 0.035, limestone)
    b.box(x + side * 0.23, h / 2 + 0.432, 0, 0.039, h - 1.23, 0.52, limestone, 0, 0, 0, '#e2dfd8')
    const at = (t: number) =>
      0.304 + 0.525 * (1 - (3 * t * t - 2 * t * t * t)) + 0.033 * Math.cos(4 * pi * t)
    const cheek = surface('tashan-gate-cheek-' + side, 3, 18, (u, t) => [
      (u - 0.5) * 0.295,
      1.514 * t,
      side * at(t),
    ])
    const edge = surface('tashan-gate-cheek-edge-' + side, 2, 18, (u, t) => [
      0,
      1.514 * t,
      side * (0.184 + u * (at(t) - 0.184)),
    ])
    skin(b, cheek, [x, 0.663, 0], [1, 1, 1], '#a7a38d')
    for (const s of [-1, 1]) {
      skin(b, edge, [x + s * 0.145, 0.663, 0], [1, 1, 1], '#bfb7a1')
      // shallow raised volutes on the cheeks, visible from inside the gate
      for (let j = 0; j < 13; j++) {
        const scroll = (n: number): [number, number, number] => {
          const a = (pi * 2.41 * n) / 13,
            r = 0.039 + n * 0.0098
          return [x + s * 0.152, 1.062 + Math.cos(a) * r * 1.43, side * (0.49 + Math.sin(a) * r)]
        }
        rail(b, scroll(j), scroll(j + 1), 0.018, '#9a927d')
      }
    }
    b.box(x, 1.98, side * 0.312, 0.265, 0.268, 0.062, limestone, 0, 0, 0, '#a49b82')
  }
  b.box(x, h - 0.681, 0, 0.522, 0.062, 0.627, grey)
  b.box(x, h - 0.326, 0, 0.511, 0.644, 0.606, limestone)
  b.box(x, h - 0.021, 0, 0.524, 0.056, 0.621, '#c4bcac')
  // Slender lightning tape immediately along the edge of each outer post.
  if (!inner) b.box(x + 0.245, 3.224, 0.142, 0.017, 5.5, 0.027, grey)
  else {
    for (const s of [-1, 1]) {
      b.box(x + s * 0.199, 4.677, 0.312, 0.012, 5.789, 0.012, '#9e998b')
      rail(b, [x + s * 0.199, 1.782, 0.312], [x + s * 0.127, 1.671, 0.312], 0.012, '#9e998b')
    }
  }
}

function gable(
  b: Batch,
  k: string,
  x: number,
  ridge: number,
  width: number,
  reach: number,
  lift: number,
  wall = false,
) {
  const waveCount = Math.round(width / (wall ? 0.145 : 0.189)),
    slope = Math.atan2(lift, reach)
  const wave = (t: number) => 0.041 * (0.5 - 0.5 * Math.cos(t * 2 * pi * waveCount))
  const length = Math.hypot(reach, lift)
  const cover = surface('tashan-slate-' + k, waveCount * 6, 5, (u, t) => [
    width * (0.5 - u),
    wave(u) - lift * t,
    reach * t,
  ])
  const uv = cover.getAttribute('uv')
  if (uv.getX(waveCount * 6) === 1) {
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * waveCount) / 4, 1 - uv.getY(i) * (wall ? 0.44 : 1))
  }
  for (const side of [-1, 1]) {
    b.add(cover, x, ridge, 0, 1, 1, 1, tile, 0, side === 1 ? 0 : pi)
    b.box(
      x,
      ridge - lift * 0.5 - 0.067,
      side * (reach * 0.5 - 0.036),
      width - 0.012,
      0.116,
      length - 0.065,
      grey,
      side * slope,
    )
    b.box(x, ridge - lift - 0.052, side * (reach - 0.064), width, 0.094, 0.105, wall ? ash : lip)
    for (let i = 0; i < waveCount; i++) {
      const u = x + width * ((i + 0.5) / waveCount - 0.5)
      b.pole(u, ridge - lift - 0.006, side * (reach - 0.026), wall ? 0.075 : 0.084, 0.084, ash, pi / 2)
      b.pole(
        u,
        ridge - lift - 0.006,
        side * (reach + 0.019),
        wall ? 0.038 : 0.057,
        0.012,
        battens,
        pi / 2,
      )
    }
    if (wall) continue
    for (const s of [-1, 1]) {
      b.box(
        x + s * (width / 2 - 0.066),
        ridge - lift * 0.5 - 0.061,
        side * reach * 0.5,
        0.14,
        0.19,
        length + 0.09,
        limestone,
        side * slope,
      )
    }
    b.box(x, ridge - lift - 0.17, side * (reach - 0.145), width - 0.08, 0.164, 0.183, limestone)
    b.box(x, ridge - lift - 0.276, side * (reach - 0.155), width - 0.21, 0.053, 0.161, lip)
    b.box(x, ridge - lift - 0.132, side * (reach - 0.346), width - 0.26, 0.041, 0.065, light)
    // Short, straight inward-flaring ridge fins distinguish the 2015 gateway.
    b.box(
      x + side * (width * 0.5 - 0.007),
      ridge + 0.093,
      0,
      0.573,
      0.093,
      0.238,
      battens,
      0,
      0,
      side * 0.436,
    )
  }
  b.box(x, ridge + 0.047, 0, width + 0.058, 0.112, 0.158, ash)
  b.box(x, ridge + 0.107, 0, width + 0.085, 0.039, 0.178, battens)
  if (!wall) {
    b.box(x, ridge - lift - 0.209, 0, width - 0.09, 0.188, reach * 1.789, '#726957')
    for (let j = 0; j < 11; j++)
      b.box(x + width * (j - 5) * 0.086, ridge - lift - 0.305, 0, 0.027, 0.035, reach * 1.69, '#645e55')
    for (const s of [-1, 1])
      b.box(x, ridge - lift - 0.318, s * reach * 0.759, width * 0.91, 0.042, 0.054, '#988a7c')
    for (const side of [-1, 1]) {
      const u = x + side * width * 0.397
      b.box(u, ridge - lift - 0.243, 0, 0.28, 0.31, reach * 1.879, limestone)
      for (const s of [-1, 1]) {
        for (const [j, size] of [
          [0, 0.304],
          [1, 0.235],
          [2, 0.136],
        ]) {
          b.box(
            u,
            ridge - lift - 0.47 - j * 0.196,
            s * reach * 0.563,
            size,
            0.221,
            size + 0.049,
            limestone,
          )
        }
        b.pole(u, ridge - lift - 0.987, s * reach * 0.563, 0.029, 0.155, metal)
        b.sphere(u, ridge - lift - 1.067, s * reach * 0.563, 0.069, 0.073, 0.069, metal)
      }
    }
  }
}

function mast(b: Batch) {
  const cloth = canvas(768, 512, (g) => {
    g.fillStyle = '#de251c'
    g.fillRect(0, 0, 768, 512)
    g.scale(25.6, 25.6)
    g.fillStyle = '#ffde00'
    for (const [x, y, r] of [
      [5, 5, 3],
      [10, 2, 1],
      [12, 4, 1],
      [12, 7, 1],
      [10, 9, 1],
    ]) {
      const rotation = x === 5 ? -pi / 2 : Math.atan2(5 - y, 5 - x)
      g.beginPath()
      for (let j = 0; j < 10; j++) {
        const a = rotation + (j * pi) / 5,
          R = j % 2 ? r * 0.381966 : r
        g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R)
      }
      g.closePath()
      g.fill()
    }
  })
  const red = new T.MeshStandardMaterial({ map: cloth, roughness: 0.82, side: T.DoubleSide })
  const drape = surface('tashan-drape', 24, 14, (u, v) => [
    0.021 + u * (1.25 + 0.183 * v) + Math.sin(9 * u + v) * 0.046 * u,
    (v - 1) * 1.15 - 0.812 * Math.sin(u * 1.43) - u * 0.17 + 0.095 * u * Math.cos(8 * u + v * 1.8),
    Math.sin(11 * u - 1.52 * v) * u * 0.16 - 0.604 * u + 0.15 * Math.sin(5.7 * u) * u,
  ])
  b.pole(0, 8.37, 0, 0.054, 3.19, '#a2a296')
  b.pole(0, 7.258, 0, 0.104, 0.46, '#676b65')
  b.sphere(0, 9.977, 0, 0.096, 0.11, 0.096, '#bb9c67')
  b.add(drape, 0, 9.861, 0, 1, 1, 1, red, 0, 0.433)
}

export const tashanGate: Landmark = {
  w: 18,
  d: 6,
  h: 10.04,
  boxes,
  build(b) {
    b.ground(0, 0.142, 0, 18, 6, floor)
    for (const side of [-1, 1]) {
      const x = side * 7.71
      b.box(x, 1.44, 0, 2.58, 2.635, 0.399, limestone)
      b.box(x, 0.284, 0, 2.604, 0.297, 0.5, '#565c60')
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++) {
          b.box(
            x + (i - 2) * 0.51,
            0.212 + j * 0.14,
            0,
            0.498,
            0.135,
            0.508,
            ['#626866', '#7c817e', '#676b70'][(i + j) % 3],
          )
        }
      b.box(x, 2.76, 0, 2.595, 0.161, 0.526, '#65625c')
      gable(b, 'wall', x, 3.071, 2.59, 0.331, 0.186, true)
      frieze(b, side * 6.14, 6.62, false)
      frieze(b, side * 2.8, 8.26, true)
      const wing = side * 4.47
      b.box(wing, 5.24, 0, 3.09, 0.52, 0.532, limestone)
      b.box(wing, 4.918, 0, 3.06, 0.132, 0.301, lip)
      gable(b, 'wing', wing, 5.774, 2.87, 0.837, 0.635)
      b.pole(wing, 4.609, 0, 0.025, 0.592, metal)
      b.pole(wing, 4.331, 0, 0.128, 0.156, metal)
      b.pole(wing, 4.241, 0, 0.289, 0.058, ash)
      b.sphere(wing, 4.181, 0, 0.19, 0.128, 0.194, light)
    }
    b.box(0, 6.29, 0, 5.59, 0.571, 0.59, limestone)
    b.box(0, 5.627, 0, 3.583, 1.101, 0.26, '#635449')
    for (const side of [-1, 1]) {
      b.panel(0, 5.627, side * 0.138, 3.449, 0.979, letters, side > 0 ? 0 : pi)
      for (const s of [-1, 1]) b.box(0, 5.627 + s * 0.511, side * 0.141, 3.528, 0.047, 0.054, lip)
    }
    gable(b, 'centre', 0, 7.026, 4.621, 1.116, 0.791)
    mast(b)
  },
}
