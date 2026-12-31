import * as T from 'three'
import { makePerson, makeVehicle } from '../vehicles'
import { Batch } from '../vehicles/geometry'
import { groundHeight, shops } from '../world/layout'

type Disc = { x: number; z: number; r: number }
type Player = { x: number; z: number; r?: number; parked?: Disc[]; hour?: number }
type Position = Pick<Disc, 'x' | 'z'>
type Stop = [x: number, z: number, pause?: number, yaw?: number]
type Axis = 'ew' | 'ns'
const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.z - b.z)
const yaw = (dx: number, dz: number) => Math.atan2(-dx, -dz)
const approach = (theta: number, target: number, dt: number) => {
  const delta = Math.atan2(Math.sin(target - theta), Math.cos(target - theta))
  return theta + T.MathUtils.clamp(delta, -dt * 4.5, dt * 4.5)
}
const cycle = (time: number, axis: Axis) => (time + (axis === 'ns' ? 18 : 0)) % 36

// The signal cycle and lane permissions are gameplay settings, not surveyed traffic rules.
function signals(scene: T.Object3D) {
  const housing = new Batch(),
    pole = 0x42535a
  const lamps = [new Batch(), new Batch(), new Batch(), new Batch(), new Batch(), new Batch()]
  for (const i of [-1, 1]) {
    for (const ew of [false, true]) {
      const x = 5.9 * i,
        z = 5.9 * i * (ew ? -1 : 1)
      const X = ew ? x : 1.96 * i,
        Z = ew ? -1.96 * i : z
      housing.rod(pole, [x, 0, z], [x, 5.47, z], 0.062, 0.052)
      housing.rod(pole, [x, 5.404, z], [X, 5.404, Z], 0.052)
      housing.box(
        0x283335,
        [X, 4.852, Z],
        ew ? [0.234, 1.113, 0.414] : [0.414, 1.113, 0.234],
        undefined,
        0.068,
      )
      for (let j = 0; j < 3; j++) {
        const y = 5.192 - j * 0.337,
          dx = ew ? i : 0,
          dz = ew ? 0 : i
        lamps[(ew ? 0 : 3) + j].rod(
          0xffffff,
          [X + dx * 0.115, y, Z + dz * 0.115],
          [X + dx * 0.147, y, Z + dz * 0.147],
          0.128,
          0.128,
          16,
        )
        housing.box(
          0x1e282a,
          [X + dx * 0.162, y + 0.144, Z + dz * 0.162],
          ew ? [0.179, 0.018, 0.298] : [0.298, 0.018, 0.179],
        )
      }
    }
  }
  housing.mesh(scene, undefined, '白马路口 · 灯杆')
  const bulbs = lamps.map((batch) => {
    const mat = new T.MeshBasicMaterial()
    batch.mesh(scene, mat, '方向信号').castShadow = false
    return mat
  })
  function state(t: number, axis: Axis) {
    const phase = cycle(t, axis)
    return phase < 13 ? 2 : phase < 16 ? 1 : 0
  }
  return function (t: number) {
    bulbs.forEach((mat, i) => {
      const c = i % 3
      mat.color.setHex(
        state(t, i < 3 ? 'ew' : 'ns') === c ? [0xff3931, 0xffbf24, 0x42ffa2][c] : 0x283335,
      )
    })
  }
}

// Analytic loop samples include the turn tangent. All four corners progress clockwise.
// On an eastbound leg, the right lane lies south (+Z) of the street centre.
function loop(left: number, top: number, right: number, bottom: number, inset: number, r: number) {
  const minX = left + inset,
    minZ = top + inset,
    maxX = right - inset,
    maxZ = bottom - inset
  const w = maxX - minX - 2 * r,
    h = maxZ - minZ - 2 * r,
    arc = (r * Math.PI) / 2
  const length = 2 * w + 2 * h + 4 * arc
  const corners = [
    [maxX - r, minZ + r, w],
    [maxX - r, maxZ - r, h],
    [minX + r, maxZ - r, w],
    [minX + r, minZ + r, h],
  ]
  function sample(s: number) {
    let remaining = ((s % length) + length) % length
    for (let i = 0; i < 4; i++) {
      const [cx, cz, line] = corners[i]
      if (remaining <= line + arc) {
        const bend = Math.max(0, remaining - line) / r
        const direction = (i * Math.PI) / 2 + bend
        const dx = Math.cos(direction),
          dz = Math.sin(direction)
        const offset = Math.min(0, remaining - line)
        return { x: cx + r * dz + dx * offset, z: cz - r * dx + dz * offset, dx, dz, bending: bend > 0 }
      }
      remaining -= line + arc
    }
    throw Error('无效的行车里程')
  }
  return { length, sample, opposite: w + h + 2 * arc, down: w + arc, up: 2 * w + h + 3 * arc }
}

export function createCrowd(scene: T.Object3D) {
  const obstacles: Disc[] = []
  const lights = signals(scene)
  const playerDisc: Disc = { x: 0, z: 0, r: 0.33 }
  const group = new T.Group()
  group.name = '居民与交通'
  scene.add(group)
  const obstacle = (x: number, z: number, r: number) => {
    const d = { x, z, r }
    obstacles.push(d)
    return d
  }

  let carVariant = 0,
    bikeVariant = 0
  function traffic(
    kind: 'bike' | 'car',
    route: ReturnType<typeof loop>,
    offset: number,
    cruise: number,
  ) {
    const car = kind === 'car',
      model = makeVehicle(kind, car ? ++carVariant : ++bikeVariant)
    const axle = car ? 1.03 : 0.532,
      halfWidth = car ? 0.925 : 0.343
    const circles = (car ? [-axle, 0, axle] : [-axle, axle]).map((k) => {
      const p = route.sample(offset)
      return { k, disc: obstacle(p.x + p.dx * k, p.z + p.dz * k, halfWidth) }
    })
    const root = model.root
    group.add(root)
    let travel = offset,
      speed = cruise * 0.82,
      steer = 0
    function move(t: number, dt: number, dusk: boolean, player: Player) {
      const pos = route.sample(travel)
      let target = pos.bending ? Math.min(cruise, car ? 3.35 : 2.65) : cruise
      const braking = car ? 4.4 : 3.4
      const clearance = axle + halfWidth
      function limit(space: number) {
        target = Math.min(target, Math.sqrt(Math.max(0, 2 * braking * space)))
      }
      const axis: Axis = Math.abs(pos.dx) > 0.95 ? 'ew' : 'ns'
      const toward = axis === 'ew' ? -pos.x * pos.dx : -pos.z * pos.dz
      const lateral = axis === 'ew' ? pos.z : pos.x
      if (!pos.bending && Math.abs(lateral) < 5 && toward > 0 && toward < 26) {
        const light = cycle(t, axis)
        const room = toward - 9.65 - clearance - 0.27
        if (light >= 13 && room >= -0.15 && (light > 16 || room > (speed * speed) / (2 * braking)))
          limit(room)
        target = Math.min(target, car ? 4.63 : 2.87)
      }
      const lookahead = Math.max(4.5, (speed * speed) / (2 * braking) + 4)
      const check = (p: Disc) => {
        const dx = p.x - pos.x,
          dz = p.z - pos.z
        const longitudinal = dx * pos.dx + dz * pos.dz
        if (longitudinal < 0.18 || longitudinal > clearance + lookahead + p.r) return
        const side = Math.abs(dx * pos.dz - dz * pos.dx)
        if (side < halfWidth + p.r + 0.165) {
          const margin = p.r < 0.35 ? 1.08 : 0.72
          limit(longitudinal - clearance - p.r - margin)
        }
      }
      check(playerDisc)
      player.parked?.forEach(check)
      for (const d of obstacles) {
        if (d === circles[0].disc || d === circles[1].disc || d === circles[2]?.disc) continue
        check(d)
      }
      const brakingNow = target < speed - 0.23 || target < 0.065
      speed += T.MathUtils.clamp(target - speed, -dt * braking * 1.45, dt * (car ? 1.81 : 1.27))
      travel += dt * speed
      const p = route.sample(travel)
      for (const { k, disc } of circles) {
        disc.x = p.x + k * p.dx
        disc.z = p.z + k * p.dz
      }
      root.visible = distance(player, p) < (car ? 123 : 86)
      root.position.set(p.x, 0.015, p.z)
      root.rotation.y = yaw(p.dx, p.dz)
      steer = T.MathUtils.damp(steer, p.bending ? (car ? -0.43 : -0.244) : 0, 8, dt)
      if (root.visible) model.update(travel, speed, steer, brakingNow, true, false, dusk)
    }
    return { move }
  }

  // Westbound riders travel past the shops, away from the player's parking bays.
  const south = loop(-110, 0, 110, 76, 1.896, 5.28)
  const north = loop(-110, -76, 110, 0, 1.896, 5.28)
  const west = loop(-110, -76, 0, 76, 1.896, 5.28)
  const east = loop(0, -76, 110, 76, 1.896, 5.28)
  const cycleNorth = loop(-110, -76, 110, 0, 4.06, 3.5)
  const moving = [
    traffic('car', south, 37, 6.12),
    traffic('car', north, north.opposite + 47, 5.73),
    traffic('car', east, east.up + 38, 5.81),
    traffic('car', west, west.down + 52, 5.45),
    traffic('bike', cycleNorth, cycleNorth.opposite + 71, 3.31),
    traffic('bike', cycleNorth, cycleNorth.opposite + 106, 3.94),
  ]
  let serial = 1
  function walker(role: string, itinerary: Stop[], pace: number) {
    const seed = serial++,
      model = makePerson(seed, role),
      root = model.root
    group.add(root)
    let path = itinerary,
      looped = true
    const [x, z, delay, heading] = path[0]
    const d = obstacle(x, z, 0.258)
    let index = path.length === 1 ? 0 : 1,
      wait = delay || 0
    let facing = heading ?? yaw(path[index][0] - x, path[index][1] - z)
    let speed = 0
    function divert(route: Stop[]) {
      path = route
      index = 0
      wait = 0
      looped = false
    }
    function move(t: number, dt: number, dusk: boolean, player: Player) {
      const [tx, tz, pause, look] = path[index]
      const dx = tx - d.x,
        dz = tz - d.z,
        length = Math.hypot(dx, dz)
      let target = pace * (dusk ? (role === 'commuter' ? 1.17 : 0.92) : 1)
      const nx = dx / Math.max(0.001, length),
        nz = dz / Math.max(0.001, length)
      let offset = 0
      if (wait > 0) {
        wait -= dt
        target = 0
      } else if (length < 0.054) {
        wait = pause ?? 0
        target = 0
        if (look != null) facing = look
        index = looped ? (index + 1) % path.length : Math.min(path.length - 1, index + 1)
      } else {
        const entry = Math.abs(d.z) > 5.24 && Math.abs(d.z) < 7.99 && d.z * tz < 0
        if (entry && Math.abs(d.x) < 9 && cycle(t, 'ns') > 3.6) target = 0
        if (
          entry &&
          Math.abs(d.x) < 9 &&
          obstacles.some((p) => p.r > 0.32 && Math.abs(p.z) < 4.99 && Math.abs(p.x - d.x) < 3.2)
        )
          target = 0
        const avoid = (p: Disc) => {
          if (p === d) return
          const rx = p.x - d.x,
            rz = p.z - d.z
          const ahead = rx * nx + rz * nz,
            lateral = rx * nz - rz * nx
          const sum = d.r + p.r + 0.098
          if (ahead < -0.06 || ahead > sum + 1.14 || Math.abs(lateral) > sum) return
          if (Math.hypot(rx, rz) < sum + 0.083) target = 0
          if (p.r < 0.33 && Math.abs(nz) < 0.2 && Math.abs(tz) < 8.65) {
            // Keep to one side of the footway if an oncoming walker approaches.
            offset = Math.min(0.92, Math.max(0, (sum + 0.84 - ahead) * 0.92))
          }
        }
        avoid(playerDisc)
        player.parked?.forEach(avoid)
        for (const p of obstacles) avoid(p)
        if (target > 0) facing = yaw(nx, nz)
      }
      speed = target === 0 ? 0 : Math.min(target, speed + dt * 2.91)
      const advance = Math.min(length, speed * dt)
      d.x += nx * advance
      d.z += nz * advance
      if (offset > 0 && wait <= 0 && Math.abs(d.z - tz) < 0.446) d.z += Math.sign(nx) * offset * dt
      root.rotation.y = approach(root.rotation.y, facing, dt)
      root.position.set(d.x, groundHeight(d.x, d.z) + (d.x < -12 && d.z > 8.5 ? 0.025 : 0.007), d.z)
      const range = distance(player, d)
      root.visible = range < 84
      if (root.visible && (range < 33 || Math.floor(t * 11) !== Math.floor((t - dt) * 11)))
        model.update(t + seed * 0.927, speed)
    }
    root.rotation.y = facing
    return { move, divert, d }
  }
  const walkers = [
    walker(
      'elder',
      [
        [-53, 12],
        [-53, 29],
        [-60, 29, 2.3],
        [-60, 12],
        [-53, 12, 1.41],
      ],
      0.91,
    ),
    walker('resident', [[-44, 19, 2.7, -1.7]], 1),
    walker('elder', [[-42.8, 19, 4.01, 1.5]], 1),
    walker(
      'cleaner',
      [
        [-60, 7.91, 3.2, -1.55],
        [-48, 7.91, 4.1, 1.59],
      ],
      0.56,
    ),
    walker(
      'commuter',
      [
        [-37, -8.051],
        [-8.06, -8.051, 0.65],
        [-7.19, -7.81],
        [-7.19, 7.88, 0.26],
        [-36, 7.88, 2.13],
        [-7.19, 7.88],
        [-7.19, -7.81],
        [-37, -8.051, 2.71],
      ],
      1.54,
    ),
    walker(
      'resident',
      [
        [7.38, 7.99],
        [7.38, -7.78],
        [21.87, -7.78, 2.1],
        [7.38, -7.78],
        [7.38, 7.99],
        [23, 8.11, 4.05],
      ],
      1.38,
    ),
    walker(
      'courier',
      [
        [-33, -10.54, 3.44, 0],
        [-33, -7.42],
        [-15, -7.42],
        [-15, -10.56, 2.06, 0],
        [-15, -7.42],
        [-33, -7.42],
      ],
      1.71,
    ),
    walker(
      'resident',
      [
        [-79, -8.09],
        [-60.01, -8.09],
        [-60.01, -10.67, 7.34, 0],
        [-60.01, -8.09],
        [-95.06, -8.09, 3.1],
      ],
      1.07,
    ),
    walker(
      'clerk',
      [
        [-41.5, -10.69, 3.44, Math.PI],
        [-38.03, -10.69, 2.4, Math.PI],
      ],
      0.82,
    ),
    walker(
      'clerk',
      [
        [38.12, -10.6, 3.12, Math.PI],
        [42.46, -10.6, 4.4, Math.PI],
      ],
      0.75,
    ),
    walker(
      'customer',
      [
        [35, 8.32],
        [15.1, 8.32],
        [15.1, 10.74, 3.65, Math.PI],
        [15.1, 8.32],
        [65, 8.32, 2.18],
      ],
      1.11,
    ),
    walker(
      'commuter',
      [
        [61, -8.14],
        [36, -8.14, 2.16],
        [93, -8.14, 4.15],
      ],
      1.34,
    ),
    walker(
      'elder',
      [
        [-23.55, 29],
        [-54.98, 29],
        [-54.98, 51],
        [-24.08, 51],
        [-24.08, 29, 3.35],
      ],
      0.827,
    ),
    walker(
      'resident',
      [
        [8.17, -22],
        [8.17, -59, 4.26],
        [8.17, -13.24, 3.05],
      ],
      1.03,
    ),
    walker(
      'resident',
      [
        [-8.12, -38],
        [-8.12, -12.38, 2.41],
        [-8.12, -68, 6.06],
      ],
      1.16,
    ),
    walker(
      'resident',
      [
        [8.71, -123.56],
        [-48.36, -123.56, 8.93],
        [-71.2, -123.56, 2.11],
      ],
      1.13,
    ),
  ]
  function queue(x: number, side: number) {
    let serving = true
    const first: Stop = [x + side * 1.82, -8.73, 0, side * 0.94]
    const second: Stop = [x + side * 2.91, -8.52, 0, side * 1.25]
    let a = walker('customer', [first], 1.06),
      b = walker('resident', [second], 1.17)
    walkers.push(a, b)
    function rotate() {
      const old = a
      a = b
      b = old
      a.divert([[first[0], first[1], 16, first[3]]])
      b.divert([
        [first[0], -7.76],
        [x + side * 5, -7.76],
        [x + side * 5, -8.65, 2.1],
        [second[0], second[1], 24, second[3]],
      ])
    }
    function service(open: boolean) {
      if (open === serving) return
      serving = open
      // Customers leave the counter when the shop closes. They stay in the scene.
      if (open) {
        a.divert([first])
        b.divert([second])
      } else if (x < 0) {
        b.divert([
          [-40, -8.72],
          [-37.8, -9.82, 3.12, 0],
        ])
        a.divert([
          [-44.13, -8.77],
          [-44.13, -10.46, 2.56, 0],
        ])
      } else {
        b.divert([
          [35, -8.72],
          [35.8, -9.82, 3.1, 0],
        ])
        a.divert([
          [32.31, -8.77],
          [32.31, -10.46, 2.6, 0],
        ])
      }
    }
    return { x, z: -8.59, rotate, service }
  }
  const buns = queue(shops.bun.x, 1),
    cakes = queue(shops.pie.x, 1)
  let lastCount: number | undefined
  function update(t: number, dt: number, dusk: boolean, player: Player, served: number) {
    playerDisc.x = player.x
    playerDisc.z = player.z
    playerDisc.r = player.r ?? 0.33
    if (lastCount != null && lastCount < served) {
      ;(distance(player, buns) < distance(player, cakes) ? buns : cakes).rotate()
    }
    lastCount = served
    const hour = player.hour ?? (dusk ? 18.4 : 7.25)
    buns.service(hour >= 5 && hour < 12)
    cakes.service(hour >= 7 && hour < 21)
    const delta = Math.max(0, Math.min(dt, 0.15))
    lights(t)
    for (const w of walkers) w.move(t, delta, dusk, player)
    for (const v of moving) v.move(t, delta, dusk, player)
  }
  return { update, obstacles, customers: walkers.slice(-4).map((w) => w.d) }
}
