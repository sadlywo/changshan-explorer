import R from '@dimforge/rapier3d-compat'
import { net } from '../city/network'
import { barriers } from '../world/batch'
import { inBounds, roadDistance, groundHeight } from '../world/layout'
import type { State, Pose, Mode } from '../save/game'
export const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export const offset = (p: Pose, side: number, fwd: number) => ({
  x: p.x + side * Math.cos(p.a) - fwd * Math.sin(p.a),
  z: p.z - side * Math.sin(p.a) - fwd * Math.cos(p.a),
  a: p.a,
})
const rotation = (a: number) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })
const radii = { walk: 0.31, bike: 0.34, car: 0.89 }
const near = { walk: [0], bike: [-0.61, 0, 0.61], car: [-1.04, 0, 1.04] }
export async function makeDrive(s: State, obs: { x: number; z: number; r: number }[]) {
  await R.init()
  const world = new R.World({ x: 0, y: -9.81, z: 0 })
  for (const b of barriers)
    world.createCollider(
      R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2)
        .setTranslation(b.x, b.h / 2, b.z)
        .setRotation(rotation(b.angle)),
    )
  world.step()
  const shapes = {
    walk: new R.Capsule(0.47, 0.31),
    bike: new R.Cuboid(0.35, 0.61, 0.9),
    car: new R.Cuboid(0.91, 0.71, 1.89),
  }
  const state = {
    push: false,
    speed: 0,
    steer: 0,
    distance: 0,
    brake: false,
    first: true,
    pitch: 0,
    look: 0,
  }
  const pos = () => (s.mode === 'walk' ? s.person : s[s.mode])
  function clear(p: Pose, kind: Mode, people = true) {
    if (kind === 'walk' && net) {
      const guest = net.hotel.clear(p.x, p.z)
      if (guest !== undefined) return guest
    }
    if (state.push && kind === 'bike') {
      const rider = offset(p, -0.57, -0.035)
      if (
        world.intersectionWithShape({ x: rider.x, y: 0.83, z: rider.z }, rotation(p.a), shapes.walk) ||
        obs.some((q) => dist(q, rider) < q.r + 0.32) ||
        dist(rider, s.car) < 1.87
      )
        return false
    }
    if (
      !inBounds(p.x, p.z) ||
      world.intersectionWithShape({ x: p.x, y: 0.81, z: p.z }, rotation(p.a), shapes[kind])
    )
      return false
    for (const a of near[kind]) {
      const q = offset(p, 0, a)
      if (kind === 'car' && (net ? !net.drive(q.x, q.z) : q.z < -116 || roadDistance(q.x, q.z) > 4.18))
        return false
      if (people && obs.some((o) => dist(q, o) < o.r + radii[kind])) return false
      for (const k of ['car', 'bike'] as const) {
        if (k === kind || dist(q, s[k]) > 3.8) continue
        if (near[k].some((b) => dist(q, offset(s[k], 0, b)) < radii[k] + radii[kind])) return false
      }
    }
    return true
  }
  function stop() {
    Object.assign(state, { push: false, speed: 0, steer: 0, brake: false, pitch: 0, look: 0 })
  }
  function ride() {
    if (s.mode !== 'walk' && Math.abs(state.speed) > 0.65) return '先刹车停稳'
    if (s.mode === 'walk') {
      const k = dist(s.bike, s.person) < dist(s.car, s.person) ? 'bike' : 'car'
      if (dist(s[k], s.person) > (k === 'bike' ? 2.7 : 3.55)) return '再靠近车一点'
      s.mode = k
      stop()
      state.first = false
      return k === 'car' ? '已坐进小汽车' : '骑上了自行车'
    }
    const p = pos(),
      w = s.mode === 'car' ? 1.55 : 0.88
    const spots = [w, -w].flatMap((side) =>
      [0, 0.75, -0.75, 1.35, -1.35].map((a) => offset(p, side, a)),
    )
    spots.sort((a, b) => groundHeight(b.x, b.z) - groundHeight(a.x, a.z))
    const spot = spots.find((q) => clear(q, 'walk'))
    if (!spot) return '这儿太挤，换个地方停车'
    s.person = spot
    s.mode = 'walk'
    stop()
    state.first = true
    return '已停好车'
  }
  function reset(all = false) {
    if (net) {
      net.hotel.level = 0
      if (all) {
        s.bike = { ...net.spawn.bike }
        s.car = { ...net.spawn.car }
      }
      s.mode = 'walk'
      stop()
      state.first = true
      for (const r of [0, 1.5, -1.5, 3, -3, 5, -5, 8, -8]) {
        const p = offset(net.spawn.person, 0, r)
        if (clear(p, 'walk', false)) {
          s.person = p
          break
        }
      }
      return
    }
    if (all) {
      s.bike = { x: -42, z: 4.27, a: -Math.PI / 2 }
      s.car = { x: -20, z: 4.02, a: -Math.PI / 2 }
    }
    s.mode = 'walk'
    stop()
    state.first = true
    for (const dx of [0, 1, -1, 2, -2, 4, -4]) {
      const p = { x: -55 + dx, z: -7.24, a: -1.14 }
      if (clear(p, 'walk')) {
        s.person = p
        break
      }
    }
  }
  function tick(dt: number, forward: number, right: number, gas: boolean, brake: boolean) {
    const p = pos(),
      walk = s.mode === 'walk',
      car = s.mode === 'car'
    let dx = 0,
      dz = 0
    state.brake = brake
    if (walk) {
      const scale = ((gas ? 3.85 : 1.58) * dt) / Math.max(1, Math.hypot(forward, right))
      const q = offset(p, right * scale, forward * scale)
      dx = q.x - p.x
      dz = q.z - p.z
    } else if (state.push) {
      const a = p.a - right * dt * 1.85
      if (clear({ ...p, a }, 'bike')) p.a = a
      state.steer = -right * 0.33
      state.speed = brake ? 0 : forward * 1.36
      const q = offset(p, 0, state.speed * dt)
      dx = q.x - p.x
      dz = q.z - p.z
    } else {
      let v = state.speed
      const grip = s.rain ? 0.83 : 1
      const force = forward * (car ? 4.6 : gas ? 3.4 : 2.34) * grip
      if (brake || v * forward < 0) {
        v = Math.sign(v) * Math.max(0, Math.abs(v) - dt * grip * (car ? 9 : 5))
        state.brake = true
      } else {
        v += dt * force
        v = Math.sign(v) * Math.max(0, Math.abs(v) - dt * (car ? 0.7 : 0.4))
      }
      state.speed = clamp(v, car ? -4 : -1, car ? (net ? 19.5 : 13) : gas ? (net ? 10 : 8.3) : 5.48)
      state.steer +=
        ((-right * (car ? 0.64 : 0.58)) / (1 + 0.085 * Math.abs(v)) - state.steer) *
        (1 - Math.exp(-8 * dt))
      const rate = (v * Math.tan(state.steer)) / (car ? 2.44 : 1.14)
      const limit = (grip * (car ? 7.6 : 5.6)) / Math.max(1, Math.abs(v))
      const a = p.a + dt * clamp(rate, -limit, limit)
      if (clear({ ...p, a }, s.mode)) p.a = a
      const q = offset(p, 0, state.speed * dt)
      dx = q.x - p.x
      dz = q.z - p.z
    }
    let before = { ...p }
    if (clear({ ...p, x: p.x + dx, z: p.z + dz }, s.mode)) {
      p.x += dx
      p.z += dz
    } else if (walk) {
      if (clear({ ...p, x: p.x + dx }, s.mode)) p.x += dx
      if (clear({ ...p, z: p.z + dz }, s.mode)) p.z += dz
    } else {
      state.speed = 0
      state.brake = true
    }
    if (walk) {
      net?.hotel.sync(p)
      state.speed = dist(before, p) / dt
    }
    state.distance += state.speed * dt
  }
  return { state, pos, tick, reset, ride, clear, world, stop }
}
