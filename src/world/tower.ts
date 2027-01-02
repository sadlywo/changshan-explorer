import * as T from 'three'
import spec from '../../data/overrides/clock-tower.json'
import { dialPrint, postBlade, postFascia, pillarBox, sortingHall, postalLobby } from './postDetails'
import { postShell, counterDistance, lobbyWidth, opening } from '../city/postalFloor'
import { Batch } from './batch'
import { canvas, paint, rng, sign, surface } from './materials'

const p = spec.preview
const pi = Math.PI

// Candidate only. Dimensions are independent of the unverified survey fields.
export function makeTower(): { root: T.Group; update(hour: number): void } {
  const root = new T.Group()
  root.name = spec.id
  root.userData = { status: '形制待核', renderPolicy: spec.render_policy, camera: p.camera }
  const shell = new T.Group(),
    detail = new T.Group()
  shell.name = '邮政楼 · 样机'
  detail.name = '门厅、檐下与窗边近景'
  const lod = new T.LOD()
  lod.addLevel(detail, 0)
  lod.addLevel(new T.Group(), p.nearDetailDistance, 0.12)
  root.add(shell, lod)
  const b = new Batch(shell),
    f = new Batch(detail)
  const bw = p.bayWidth,
    count = p.baysLeft + p.baysClock + p.baysRight
  const w = bw * count,
    d = p.depth,
    h = p.groundHeight
  const roof = h + p.officeStoreys * p.storeyHeight
  const tx = (bw * (p.baysLeft - p.baysRight)) / 2,
    tw = bw * p.baysClock,
    tz = d / 2 + 1.05
  const clockY = roof + p.dialAboveRoof,
    top = clockY + p.capAboveDial
  const limestone = surface(p.wallColor, 'wall'),
    granite = surface('#898d86', 'wall')
  const green = p.accentColor,
    cream = '#f5f0de',
    shadow = '#464e4c',
    alu = '#c6c9bf'
  const slate = '#515f60',
    bronze = '#a5844e',
    rubber = '#253735',
    teal = '#344e50'
  const random = rng(821)
  const reflection = canvas(256, 192, (c) => {
    const sky = c.createLinearGradient(0, 0, 28, 192)
    sky.addColorStop(0, '#eaf6ff')
    sky.addColorStop(0.52, '#c1d3d6')
    sky.addColorStop(1, '#899792')
    c.fillStyle = sky
    c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#111e2521'
    for (let i = 0; i < 7; i++) c.fillRect(i * 45, 100 + random() * 43, 36, 105)
    c.fillStyle = '#fff8e615'
    c.beginPath()
    c.moveTo(115, 0)
    c.lineTo(231, 0)
    c.lineTo(72, 192)
    c.lineTo(46, 192)
    c.fill()
  })
  const glazed = ['#3e575c', '#517078', '#627c80', '#658289', '#516970', '#485e63'].map(
    (color) => new T.MeshStandardMaterial({ color, map: reflection, roughness: 0.23, metalness: 0.1 }),
  )
  const tile = surface('#e7e4d9', 'tile', 11)
  const stripe = sign(p.sign, green, cream, 5.65, '600')
  const entryGlass = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    color: '#7a9b9f',
    map: reflection,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    roughness: 0.12,
    metalness: 0.14,
  })
  const fluorescent = new T.MeshStandardMaterial({
    color: '#fff4cf',
    emissive: '#fff7dd',
    emissiveIntensity: 1.3,
  })
  const blind = canvas(128, 128, (c) => {
    c.fillStyle = '#8da0a0'
    c.fillRect(0, 0, 128, 128)
    for (let y = 1; y < 128; y += 6) {
      c.fillStyle = '#23475566'
      c.fillRect(0, y, 128, 2)
      c.fillStyle = '#eae6cc44'
      c.fillRect(0, y + 2, 128, 1)
    }
  })
  const shutters = new T.MeshStandardMaterial({ map: blind, roughness: 0.45 })
  const barrier = new T.Group()
  barrier.name = 'collision'
  barrier.visible = false
  root.add(barrier)
  function collider(x: number, y: number, z: number, width: number, height: number, depth: number) {
    const body = new T.Mesh(new T.BoxGeometry(width, height, depth), paint(shadow))
    body.position.set(x, y, z)
    barrier.add(body)
  }
  for (const [x, z, width, depth, height] of postShell) collider(x, height / 2, z, width, height, depth)
  // Keep a public lobby in front of the counters and a staff aisle behind them.
  const counterShift = counterDistance - 2.57
  const hallDepth = 3.9 + counterShift
  b.box(0, h / 2, -hallDepth / 2, w - 0.6, h, d - 0.6 - hallDepth, teal)
  for (const side of [-1, 1]) {
    const edge = side * (w / 2 - 0.3)
    const inside = tx + side * (tw / 2 - 0.8)
    b.box(
      (inside + edge) / 2,
      h / 2,
      d / 2 - 0.3 - hallDepth / 2,
      Math.abs(edge - inside),
      h,
      hallDepth,
      teal,
    )
  }
  b.box(0, (h + roof) / 2, 0, w - 0.6, roof - h, d - 0.6, granite)
  b.box(0, 0.13, 0, w + 0.08, 0.26, d + 0.08, slate)
  b.box(0, h - 0.2, 0, w + 0.35, 0.37, d + 0.35, limestone)
  b.box(0, h + 0.05, 0, w + 0.2, 0.105, d + 0.2, shadow)
  b.box(0, roof, 0, w + 0.68, 0.27, d + 0.68, limestone)
  b.box(0, roof + 0.157, 0, w + 0.7, 0.07, d + 0.7, slate)

  // Each elevation has a recessed ground floor and operable upper sashes.
  for (let face = 0; face < 4; face++) {
    const side = face % 2 === 1,
      a = (face * pi) / 2,
      reach = (side ? w : d) / 2
    b.place(Math.sin(a) * reach, 0, Math.cos(a) * reach, a)
    f.place(Math.sin(a) * reach, 0, Math.cos(a) * reach, a)
    const span = side ? d : w,
      bays = side ? Math.round(d / bw) : count,
      bay = span / bays
    const left = -span / 2
    b.box(0, roof + 0.42, -0.095, span, 0.6, 0.19, tile)
    b.box(0, roof + 0.76, -0.095, span + 0.16, 0.09, 0.27, slate)
    for (let i = 0; i < bays; i++) {
      const x = left + bay * (i + 0.5)
      if (face === 0 && i >= p.baysLeft && i < p.baysLeft + p.baysClock) continue
      b.box(x, 0.53, -0.06, bay, 0.7, 0.35, granite)
      b.box(x, 2.28, -0.237, bay, 2.92, 0.11, glazed[(i + face) % 4])
      b.box(x, 3.76, -0.06, bay, 0.63, 0.36, face === 0 ? green : granite)
      b.box(x - bay * 0.5 + 0.16, 2, 0, 0.32, 4, 0.38, granite)
      for (const u of [-0.22, 0.12, 0.45]) f.box(x + bay * u, 2.11, -0.12, 0.055, 2.69, 0.085, alu)
      f.box(x, 3.07, -0.105, bay, 0.068, 0.09, alu)
      f.box(x, 0.91, -0.016, bay, 0.08, 0.35, slate)
      f.box(x, 3.42, 0.08, bay, 0.06, 0.4, alu)
      for (let j = 0; j < p.officeStoreys; j++) {
        const sh = p.storeyHeight,
          base = h + sh * j,
          cy = base + sh * 0.54
        b.box(x, base + sh * 0.128, -0.06, bay, sh * 0.256, 0.36, tile)
        b.box(x, base + sh * 0.91, -0.068, bay, sh * 0.18, 0.334, limestone)
        const blank = side && (i === 1 || i === bays - 2)
        const aperture = bay * (blank ? 0.45 : 0.8)
        for (const edge of [-1, 1])
          b.box(
            x + (edge * (bay + aperture)) / 4,
            cy,
            -0.056,
            (bay - aperture) / 2,
            sh * 0.57,
            0.4,
            limestone,
          )
        b.box(x, cy, -0.21, aperture, sh * 0.566, 0.125, glazed[Math.floor(random() * glazed.length)])
        b.box(x, base + 0.258 * sh, 0.005, aperture + 0.1, 0.09, 0.47, alu)
        b.box(x, base + 0.795 * sh, 0.04, aperture + 0.1, 0.105, 0.47, cream)
        b.box(x, cy, -0.08, 0.054, sh * 0.55, 0.12, alu)
        b.box(x, cy + 0.48, -0.074, aperture, 0.054, 0.11, alu)
        f.box(x, base + sh - 0.044, 0.11, bay, 0.038, 0.05, slate)
        for (const edge of [-1, 1])
          f.box(x + edge * (aperture / 2 - 0.043), cy, -0.07, 0.06, sh * 0.57, 0.13, alu)
        if (!blank && random() < 0.42) {
          const height = 0.24 + random() * 0.95
          f.box(
            x - aperture / 4,
            cy + 0.848 - height / 2,
            -0.13,
            aperture / 2 - 0.11,
            height,
            0.022,
            shutters,
          )
        }
        // A handful of opening lights break up the reflection, with a
        // projecting lower rail and side stays on each tilted sash.
        if (face === 0 && (i * 7 + j * 3) % 5 === 0) {
          const u = x + aperture * 0.25
          const height = sh * 0.55 - 0.435
          f.box(u, cy - 0.174, 0.117, aperture * 0.5 - 0.08, height, 0.031, glazed[3], -0.321)
          for (const edge of [-1, 1]) {
            f.box(
              u + edge * (aperture * 0.25 - 0.05),
              cy - 0.174,
              0.139,
              0.042,
              height,
              0.042,
              alu,
              -0.321,
            )
            f.box(u + edge * (aperture * 0.25 - 0.075), cy - 0.617, 0.131, 0.024, 0.024, 0.303, slate)
          }
          f.box(u, cy - 0.785, 0.34, aperture * 0.5 - 0.059, 0.061, 0.049, alu)
        }
        // A/C units cluster around service and rear elevations.
        if ((face === 2 || side) && !blank && random() < 0.32) {
          f.box(x, base + 0.38, 0.33, 0.9, 0.55, 0.4, '#deded3')
          f.pole(x - 0.15, base + 0.38, 0.545, 0.445, 0.065, slate, pi / 2)
          for (let k = -3; k <= 3; k++)
            f.box(x - 0.15, base + 0.38 + k * 0.054, 0.585, 0.41, 0.016, 0.015, alu)
          for (const u of [-0.33, 0.33]) f.box(x + u, base + 0.085, 0.29, 0.054, 0.06, 0.62, slate)
        }
      }
    }
    for (const u of [-1, 1]) {
      b.box(u * (span / 2 - 0.17), roof / 2, -0.095, 0.34, roof, 0.32, limestone)
      f.pole(u * (span / 2 - 0.36), (roof - 0.24) / 2, 0.21, 0.099, roof - 0.24, '#b5ada2')
      for (let j = 0; j <= p.officeStoreys; j++)
        f.pole(u * (span / 2 - 0.36), h - 0.3 + p.storeyHeight * j, 0.21, 0.127, 0.07, slate)
    }
  }

  // Flat roof, small plant room and ventilation screens, visible in orbit view.
  b.place(0, 0, 0)
  f.place(0, 0, 0)
  b.box(-w * 0.27, roof + 1.19, -d * 0.17, 6.1, 2.3, 4.2, limestone)
  b.box(-w * 0.27, roof + 2.43, -d * 0.17, 6.44, 0.21, 4.56, slate)
  for (const dx of [-1.6, 1.6]) {
    b.box(-w * 0.27 + dx, roof + 1.39, -d * 0.17 + 2.15, 2, 0.95, 0.15, shadow)
    for (let j = 0; j < 6; j++)
      f.box(-w * 0.27 + dx, roof + 0.99 + j * 0.16, -d * 0.17 + 2.26, 2, 0.036, 0.18, alu, -0.27)
  }

  postFascia(b, f, bw, p.baysLeft, p.baysRight, d)
  // Raised stair tower with a single speculative north-independent front dial.
  b.place(tx, 0, tz)
  f.place(tx, 0, tz)
  const dt = p.drumDepth,
    panelW = lobbyWidth
  b.box(0, (top + h - 0.85) / 2, -dt / 2 - 0.29, tw - 0.22, top - h - 0.85, dt - 0.58, limestone)
  // Counter level and side walls extend behind the translucent entry.
  const depth = 5 + counterShift
  b.box(0, 1.86, -depth - 0.07, tw - 0.28, 3.7, 0.12, '#c3b9a7')
  b.box(0, 0.37, -depth / 2, tw - 0.28, 0.14, depth, tile)
  b.box(0, 3.16, -depth / 2, tw - 0.28, 0.24, depth, cream)
  postalLobby(f)
  f.place(tx, 0, tz - counterShift)
  sortingHall(f, panelW)
  b.box(0, 3.58, -0.56, tw - 0.3, 1.45, 1.32, granite)
  b.box(0, 0.22, -0.53, tw - 0.35, 0.44, 1.22, granite)
  for (const e of [-1, 1]) {
    b.box(e * ((tw + panelW) / 4 - 0.04), 1.79, -0.57, (tw - panelW) / 2 - 0.08, 3.52, 1.18, granite)
    b.box(e * (panelW / 2 + 0.1), 1.79, -(depth + 0.96) / 2, 0.2, 3.52, depth - 0.94, cream)
    f.box(e * 1.72, 0.88, -2.57, 2.21, 0.88, 0.59, green)
    f.box(e * 1.72, 1.34, -2.57, 2.28, 0.065, 0.68, cream)
    f.box(e * 1.95, 1.61, -2.55, 0.43, 0.29, 0.076, slate)
    f.box(e * 1.95, 1.42, -2.55, 0.074, 0.13, 0.052, shadow)
    f.box(e * 1.61, 2.46, -2.62, 1.88, 0.39, 0.164, slate)
    f.panel(
      e * 1.61,
      2.46,
      -2.53,
      1.85,
      0.36,
      sign(e === 1 ? '02  包裹寄递' : '01  邮票零售', green, cream, 5.1),
    )
    for (const z of [-1.03, -3.81, 1.12, 3.16])
      f.box(e * 1.61, 2.995, z, 1.64, 0.067, 0.16, fluorescent)
  }
  f.place(tx, 0, tz)
  for (const e of [-1, 1]) {
    b.box(e * (tw / 2 - 0.39), (top - 0.77) / 2, -0.55, 0.78, top - 0.77, 1.61, tile)
    b.box(e * (tw / 2 - 0.88), (top + h - 1.35) / 2, -0.21, 0.15, top - h - 1.35, 0.54, slate)
    b.box(e * (tw / 2 - 0.29), 2.15, 0.06, 0.52, 4.27, 0.49, granite)
    for (let i = 0; i < 4; i++) {
      b.box(e * (tw / 2 - 0.045), roof + 4.2, -dt * 0.43 - i * 0.59, 0.16, 6.8, 0.36, teal)
      f.box(e * (tw / 2 + 0.081), roof + 4.2, -dt * 0.43 - i * 0.59 - 0.2, 0.2, 7.15, 0.128, cream)
    }
  }
  for (let j = 0; j <= p.officeStoreys; j++) {
    const base = h + p.storeyHeight * j
    b.box(0, base + 1.535, -0.39, panelW, 3.07, 0.42, glazed[1])
    b.box(0, base + 0.41, -0.108, panelW, 0.66, 0.21, green)
    for (let i = -3; i <= 3; i++) b.box((i * panelW) / 6, base + 1.57, -0.025, 0.074, 3.14, 0.25, alu)
    f.box(0, base + 2.59, -0.06, panelW, 0.058, 0.18, alu)
  }
  postBlade(b, panelW)
  b.box(0, clockY + 0.16, -0.29, panelW, 7.81, 0.56, tile)
  b.box(0, clockY - p.dialRadius - 0.83, -0.05, tw - 0.73, 0.32, 0.42, slate)
  b.box(0, clockY - p.dialRadius - 0.63, 0.065, tw - 0.75, 0.12, 0.59, cream)
  for (let i = 0; i < 4; i++) b.box(0, top - 1.75 + i * 0.24, -0.005, panelW, 0.115, 0.38, slate)
  b.box(0, top - 0.78, -dt / 2, tw + 0.27, 0.36, dt + 0.69, granite)
  b.box(0, top - 0.48, -dt / 2, tw + 0.43, 0.29, dt + 0.88, green)
  b.box(0, top - 0.22, -dt / 2, tw + 0.78, 0.27, dt + 1.2, cream)
  b.box(0, top - 0.04, -dt / 2, tw + 0.82, 0.08, dt + 1.23, slate)
  // Vents on the unseen equipment-room elevation remain speculative.
  for (const edge of [-1, 1]) {
    const u = edge * tw * 0.33
    b.box(u, (top + roof) / 2, -dt, 0.34, top - roof - 0.52, 0.31, tile)
    for (const v of [roof + 3.21, roof + 7.48]) {
      b.box(edge * 1.24, v, -dt, 1.2, 1.97, 0.15, teal)
      for (let k = -5; k <= 5; k++)
        f.box(edge * 1.24, v + k * 0.161, -dt - 0.117, 1.2, 0.042, 0.135, alu, 0.4)
    }
  }
  // Clock ring and radial indices remain geometric at inspection distance.
  const dial = new T.Group()
  dial.name = 'clock-face-preview'
  dial.position.set(tx, clockY, tz + 0.09)
  root.add(dial)
  const r = p.dialRadius
  function disc(radius: number, z: number, thick: number, mat: T.Material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, thick, 96), mat)
    mesh.rotation.x = pi / 2
    mesh.position.z = z
    mesh.castShadow = true
    mesh.receiveShadow = true
    dial.add(mesh)
  }
  disc(r + 0.34, 0.02, 0.32, paint(slate))
  disc(r + 0.24, 0.19, 0.12, paint(bronze))
  disc(r + 0.18, 0.255, 0.095, paint(rubber))
  // Rounded, turned brass lips catch the light at oblique viewing angles.
  for (const [radius, tube, z] of [
    [r + 0.25, 0.05, 0.255],
    [r + 0.018, 0.024, 0.323],
  ]) {
    const rim = new T.Mesh(
      new T.TorusGeometry(radius, tube, 8, 96),
      new T.MeshStandardMaterial({
        color: '#c6a368',
        roughness: 0.42,
        metalness: 0.16,
      }),
    )
    rim.position.z = z
    dial.add(rim)
  }
  disc(
    r,
    0.303,
    0.043,
    new T.MeshStandardMaterial({ color: '#fff7dd', emissive: '#ffdd89', emissiveIntensity: 0.31 }),
  )
  dial.add(dialPrint(r))
  for (let i = 0; i < 60; i++) {
    const a = (i * pi) / 30,
      major = i % 5 === 0
    const depth = major ? 0.177 : 0.081
    const radial = r - depth * 0.5 - 0.086
    if (major) {
      const x = (r + 0.122) * Math.sin(a)
      const dy = (r + 0.122) * Math.cos(a)
      f.pole(x, clockY + dy, 0.396, 0.071, 0.039, bronze, pi / 2)
      f.box(x, clockY + dy, 0.418, 0.047, 0.008, 0.006, rubber, 0, 0, -a)
    }
    b.box(
      Math.sin(a) * radial,
      clockY + Math.cos(a) * radial,
      0.454,
      major ? 0.094 : 0.032,
      depth,
      0.049,
      rubber,
      0,
      0,
      -a,
    )
  }
  function hand(name: string, length: number, width: number, z: number) {
    const pivot = new T.Group()
    pivot.name = name
    const blade = new T.Mesh(new T.BoxGeometry(width, length + 0.2, 0.06), paint('#112c2e'))
    blade.position.set(0, (length - 0.2) * 0.5, z)
    blade.castShadow = true
    pivot.add(blade)
    dial.add(pivot)
    return pivot
  }
  const hours = hand('hour-hand', r * 0.56, 0.153, 0.445)
  const minutes = hand('minute-hand', r * 0.82, 0.086, 0.53)
  disc(0.185, 0.598, 0.107, paint(bronze))
  disc(0.088, 0.658, 0.05, paint(rubber))

  // Recessed sliding leaves are parked against the sidelights. Neither the
  // glazing nor the waist rail runs through the door opening.
  b.box(0, 2.806, 0.097, panelW, 0.29, 0.19, alu)
  b.box(0, 2.684, 0.202, panelW, 0.046, 0.044, shadow)
  b.box(0, 2.773, 0.215, 0.34, 0.092, 0.091, rubber)
  b.box(0, 0.451, 0.05, opening, 0.012, 0.242, alu)
  for (const e of [-1, 1]) {
    const leaf = (panelW - opening) / 2,
      x = (e * (opening + leaf)) / 2
    b.panel(x, 1.56, 0.033, leaf, 2.22, entryGlass)
    for (let i = 0; i <= 2; i++)
      b.box((e * (opening + i * leaf)) / 2, 1.56, 0.12, 0.069, 2.21, 0.136, alu)
    for (const y of [0.57, 1.44, 2.63]) b.box(x, y, 0.124, leaf, 0.073, 0.12, y === 1.44 ? green : alu)
    f.pole(e * 1.293, 1.47, 0.24, 0.046, 0.65, bronze)
    for (const y of [1.18, 1.75]) f.pole(e * 1.293, y, 0.21, 0.042, 0.094, bronze, pi / 2)
    f.box(e * (tw / 2 - 0.4), 1.83, 0.357, 0.28, 1.2, 0.055, bronze)
  }
  b.box(0, 3.17, 1.29, tw + 0.45, 0.24, 2.77, slate)
  b.box(0, 3.72, 2.53, tw + 0.5, 1.09, 0.35, green)
  b.panel(0, 3.72, 2.712, tw - 0.15, 1, stripe)
  b.box(0, 4.33, 1.34, tw + 0.65, 0.15, 2.97, alu)
  for (const e of [-1, 1]) {
    b.box(e * (tw / 2 + 0.106), 3.72, 1.18, 0.282, 1.09, 2.44, green)
    b.pole(e * (tw / 2 - 0.41), 1.76, 2.06, 0.257, 2.95, alu)
    f.pole(e * (tw / 2 - 0.41), 0.67, 2.06, 0.367, 0.77, granite)
  }
  for (let i = -3; i <= 3; i++) {
    f.box(i, 3.032, 1.42, 0.038, 0.035, 2.4, alu)
    f.pole(i, 3.016, 2.02, 0.14, 0.04, cream)
  }
  for (let i = 0; i < 3; i++) {
    b.box(0, 0.075 + 0.15 * i, 1.59 - 0.185 * i, tw + 0.74 - 0.22 * i, 0.15, 3.4 - 0.37 * i, granite)
    f.box(0, 0.138 + 0.15 * i, 3.275 - 0.37 * i, tw + 0.74 - 0.22 * i, 0.027, 0.048, alu)
  }
  for (const edge of [-1, 1]) {
    const x = edge * (tw / 2 + 0.057)
    for (const dz of [1.44, 2.13]) {
      f.pole(x, 0.928, dz, 0.046, 0.975, alu)
      f.pole(x, 0.478, dz, 0.099, 0.068, slate)
    }
    f.pole(x, 1.41, 1.8, 0.058, 0.91, alu, pi / 2)
    f.pole(x, 1.194, 2.769, 0.058, 1.26, alu, pi / 2 + 0.4)
    f.pole(x, 0.577, 3.219, 0.046, 0.83, alu)
    f.pole(x, 0.178, 3.219, 0.099, 0.067, slate)
  }
  pillarBox(f, -2.26, 0.45, 0.81)
  b.finish()
  f.finish()
  function update(hour: number) {
    hours.rotation.z = (-(hour % 12) * pi) / 6
    minutes.rotation.z = -(hour % 1) * 2 * pi
  }
  update(7.25)
  return { root, update }
}
