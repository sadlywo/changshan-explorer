import * as T from 'three'
import { canvas, leaves, light, rng, wall } from '../world/materials'
import type { Batch } from '../world/batch'
import type { Landmark, LocalBox } from './landmarkShapes'
import { ground, planting } from './baimaGround'
import { grove, trees } from './baimaTrees'
import { shadeBench } from './baimaLife'

const lampX = 7.79,
  lampZ = 7.011,
  benchX = 5.144,
  benchZ = -6.476
const boxes: LocalBox[] = trees.map(([x, z, h]) => [x, z, 0.52, 0.52, h])
for (const s of [-1, 1]) {
  for (const j of [-1, 1]) {
    boxes.push([s * 6.624, j * 12.32, 6.071, 1.395, 0.71])
    boxes.push([lampX * s, j * lampZ, 0.28, 0.28, 5.81])
  }
  boxes.push([s * benchX, benchZ, 2.184, 0.762, 1.02], [s * 11.512, 14.901, 13.433, 0.102, 0.838])
  boxes.push([s * 8.1, -14.94, 10.34, 0.326, 2.22])
}
boxes.push([5.136, -5.979, 1.282, 0.557, 1.62])

function lightPost(b: Batch, x: number, z: number) {
  const iron = '#434745'
  b.ao(x, z, 1.343, 1.343, 0.157)
  b.box(x, 0.224, z, 0.357, 0.171, 0.355, '#b6afa3')
  b.box(x, 0.338, z, 0.299, 0.068, 0.299, iron)
  b.pole(x, 2.898, z, 0.134, 5.12, iron)
  b.pole(x, 0.957, z, 0.208, 1.261, '#515853')
  for (const [y, w] of [
    [0.444, 0.245],
    [1.557, 0.221],
    [5.257, 0.169],
  ])
    b.pole(x, y, z, w, 0.104, iron)
  b.box(x, 5.412, z, 1.087, 0.078, 0.11, iron)
  for (const s of [-1, 1]) {
    const u = x + s * 0.364
    b.box(u, 5.632, z, 0.409, 0.438, 0.139, iron, 0.593)
    for (const side of [-1, 1]) {
      b.box(u + side * 0.226, 5.554, z, 0.029, 0.289, 0.048, iron)
      b.pole(u + side * 0.226, 5.641, z, 0.065, 0.077, '#717572', 0, Math.PI / 2)
    }
    b.box(u, 5.585, z + 0.064, 0.357, 0.331, 0.034, light, 0.593)
    for (let j = -2; j <= 2; j++)
      b.box(u, 5.675 + j * 0.039, z - 0.082 + j * 0.026, 0.37, 0.012, 0.046, '#323634', 0.593)
  }
}

function seat(b: Batch, x: number) {
  const z = benchZ
  b.ao(x, z, 3.19, 1.41, 0.158)
  const metal = '#35453e'
  for (let i = 0; i < 5; i++)
    b.box(x, 0.559, z + (2 - i) * 0.115, 2.062, 0.066, 0.104, i % 2 ? '#9c623c' : '#a66e44')
  for (let i = 0; i < 3; i++)
    b.box(
      x,
      0.731 + i * 0.124,
      z - 0.32 - 0.021 * i,
      2.062,
      0.105,
      0.065,
      i % 2 ? '#995732' : '#a3653b',
      -0.168,
    )
  for (const s of [-1, 1]) {
    const u = x + s * 0.765
    for (const t of [-1, 1]) {
      b.box(u, 0.342, z + 0.201 * t, 0.073, 0.391, 0.062, metal, t * -0.128)
      b.box(u, 0.167, z + 0.217 * t, 0.135, 0.041, 0.106, metal)
    }
    b.box(u, 0.511, z, 0.081, 0.063, 0.672, metal)
    b.box(u, 0.767, z - 0.375, 0.066, 0.561, 0.044, metal, -0.162)
    for (let i = 0; i < 3; i++)
      b.pole(u, 0.731 + i * 0.124, z - 0.289 - i * 0.021, 0.019, 0.017, '#6b6555', Math.PI / 2 - 0.167)
    b.box(x + s * 0.999, 0.665, z + 0.201, 0.044, 0.226, 0.04, metal)
    b.box(x + s * 0.999, 0.773, z - 0.021, 0.064, 0.047, 0.553, metal)
  }
}

const poster = new T.MeshStandardMaterial({
  map: canvas(896, 320, (g) => {
    const r = rng(9382)
    g.fillStyle = '#efe6d5'
    g.fillRect(0, 0, 896, 320)
    g.fillStyle = '#a33429'
    g.fillRect(0, 0, 896, 77)
    g.fillStyle = '#fff1c6'
    g.font = 'bold 52px KaiTi,"Microsoft YaHei",sans-serif'
    g.textAlign = 'center'
    g.fillText('白马公园  ·  邻里小报', 448, 57)
    for (const [i, title] of ['晨练', '散步', '纳凉'].entries()) {
      const x = i * 293 + 15
      g.strokeStyle = '#beaa85'
      g.strokeRect(x, 90, 275, 213)
      g.font = 'bold 38px KaiTi,"Microsoft YaHei",sans-serif'
      g.fillStyle = '#983825'
      g.fillText(title, x + 137, 138)
      for (let y = 0; y < 3; y++) {
        g.fillStyle = ['#b8c8a6', '#749684', '#406459'][y]
        g.beginPath()
        g.moveTo(x + 12, 290)
        for (let j = 0; j <= 25; j++)
          g.lineTo(x + 12 + j * 10, 204 + 28 * y + 15 * Math.sin(j * 0.21 + i * 2 + y) + r() * 13)
        g.lineTo(x + 262, 290)
        g.fill()
      }
    }
  }),
  roughness: 0.89,
})

// The photo shows white perimeter walls with dark copings and a red community display.
// Both the position and the content of the noticeboard are scenic interpretations.
function rear(b: Batch, s: number) {
  const x = 8.1 * s,
    z = -14.94
  b.box(x, 1.132, z, 10.34, 2.021, 0.213, wall)
  b.box(x, 0.372, z, 10.35, 0.452, 0.243, '#8d8981')
  b.box(x, 2.172, z, 10.387, 0.073, 0.423, '#464543')
  for (let j = -2; j <= 2; j++) {
    const u = x + 2.522 * j
    b.box(u, 1.201, z, 0.239, 2.132, 0.312, '#e4ddcb')
    b.box(u, 2.291, z, 0.34, 0.068, 0.387, '#595c55')
    if (j < 2) b.box(u + 1.26, 2.238, z, 2.34, 0.064, 0.244, '#656860')
  }
  if (s > 0) {
    b.box(x, 1.349, z + 0.183, 4.72, 1.612, 0.12, '#923123')
    b.panel(x, 1.329, z + 0.247, 4.51, 1.511, poster)
    b.box(x, 2.186, z + 0.143, 4.93, 0.096, 0.512, '#6c231d')
  }
  for (let j = 0; j < 33; j++) {
    const u = s * (3.35 + j * 0.299)
    b.panel(u, 0.459, z + 0.667, 1.019, 0.838, leaves, j * 2.321, 0.396, j % 4 ? '#546d37' : '#697b44')
    b.panel(
      u,
      0.627,
      z + 0.613,
      1.16,
      0.833,
      leaves,
      0.16 * Math.cos(j),
      0.821,
      j % 3 ? '#6d803d' : '#8e974d',
    )
  }
}
function railings(b: Batch, s: number) {
  const metal = '#2b4e3b'
  for (const y of [0.297, 0.694]) b.box(s * 11.512, y, 14.901, 13.433, 0.042, 0.048, metal)
  for (let j = 0; j <= 72; j++) {
    const x = s * (4.795 + (j * 13.43) / 72)
    if (j % 9 === 0) {
      b.box(x, 0.52, 14.901, 0.082, 0.781, 0.083, metal)
      b.box(x, 0.925, 14.901, 0.115, 0.041, 0.117, '#36604b')
      b.box(x, 0.224, 14.901, 0.163, 0.166, 0.167, '#959288')
    } else b.pole(x, 0.51, 14.901, 0.027, 0.549 + 0.077 * Math.cos(j * 0.696), metal)
  }
}
export const park: Landmark = {
  w: 40,
  d: 32,
  h: 9,
  boxes,
  build(b) {
    ground(b)
    grove(b)
    for (const s of [-1, 1]) {
      planting(b, s)
      seat(b, benchX * s)
      rear(b, s)
      railings(b, s)
      for (const j of [-1, 1]) lightPost(b, s * lampX, j * lampZ)
    }
    shadeBench(b, benchX, benchZ)
  },
}
