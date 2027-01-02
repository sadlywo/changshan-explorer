import { mallLights } from './mallFloor'
import { eastLights } from './eastFloor'
import * as T from 'three'
import { departmentLayout } from './departmentFloor'
import { local, type Network } from './network'
// Pool a pair of task lights for the nearby interior, independent of how
// many shop shells are loaded. Coordinates are fixed to beams and counters.
export function interiorLights(town: T.Group, net: Network) {
  const lamps: { x: number; y: number; z: number; power: number; radius: number }[] = []
  const add = (
    o: { x: number; z: number; a: number },
    u: number,
    y: number,
    v: number,
    power = 14,
    radius = 5.6,
  ) => {
    lamps.push({ ...local(o.x, o.z, o.a, u, v), y, power, radius })
  }
  for (const [l, slot] of net.shopRooms) {
    const [x, z, a, w, d] = l,
      o = { x, z, a }
    const upper = slot === 8 && departmentLayout(w, d, l[5])
    if (upper) {
      for (const u of [-5.72, -1.96, 2.05, 5.47]) add(o, u, upper.top + 2.17, -4.05, 10.2, 5.3)
      add(o, upper.side + 1.18, 4.77, 0.47, 9)
    }
    for (const s of [-1, 1])
      add(o, s * w * 0.207, slot === -29 ? 2.24 : 2.72, d * 0.06, slot === -29 ? 5.6 : 12)
  }
  const { beimen, station, mall, post, heritage } = net.sites
  const { sedan, dechuan } = net.sites
  const { library, citrus, academy } = net.sites
  if (academy) {
    for (const x of [-4.93, 0, 4.93]) add(academy, x, net.elevation('academy') + 3.47, -3.8, 13.9, 6.95)
    add(academy, 0, net.elevation('academy') + 3, 5.4, 6, 5.8)
  }
  if (citrus) {
    for (const x of [-5, 0, 5])
      for (const z of [-7.82, -3.54, 1.12, 4.74]) add(citrus, x, 2.39, z, 5.37, 6.6)
  }
  if (library) {
    for (const [u, t, y, power, range] of [
      [6.1, 3.35, 2.8, 6, 5.7],
      [10.76, 1.02, 3.22, 7, 6.3],
      [17.6, 1.02, 3.22, 7, 6.3],
      [22.35, 3.26, 4.89, 9, 5.4],
      [22.33, 7.85, 7.12, 9, 5.3],
      [9.16, 5.64, 7.23, 14, 6.5],
      [14.04, 5.64, 7.23, 14, 6.5],
      [18.76, 5.64, 7.23, 14, 6.5],
    ])
      add(library, (u + t) * Math.SQRT1_2, y, (u - t) * Math.SQRT1_2 - 7, power, range)
    add(library, 1.75, 2.77, -5.5, 6.4, 7)
    for (const v of [-10, -14]) add(library, 0, 2.77, v, 6.4, 7)
    for (const [u, t] of [
      [8, 4],
      [14, 3],
      [19, 3],
      [13, 7],
      [19, 7],
    ])
      add(library, -(u + t) * Math.SQRT1_2, 2.91, (u - t) * Math.SQRT1_2 - 7, 7.18, 6.7)
  }
  if (sedan) {
    for (const k of [-1, 1]) {
      add(sedan, k * 2.537, 2.866, -2.874, 14, 6.337)
      add(sedan, k * 1.752, 2.764, 3.483, 5.4)
      add(sedan, -12.37 + k * 2.37, 2.429, -1.18, 13.62, 6.7)
      add(sedan, 12.13 + k * 2.63, 2.832, 1.385, 10.45, 6.75)
    }
    add(sedan, 13.131, 2.868, -3.812, 11.5, 6.633)
  }
  if (dechuan) {
    for (const s of [-1, 1]) {
      add(dechuan, 4.54 * s, 2.496, 1.135, 12, 5.75)
      add(dechuan, 5.66 * s, 2.571, -1.542, 8, 5.03)
    }
    add(dechuan, 0, 2.626, -9.93, 10, 5.1)
  }
  if (heritage) {
    add(heritage, 7.26, 2.17, 3.429, 8, 5.2)
    add(heritage, 8.52, 2.19, 6.82, 7, 4.92)
    add(heritage, -1.16, 2.56, -9.115, 9, 5.6)
    add(heritage, 2.435, 2.52, -9.398, 6, 4.57)
    add(heritage, -6.24, 2.27, 4.39, 5, 4.25)
    add(heritage, -0.57, 2.48, -0.513, 6, 4.8)
  }
  for (const z of [-1.42, -8.32]) {
    add(beimen, 7.02, 2.88, z, 16)
    add(beimen, 9.35, 2.72, z, 9)
  }
  add(beimen, 13.1, 3.16, -1.43, 11.5, 5.4)
  add(beimen, 17.42, 3.1, -1.77, 14, 5.9)
  add(beimen, 15.36, 2.89, 0.43, 7.3, 4.31)
  for (const key of ['steam', 'riverPot', 'laneSnack']) {
    const p = net.sites[key]
    if (!p) continue
    for (const z of [3.018, -1.698]) add(p, 0, 3.293, z, 14.406, 6.802)
    if (key === 'riverPot')
      for (const s of [-1, 1]) for (const z of [-0.275, 2.924]) add(p, s * 3.414, 2.85, z, 7.744, 5.198)
  }
  if (net.sites.ximen) {
    add(net.sites.ximen, -0.431, 2.39, 3.757, 6.3, 4.971)
    add(net.sites.ximen, -5.55, 3.172, 2.239, 13, 6.85)
    add(net.sites.ximen, -5.55, 3.163, -2.14, 15, 6.791)
  }
  if (net.sites.longmen) {
    add(net.sites.longmen, 0.123, 3.036, 2.881, 13.143, 6.485)
    add(net.sites.longmen, -0.366, 3.028, -1.53, 15.45, 6.264)
  }
  for (const [id, u, h, v, p, r] of eastLights) if (net.sites[id]) add(net.sites[id], u, h, v, p, r)
  for (const e of net.eateries)
    for (const x of [-2.42, 2.42]) {
      add(e, x, 2.98, 2.37, 11, 6.2)
      add(e, x, 2.87, -1.41, 9, 5.98)
      add(e, x, 2.73, -3.9, 6)
    }
  const inn = net.sites.aifei
  if (inn) {
    for (const u of [4, 7.76]) for (const v of [0.2, 3.4]) add(inn, u, 3.28, v, 16.9, 6.72)
    for (const u of [-3.55, 16.43, 19.28]) for (const v of [0.19, 3.68]) add(inn, u, 2.65, v, 8)
    for (const u of [-13.1, -7.72]) for (const v of [0.3, 3.88]) add(inn, u, 7.13, v, 10.8, 6.1)
    for (const u of [-14, -9, -5]) add(inn, u, 7.14, -3.26, 7.1)
    add(inn, 4.73, 3.009, 6.495, 11.4, 5.2)
    add(inn, -1.5, 5.15, -3.4, 12)
    add(inn, 3.42, 3.46, -2.7, 10)
  }
  add(beimen, -6.07, 2.9, 0, 8)
  add(beimen, -8.26, 3.08, -5.12, 18)
  add(beimen, -9.0, 3.05, -9.82, 16)
  if (post) for (const x of [2.12, 5.72]) add(post, x, 3.22, 5.08, 12)
  for (const x of [-32, -21, -11, 0, 11, 21, 32]) {
    for (const z of [-5.8, 1.66]) add(station, x, 6.88, z, 44, 9)
  }
  for (const [u, y, v, p, r] of mallLights) add(mall, u, y, v, p, r)
  add(mall, -16.28, 3.38, 3.13)
  add(mall, -16.28, 5.68, -3.96)
  for (let x = -16.28; x < 21; x += 7.8) for (const z of [-10.4, -2.02]) add(mall, x, 7.93, z, 21, 7.5)
  const hotelLights = [
    [0, 3.61, 5.34, 22, 7.5],
    [-3.09, 3.27, 2.28, 14, 6.7],
    [4.84, 3.34, 2.62, 17, 7.3],
    [0, 3.29, 9.71, 12, 6],
    [6, 2.28, -3.17, 2.38, 4.64],
    [6, 48, -3.12, 2.53, 5.17],
    [10.16, 47.7, -0.73, 5.7, 5.7],
    [11.24, 47.72, 3.18, 4.83, 4.7],
    [15.28, 47.782, 2.144, 5.9, 5.47],
    [19.278, 47.69, 2.5, 5.82, 5.21],
  ]
  const firstHotel = lamps.length
  if (mall) for (const [u, y, v, p, r] of hotelLights) add(mall, u, y, v, p, r)
  let floor = 0
  let eyeX = Infinity,
    eyeZ = Infinity
  const slots = [0, 1].map(() => {
    const bulb = new T.PointLight('#ffe3bf', 0, 6, 1.8)
    town.add(bulb)
    return bulb
  })
  return (x: number, z: number) => {
    if (floor === net.hotel.level && Math.hypot(x - eyeX, z - eyeZ) < 0.16) return
    floor = net.hotel.level
    eyeX = x
    eyeZ = z
    let chosen
    for (const bulb of slots) {
      let nearest,
        min = 81
      for (let i = 0; i < lamps.length; i++) {
        const q = lamps[i]
        if (floor ? i < firstHotel || (floor === 18) !== q.y > 40 : i >= firstHotel) continue
        if (q === chosen) continue
        const d = (x - q.x) ** 2 + (z - q.z) ** 2
        if (d < min) {
          min = d
          nearest = q
        }
      }
      chosen = nearest
      if (!nearest) {
        bulb.intensity = 0
        continue
      }
      bulb.position.set(nearest.x, nearest.y, nearest.z)
      bulb.distance = nearest.radius
      bulb.intensity = nearest.power * (1 - T.MathUtils.smoothstep(min, 31, 81))
    }
  }
}
