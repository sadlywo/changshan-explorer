import * as T from 'three'
import { Draft, tau, v } from './mesh'
import { bunLid } from './cart'

type Point = T.Vector3
export const ease = (t: number, a: number, b: number) => T.MathUtils.smoothstep(t, a, b)
function track(t: number, ...keys: Array<[number, Point]>) {
  let [start, from] = keys[0]
  for (let n = 1; n < keys.length; n++) {
    const [end, to] = keys[n]
    if (t < end) return from.clone().lerp(to, ease(t, start, end))
    start = end
    from = to
  }
  return from.clone()
}

export function steam(root: T.Group, bun: boolean) {
  const c = document.createElement('canvas')
  c.width = 96
  c.height = 96
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(48, 48, 1, 48, 48, 48)
  grad.addColorStop(0, 'rgba(255,252,237,.84)')
  grad.addColorStop(0.45, 'rgba(255,249,236,.5)')
  grad.addColorStop(1, 'rgba(255,247,231,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 96, 96)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const vapor = new T.PointsMaterial({
    map,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    size: 0.48,
  })
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(33), 3)
  const color = new T.BufferAttribute(new Float32Array(44), 4)
  g.setAttribute('position', pos)
  g.setAttribute('color', color)
  g.boundingSphere = new T.Sphere(v(-0.3, 1.51, 0.06), 1.1)
  const cloud = new T.Points(g, vapor)
  cloud.name = 'steam'
  root.add(cloud)
  return (t: number, strong: boolean) => {
    for (let i = 0; i < 11; i++) {
      const f = (t * (0.41 + i * 0.021) + i * 0.772) % 1
      pos.setXYZ(
        i,
        -0.31 + 0.15 * Math.sin(i * 4.6 + f * 3) + 0.084 * f,
        (bun ? 1.145 : 1.041) + f * (strong ? 0.85 : 0.59),
        0.059 + 0.089 * Math.cos(i),
      )
      color.setXYZW(i, 1, 1, 1, Math.sin(f * Math.PI) * (bun ? (strong ? 0.265 : 0.117) : 0.063))
    }
    pos.needsUpdate = color.needsUpdate = true
  }
}

export function tongs(root: T.Group) {
  const steel = new Draft()
  for (const i of [-1, 1]) {
    const tip = v(i * 0.047, 0.004, 0),
      grip = v(i * 0.006, 0.152, -0.167)
    steel.rod('#c2c1ae', tip, grip, 0.007)
    steel.box('#b3b6af', tip.x, tip.y, 0, 0.009, 0.043, 0.062, -0.46, 0, i * 0.12)
  }
  steel.rod('#938e7e', v(-0.01, 0.152, -0.167), v(0.01, 0.152, -0.167), 0.009)
  return steel.mount(root, 'tongs', 'steel')
}

export const bagBase = v(0.368, 0.902, 0.059)
export function bag(root: T.Group) {
  const d = new Draft()
  for (const i of [-1, 1]) {
    d.box('#ebc687', 0, 0.115, i * 0.094, 0.234, 0.224, 0.002)
    d.box('#c39b65', i * 0.114, 0.109, 0, 0.003, 0.213, 0.186)
    d.box('#ffddaa', 0, 0.225, i * 0.094, 0.234, 0.009, 0.005)
  }
  d.box('#cc9964', 0, 0.002, 0, 0.232, 0.004, 0.185)
  d.ring('#a5482e', 0, 0.121, 0.097, 0.053, 0.003, 0)
  for (const x of [-0.024, 0, 0.024]) {
    d.rod('#a5482e', v(x, 0.123, 0.098), v(x + 0.006, 0.142, 0.098), 0.003)
    d.rod('#a5482e', v(x + 0.006, 0.142, 0.098), v(x + 0.001, 0.154, 0.098), 0.003)
  }
  d.box('#a5482e', 0, 0.104, 0.099, 0.071, 0.007, 0.003)
  d.oval('#a5482e', 0, 0.101, 0.099, 0.029, 0.018, 0.003)
  const sack = d.mount(root, 'paperBag')
  const delivery = new T.Object3D()
  delivery.name = 'handover'
  delivery.position.set(0.223, 1.117, 0.382)
  root.add(delivery)
  return (p: number) => {
    sack.visible = p >= 0
    const out = ease(p, 0.83, 0.98)
    sack.position.copy(bagBase).lerp(delivery.position, out)
    sack.position.y += 0.073 * Math.sin(Math.PI * out)
    sack.scale.z = 1 - 0.42 * ease(p, 0.81, 0.88)
    sack.rotation.x = 0.12 * out
    return sack.position.clone().add(v(0.095, 0.164, -0.046))
  }
}

function dumpling() {
  // Twist the pleats progressively toward the knot.
  const profile = [
    [0.002, -0.034],
    [0.037, -0.033],
    [0.05, -0.019],
    [0.051, 0.001],
    [0.046, 0.018],
    [0.038, 0.026],
    [0.026, 0.033],
    [0.015, 0.039],
    [0.012, 0.044],
    [0.006, 0.043],
    [0.0001, 0.036],
  ]
  const g = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    60,
  )
  const a = g.getAttribute('position')
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const twist = Math.sin(Math.atan2(x, z) * 12 + y * 119)
    const tuck = ease(y, 0.002, 0.037)
    const w = 1 + 0.139 * twist * tuck
    a.setXYZ(i, x * w, y + 0.002 * twist * tuck, z * w)
  }
  g.computeVertexNormals()
  return g
}

export function buns(root: T.Group) {
  const lid = bunLid(root)
  const bread = dumpling()
  const mat = new T.MeshStandardMaterial({ color: '#ffefcf', roughness: 0.92 })
  const dough = new T.InstancedMesh(bread, mat, 19)
  dough.name = 'steamedBuns'
  dough.castShadow = dough.receiveShadow = true
  const slots = [v(-0.308, 1.142, -0.065)]
  for (const n of [6, 12])
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        r = n === 6 ? 0.108 : 0.212
      slots.push(v(-0.308 + r * Math.sin(a), 1.142, -0.065 + r * Math.cos(a)))
    }
  const m = new T.Matrix4()
  slots.forEach((pos, i) => dough.setMatrixAt(i, m.makeRotationY(i * 0.739).setPosition(pos)))
  const lifted = new T.Mesh(bread, mat)
  lifted.name = 'bunInTongs'
  lifted.castShadow = true
  root.add(dough, lifted)
  const rest = v(-0.063, 1.016, 0.212)
  return (p: number, stock: number, qty: number, tip: Point, left: Point, right: Point) => {
    const lift = ease(p, 0.035, 0.198) - ease(p, 0.708, 0.825)
    const angle = 0.304 + lift * 1.01
    lid.rotation.x = -angle
    lid.position.set(
      -0.308 - 0.128 * lift,
      1.133 + 0.28 * Math.sin(angle),
      -0.345 + 0.28 * Math.cos(angle),
    )
    const handle = v(0, 0.095, 0).applyQuaternion(lid.quaternion).add(lid.position)
    const n = Math.max(1, Math.min(19, qty))
    const amount = Math.max(0, Math.min(19, stock))
    const count = T.MathUtils.clamp((p - 0.2) * 2, 0, 1) * n
    const which = Math.min(n - 1, Math.floor(count))
    const f = count - which
    const slot = slots[Math.max(0, amount - 1 - which)]
    const bagTop = bagBase.clone().add(v(0, 0.315, 0))
    const high = slot.clone().add(v(0, 0.151, 0))
    const take = track(
      f,
      [0, high],
      [0.19, slot],
      [0.32, slot],
      [0.51, high],
      [0.78, bagTop],
      [0.88, bagTop],
      [1, bagTop],
    )
    const active = p >= 0.2 && p < 0.7
    const flying = active && f >= 0.27 && f < 0.986
    dough.count = Math.max(0, amount - which - (f >= 0.27 ? 1 : 0))
    lifted.visible = flying
    lifted.position.copy(take)
    lifted.position.y -= ease(f, 0.815, 0.986) * 0.207
    if (active) {
      const start = which === 0 ? rest : bagTop
      tip.copy(start).lerp(take, ease(f, 0, 0.13))
    } else tip.copy(p < 0.2 ? rest : track(p, [0.7, bagTop], [0.8, rest]))
    left.copy(tip).add(v(0.005, 0.128, -0.146))
    const wait = v(0.228, 1.061, -0.288)
    const hold = Math.max(
      ease(p, 0, 0.04) - ease(p, 0.198, 0.259),
      ease(p, 0.661, 0.706) - ease(p, 0.82, 0.87),
    )
    right.copy(wait).lerp(handle, hold)
  }
}

function pieParts(root: T.Group) {
  const base = new Draft(),
    top = new Draft(),
    filling = new Draft(),
    sauce = new Draft()
  base.oval('#ce8735', 0, 0, 0, 0.105, 0.022, 0.084, true)
  top.oval('#d69a43', 0, 0.013, 0.078, 0.104, 0.022, 0.083, true)
  top.oval('#e4ae5b', 0, 0.021, 0.078, 0.092, 0.017, 0.076, true)
  for (let i = 0; i < 37; i++) {
    const r = 0.012 + 0.062 * ((i * 0.173) % 1),
      a = i * 2.37
    top.oval(
      '#ffe5ae',
      r * Math.sin(a),
      0.038 - 0.01 * (r / 0.07) ** 2,
      0.078 + r * Math.cos(a) * 0.84,
      0.0034,
      0.0014,
      0.0019,
    )
  }
  filling.box('#b35f1d', -0.034, 0, 0, 0.079, 0.039, 0.086, 0, -0.18)
  filling.box('#783a20', 0.034, 0.005, 0.004, 0.061, 0.04, 0.075, 0.03, 0.222, 0.041)
  for (let i = 0; i < 11; i++) {
    filling.box(
      '#799137',
      0.069 * Math.sin(i),
      0.019,
      0.057 * Math.cos(i),
      0.019,
      0.013,
      0.031,
      0,
      i * 0.73,
    )
    sauce.oval('#c13717', 0.066 * Math.cos(i * 1.7), 0.025, 0.047 * Math.sin(i), 0.012, 0.006, 0.018)
  }
  return {
    base: base.mount(root, 'flatbread'),
    top: top.mount(root, 'flatbreadTop'),
    filling: filling.mount(root, 'tofuAndFritter'),
    sauce: sauce.mount(root, 'chilli'),
  }
}

export function pies(root: T.Group) {
  const food = pieParts(root)
  const spoon = new Draft(),
    dollop = new Draft(),
    oil = new Draft()
  spoon.oval('#c3c4ba', 0, 0, 0, 0.042, 0.012, 0.034)
  spoon.rod('#c3c4ba', v(0, 0, 0), v(-0.034, 0.124, -0.062), 0.006)
  dollop.oval('#af2e0f', 0, 0.01, 0, 0.032, 0.012, 0.026)
  const ladle = spoon.mount(root, 'ladle', 'steel')
  const chilli = dollop.mount(ladle, 'chilliSpoon')
  oil.oval('#eea030', 0, 0, 0, 0.005, 0.01, 0.005)
  const drop = oil.mount(root, 'drippingOil')
  const pan = v(-0.344, 1.057, -0.078),
    held = v(-0.301, 1.293, -0.032)
  const rest = v(-0.238, 1.038, 0.198),
    bread = v(0.119, 0.931, -0.042),
    jar = v(0.486, 1.077, -0.21)
  const board = new Draft()
  board.box('#b4824b', bread.x, 0.909, bread.z, 0.295, 0.018, 0.261)
  board.mount(root, 'cuttingBoard')
  return (p: number, spicy: boolean, tip: Point, left: Point, right: Point) => {
    const open = ease(p, 0.279, 0.405) - ease(p, 0.692, 0.739)
    const tuck = ease(p, 0.733, 0.799)
    const base = track(
      p,
      [0, bread],
      [0.735, bread],
      [0.776, v(0.151, 1.21, -0.028)],
      [0.808, v(0.368, 1.205, 0.059)],
      [0.835, v(0.368, 0.985, 0.059)],
    )
    const inside = base.clone().add(v(0, 0.035, 0))
    food.base.position.copy(base)
    food.top.position.copy(base).add(v(0, 0.004 + 0.043 * ease(p, 0.395, 0.48), -0.078))
    food.top.rotation.x = -open * 1.117
    tip.copy(
      track(
        p,
        [0, rest],
        [0.072, v(-0.33, 1.194, -0.083)],
        [0.127, pan],
        [0.17, pan],
        [0.224, held],
        [0.313, held],
        [0.398, v(0.093, 1.21, 0.011)],
        [0.471, inside],
        [0.488, inside],
        [0.557, v(-0.12, 1.178, 0.016)],
        [0.609, rest],
      ),
    )
    const draining = p > 0.211 && p < 0.321
    drop.visible = draining
    drop.position.copy(tip).add(v(0.024, -0.021 - 0.229 * ((Math.max(0, p - 0.211) * 43) % 1), 0))
    food.filling.position.copy(p < 0.147 ? pan : p < 0.484 ? tip : inside)
    food.sauce.position.copy(inside)
    for (const piece of Object.values(food)) {
      piece.visible = p < 0.835 && (piece !== food.sauce || (spicy && p >= 0.631))
      piece.scale.z = 1 - tuck * 0.18
    }
    ladle.position.copy(
      spicy
        ? track(
            p,
            [0, jar],
            [0.532, jar],
            [0.573, v(0.419, 1.207, -0.123)],
            [0.62, v(0.109, 1.111, 0.008)],
            [0.649, v(0.109, 1.111, 0.008)],
            [0.697, jar],
          )
        : jar,
    )
    ladle.rotation.z = spicy ? 1.39 * (ease(p, 0.614, 0.639) - ease(p, 0.643, 0.68)) : 0
    chilli.visible = spicy && p >= 0.538 && p < 0.634
    const grip = ladle.position.clone().add(v(-0.034, 0.124, -0.062).applyQuaternion(ladle.quaternion))
    const cut = v(0.219, 1.048, -0.166)
    right.copy(
      track(
        p,
        [0, cut],
        [0.275, cut],
        [0.318, v(0.205, 0.986, 0.02)],
        [0.4, v(0.192, 1.111, -0.062)],
        [0.455, v(0.192, 1.111, -0.062)],
        [0.511, spicy ? grip : cut],
        [0.687, spicy ? grip : cut],
        [0.737, base.clone().add(v(0.084, 0.021, -0.025))],
        [0.82, base.clone().add(v(0.084, 0.021, -0.025))],
      ),
    )
    left.copy(tip).add(v(0.005, 0.128, -0.146))
  }
}
