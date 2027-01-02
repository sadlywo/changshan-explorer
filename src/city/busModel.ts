import * as T from 'three'
import { Batch } from '../world/batch'
import { light, sign, canvas } from '../world/materials'
import { rig } from '../vehicles/person'
import { local, type Network } from './network'
import { distance, type Route } from './busRoute'
import { dwell, type Coach, type Service, type Disc } from './busService'
import { cabinDisplay, platformDisplay } from './busDisplays'
import { interchanges } from './busNotice'
import { passengerScene } from './busPassengers'
import { cabinSeats, throughSeats, handholds, openSeats } from './busSeats'
import type { Traveller } from './busTraveller'
import type { Pose } from '../save/game'
const rubber = '#182427',
  ivory = '#f3f1e4',
  steel = '#8a999b',
  saffron = '#efaa28'
const windowPane = new T.MeshStandardMaterial({
  color: '#78a6ae',
  roughness: 0.18,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  side: T.DoubleSide,
})
const brakeLamp = new T.MeshBasicMaterial({ color: 0xff3723 })
function timetable(routes: Route[], route: Route, i: number) {
  const stop = route.stops[i]
  const map = canvas(480, 752, (g) => {
    g.fillStyle = '#f8f5e8'
    g.fillRect(0, 0, 480, 752)
    g.fillStyle = route.color
    g.fillRect(0, 0, 480, 202)
    g.textBaseline = 'middle'
    const write = (text: string, x: number, y: number, size: number, color: string) => {
      g.fillStyle = color
      g.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif'
      g.fillText(text, x, y, 435)
    }
    write(route.no, 22, 61, 80, 'white')
    write('常 山 漫 游    /    公 交', 168, 59, 24, 'white')
    write(stop.name, 22, 143, 62, 'white')
    const n = route.stops.length
    for (let j = 0; j < n; j++) {
      const s = route.stops[(i + j) % n]
      const y = 258 + j * 74
      if (j < n - 1) {
        g.fillStyle = route.color
        g.fillRect(48, y + 9, 5, 59)
      }
      g.beginPath()
      g.arc(51, y, j ? 10 : 18, 0, Math.PI * 2)
      g.fillStyle = j ? route.color : '#d8793b'
      g.fill()
      write(s.name, 96, y, 36, j ? '#204548' : '#a54b23')
      const lines = interchanges(routes, route, s)
      if (lines.length) write('换 ' + lines.join(' / '), 323, y, 25, route.color)
    }
    write('环线运行     •     游戏示意线路', 29, 703, 27, '#596e70')
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 'white',
    emissiveIntensity: 0.23,
  })
}
function pole(net: Network, town: T.Group, r: Route, i: number, sim: Service) {
  const p = r.stops[i].pos,
    q = local(p.x, p.z, p.a, 1.75, -0.23)
  const b = new Batch(town)
  b.place(q.x, net.y(q.x, q.z), q.z, p.a + 0.32)
  b.ao(0, 0, 1.34, 0.89, 0.012)
  b.pole(0, 1.39, 0, 0.104, 2.78, steel)
  b.pole(0, 0.19, 0, 0.223, 0.38, r.color)
  b.pole(0, 0.433, 0, 0.122, 0.075, saffron)
  b.box(0, 1.65, 0, 1.05, 1.68, 0.115, r.color)
  b.box(0, 2.53, 0, 1.13, 0.074, 0.18, ivory)
  const m = timetable(sim.routes, r, i)
  for (const side of [-1, 1]) b.panel(0, 1.65, side * 0.061, 0.99, 1.58, m, side === 1 ? 0 : Math.PI)
  const board = platformDisplay(sim, r, r.stops[i])
  b.box(0, 2.746, 0, 1.13, 0.388, 0.174, rubber)
  b.box(0, 2.956, 0, 1.168, 0.044, 0.235, r.color)
  for (const side of [-1, 1])
    b.panel(0, 2.746, side * 0.089, 1.068, 0.346, board.material, side === 1 ? 0 : Math.PI)
  b.finish()
  return { shape: { ...q, r: 0.12 }, update: board.update }
}
// Coordinate convention: the vehicle faces +X and opens its doors on +Z.
export function busModel(route: Route, seed: number, routes: Route[] = [route]) {
  const root = new T.Group(),
    b = new Batch(root),
    color = route.color
  root.name = route.no + ' · ' + route.name
  const doorParts: T.Group[] = [],
    steps: T.Group[] = [],
    wheels: T.Group[] = []
  const seats = new T.Group()
  seats.name = '内饰及乘客'
  root.add(seats)
  const inside = new Batch(seats)
  b.ao(0, 0, 10.3, 3.9, 0.019)
  b.box(0, 0.48, 0, 7.98, 0.36, 2.28, rubber)
  b.box(0, 0.686, 0, 7.95, 0.085, 2.27, '#7d8987')
  b.box(0, 2.94, 0, 7.99, 0.19, 2.36, ivory)
  b.box(-0.83, 3.11, 0, 3.64, 0.19, 1.72, '#b3bdb6')
  for (let j = 0; j < 16; j++) b.box(-2.3 + 0.19 * j, 3.21, 0, 0.063, 0.03, 1.53, steel)
  const sidePanel = (l: number, r: number, s: number) => {
    const x = (l + r) * 0.5,
      w = r - l,
      z = s * 1.16
    b.box(x, 0.897, z, w, 0.96, 0.068, ivory)
    b.box(x, 0.53, z, w, 0.319, 0.083, color)
    b.box(x, 0.739, z, w, 0.069, 0.084, '#7ec7a0')
    b.box(x, 1.393, z, w, 0.087, 0.081, rubber)
    b.box(x, 2.71, z, w, 0.286, 0.082, rubber)
    b.box(x, 2.89, z, w, 0.061, 0.086, color)
    b.panel(x, 2, z, w, 1.16, windowPane, s === 1 ? 0 : Math.PI)
    b.box(x, 2.31, z, w, 0.033, 0.04, rubber)
    const n = Math.ceil(w / 1.48)
    for (let j = 0; j <= n; j++) b.box(l + (w * j) / n, 2, z, 0.067, 1.28, 0.082, rubber)
  }
  sidePanel(-3.93, 3.93, -1)
  sidePanel(-3.93, -1.43, 1)
  sidePanel(-0.27, 2.63, 1)
  sidePanel(3.74, 3.93, 1)
  b.panel(1.19, 1.078, 1.199, 1.67, 0.334, sign('常 山 公 交', ivory, color, 5))
  for (const x of [3.185, -0.85]) {
    const step = new T.Group(),
      stair = new Batch(step)
    steps.push(step)
    root.add(step)
    stair.box(x, 0.249, 1.02, 0.95, 0.068, 0.282, rubber)
    stair.box(x, 0.275, 1.147, 0.95, 0.022, 0.038, saffron)
    stair.finish()
    inside.pole(x + (x > 0 ? -0.414 : 0.414), 1.342, 1.029, 0.042, 1.285, saffron)
    for (const h of [0.736, 1.974])
      inside.box(x + (x > 0 ? -0.487 : 0.487), h, 1.029, 0.156, 0.04, 0.04, saffron)
    b.panel(x, 2.756, 1.211, 0.96, 0.192, sign(x > 0 ? '上车  ↑' : '下车  ↓', rubber, ivory, 5))
    b.box(x, 2.766, 1.16, 1.15, 0.254, 0.085, rubber)
    b.box(x, 0.46, 1.17, 1.14, 0.083, 0.271, saffron)
    b.box(x, 0.606, 1.15, 1.14, 0.137, 0.109, rubber)
    for (const s of [-1, 1]) {
      const part = new T.Group(),
        p = new Batch(part)
      part.position.set(x + s * 0.282, 0, 1.193)
      part.name = (x > 0 ? '前门' : '后门') + (s > 0 ? '前扇' : '后扇')
      root.add(part)
      doorParts.push(part)
      p.box(0, 0.736, 0, 0.563, 0.456, 0.058, rubber)
      p.box(0, 2.577, 0, 0.563, 0.129, 0.057, rubber)
      p.panel(0, 1.736, 0, 0.56, 1.561, windowPane)
      for (const j of [-1, 1]) p.box(j * 0.252, 1.726, 0, 0.055, 1.736, 0.065, rubber)
      p.box(0, 1.326, 0, 0.551, 0.073, 0.061, saffron)
      p.finish()
    }
  }
  for (const s of [-1, 1]) {
    const x = 3.946 * s
    b.box(x, 0.766, 0, 0.097, 0.799, 2.349, color)
    b.box(x, 0.749, 0, 0.115, 0.144, 2.37, ivory)
    b.box(x, 1.119, 0, 0.122, 0.196, 2.351, rubber)
    b.box(x, 2.708, 0, 0.104, 0.394, 2.35, rubber)
    b.panel(x, 1.835, 0, 2.32, 1.423, windowPane, (s * Math.PI) / 2)
    b.panel(
      x + s * 0.06,
      2.72,
      0,
      2.135,
      0.328,
      sign(route.no + '  ' + route.name, '#141e20', '#ffb83e', 6.6),
      (s * Math.PI) / 2,
    )
    b.panel(
      x + s * 0.064,
      0.65,
      0,
      0.51,
      0.162,
      sign('浙 H · 漫游', '#bad392', '#103932', 3.16),
      (s * Math.PI) / 2,
    )
    for (const t of [-1, 1]) {
      b.box(x, 1.843, t * 1.1, 0.114, 1.41, 0.136, rubber)
      b.box(x + s * 0.064, 0.926, t * 0.847, 0.051, 0.145, 0.49, s === 1 ? light : '#a32a21')
      b.box(x + s * 0.083, 0.936, t * 1.056, 0.046, 0.127, 0.115, saffron)
      b.box(x * 0.94, 0.514, t * 1.18, 0.207, 0.073, 0.042, saffron)
    }
    b.box(3.695, 2.582, s * 1.34, 0.075, 0.063, 0.451, rubber)
    b.box(3.72, 2.317, s * 1.546, 0.131, 0.452, 0.189, rubber)
    b.box(3.65, 2.317, s * 1.546, 0.03, 0.387, 0.166, steel)
    b.box(4.018, 1.473, s * 0.564, 0.03, 0.624, 0.042, rubber, 0.78)
    b.box(4.019, 1.726, s * 0.637, 0.027, 0.789, 0.032, rubber, -0.21)
    for (const h of [-2.54, 2.024]) {
      const wheel = new T.Group(),
        rim = new Batch(wheel)
      wheel.position.set(h, 0.462, 1.122 * s)
      wheel.name = (s > 0 ? '右' : '左') + (h > 0 ? '前轮' : '后轮')
      wheels.push(wheel)
      root.add(wheel)
      rim.pole(0, 0, 0, 0.922, 0.326, rubber, Math.PI / 2)
      rim.pole(0, 0, s * 0.154, 0.584, 0.071, steel, Math.PI / 2)
      rim.pole(0, 0, s * 0.194, 0.19, 0.053, ivory, Math.PI / 2)
      for (let k = 0; k < 8; k++)
        rim.pole(
          0.203 * Math.cos((k * Math.PI) / 4),
          0.203 * Math.sin((k * Math.PI) / 4),
          s * 0.192,
          0.075,
          0.022,
          rubber,
          Math.PI / 2,
        )
      rim.finish()
      b.box(h, 0.813, s * 0.939, 1.086, 0.35, 0.414, '#596563')
    }
  }
  const brakes = new T.Group(),
    lamps = new Batch(brakes)
  for (const z of [-0.875, 0.875]) lamps.box(-4.044, 0.926, z, 0.043, 0.122, 0.323, brakeLamp)
  lamps.finish()
  root.add(brakes)
  for (const z of [-0.479, 0.479]) {
    inside.pole(-0.46, 2.459, z, 0.042, 6.49, saffron, 0, Math.PI / 2)
    inside.box(-0.65, 2.829, z, 6.13, 0.027, 0.141, light)
    // Keep vertical supports at the seat backs, clear of access to the row.
    for (const x of [-3.77, -2.05, -0.213, 2.598]) inside.pole(x, 1.616, z, 0.045, 1.8, saffron)
    for (const [j, u] of handholds.entries()) {
      // Leave the line of sight from the window seat to the sign clear.
      if (z > 0 && (j === 6 || j === 7)) continue
      inside.box(u, 2.354, z, 0.036, 0.205, 0.034, '#425354')
      inside.box(u, 2.189, z, 0.173, 0.032, 0.037, saffron)
      for (const t of [-1, 1])
        inside.box(u + t * 0.056, 2.25, z, 0.031, 0.147, 0.031, saffron, 0, 0, t * 0.46)
    }
  }
  const sitter = (x: number, z: number, index: number, driver = false) => {
    const y = 1.148
    inside.box(x, 0.919, z, 0.128, 0.396, 0.119, steel)
    // Allow room for the visitor's backpack on every selectable seat.
    const depth = openSeats.some((s) => s.id === index) ? 0.176 : 0
    inside.box(x - depth / 2, y, z, 0.471 + depth, 0.127, 0.446, driver ? rubber : '#296997')
    inside.box(
      x - 0.207 - depth,
      y + 0.281,
      z,
      0.095,
      0.631,
      0.45,
      driver ? rubber : '#296997',
      0,
      0,
      0.132,
    )
    inside.box(x - 0.249 - depth, y + 0.58, z, 0.116, 0.063, 0.439, driver ? rubber : saffron)
    if (!driver && !throughSeats.includes(index)) return
    const person = rig(
      index + seed * 9 + 29,
      driver ? 'driver' : index % 3 === 2 ? 'elder' : 'commuter',
    )
    person.pose([0, 1.29, 0], 0.031, driver ? 0 : 0.27 * ((index % 3) - 1), (i) => [
      [i * 0.11, 0.839, -0.394],
      [i * 0.149, driver ? 1.56 : 1.367, driver ? -0.435 : -0.252],
      0.042,
    ])
    person.root.position.set(x, 0, z)
    person.root.rotation.y = -Math.PI / 2
    seats.add(person.root)
  }
  sitter(2.829, -0.632, 0, true)
  for (const seat of cabinSeats) sitter(seat.x, seat.z, seat.id)
  inside.box(3.632, 1.19, -0.585, 0.582, 0.618, 1.087, '#304249')
  inside.box(3.417, 1.522, -0.586, 0.454, 0.099, 0.736, rubber, 0, 0, 0.18)
  inside.pole(3.281, 1.501, -0.631, 0.414, 0.061, rubber, 0, -0.445)
  inside.pole(3.444, 1.038, 0.179, 0.068, 0.659, steel)
  inside.box(3.444, 1.423, 0.179, 0.276, 0.366, 0.172, saffron)
  inside.box(3.301, 1.44, 0.179, 0.021, 0.193, 0.142, rubber)
  const cabin = cabinDisplay(route, routes)
  const screen = new T.Mesh(new T.PlaneGeometry(1.86, 0.355), cabin.material)
  screen.name = '车内报站屏'
  screen.rotation.y = -Math.PI / 2
  // Hang the sign above the front aisle, clear of the two handrails.
  screen.position.set(2.462, 2.68, 0)
  inside.box(2.5, 2.68, 0, 0.058, 0.39, 1.901, rubber)
  for (const z of [-0.77, 0.77]) inside.box(2.5, 2.88, z, 0.05, 0.06, 0.071, rubber)
  seats.add(screen)
  for (const side of [-1, 1]) {
    const strip = new T.Mesh(new T.PlaneGeometry(2.79, 0.255), cabin.strip)
    strip.name = '车内线路图'
    strip.rotation.y = side > 0 ? Math.PI : 0
    strip.position.set(side > 0 ? 1.18 : -0.28, 2.709, side * 1.11)
    seats.add(strip)
  }
  b.finish()
  inside.finish()
  return {
    root,
    update(bus: Coach, range: number, y: number) {
      root.position.set(bus.x, y, bus.z)
      root.rotation.y = bus.a
      seats.visible = range < 62
      brakes.visible = bus.brake
      const f = Math.min(1, bus.remain * 1.8, (dwell - bus.remain) * 1.8)
      for (const step of steps) step.position.z = f * 0.412
      doorParts.forEach((p, i) => {
        p.position.x = (i < 2 ? 3.185 : -0.85) + (i % 2 ? 1 : -1) * (0.282 + f * 0.51)
        p.position.z = 1.193 + Math.min(1, f * 5) * 0.138
      })
      for (const wheel of wheels) wheel.rotation.z = -bus.travel / 0.461
      if (range < 20) cabin.update(bus)
    },
  }
}
export function transitScene(
  net: Network,
  town: T.Group,
  sim: Service,
  obstacles: Disc[],
  traveller: Traveller,
) {
  const pools = sim.routes.map(() => [] as ReturnType<typeof busModel>[])
  const signs = sim.routes.flatMap((r) => r.stops.map((_, i) => pole(net, town, r, i, sim)))
  for (const sign of signs) obstacles.push(sign.shape)
  const shapes = sim.fleet.map(() =>
    [-2.86, -1.43, 0, 1.43, 2.86].map((u) => ({ x: 1e5, z: 1e5, r: 1.217, u })),
  )
  for (const row of shapes) obstacles.push(...row)
  const apron = net.sites.station
  const passengers = passengerScene(net, town, sim)
  town.add(traveller.root)
  return (p: Pose) => {
    for (const sign of signs) if (distance(p, sign.shape) < 39) sign.update()
    passengers(p)
    traveller.update()
    sim.routes.forEach((route, i) => {
      const pool = pools[i]
      let count = 0
      for (const bus of sim.fleet) {
        if (bus.route !== route) continue
        const d = distance(bus, p)
        const discs = shapes[bus.index]
        if (d > 240) {
          for (const q of discs) q.x = 1e5
          continue
        }
        for (const q of discs) Object.assign(q, local(bus.x, bus.z, bus.a, q.u, 0))
        if (!pool[count]) {
          const obj = busModel(route, i + count, sim.routes)
          pool.push(obj)
          town.add(obj.root)
        }
        const model = pool[count++]
        model.root.visible = true
        const apronY = Math.max(0, Math.min(0.118, (66 - distance(apron, bus)) * 0.01))
        model.update(bus, d, 0.042 + apronY)
      }
      for (let j = count; j < pool.length; j++) pool[j].root.visible = false
    })
  }
}
