import * as T from 'three'
import { irisCenter, pupilScale } from './fabric'

export type Span = { start: number; end: number }

// Pause on a fixation, then look away. The fast eye target and the slower
// head follow the same timed path. Velocities vanish at both ends of a turn.
function fixation(t: number, seed: number, lead: number, duration: number) {
  const phase = (t + seed * 0.871 + lead) % (8 + (seed % 7) * 0.35)
  const ramp = (start: number) => T.MathUtils.smoothstep(phase, start, start + duration)
  const turn = seed % 2 === 0 ? 1 : -1
  return turn * (ramp(0.82) - ramp(2.21) - 0.82 * (ramp(4.45) - ramp(6.11)))
}

export function lookAround(t: number, seed: number) {
  return fixation(t, seed, -0.085, 0.54)
}

// Only cache mobile vertices, only when a face first gets close to a camera.
// Skin, eyebrow hairs and lip margins deform together, excluding spectacles.
// Geometry stays in bind space with exactly the same skeleton and draw count.
function muscles(position: T.BufferAttribute, span: Span) {
  const deltas: number[] = []
  const soft = (x: number) => Math.exp(-x * x)
  for (let i = span.start; i < span.end; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const u = Math.abs(x * 1000),
      v = y * 1000
    if (z > -0.046 || u > 62 || v < -6 || v > 111) continue
    const corner = soft((u - 23) / 12) * soft((v - 12) / 13)
    const cheek = soft((u - 36) / 17) * soft((v - 43) / 18)
    const brow = soft((u - 29) / 24) * soft((v - 90) / 9)
    if (corner + cheek + brow < 0.058) continue
    const side = Math.sign(x)
    deltas.push(
      i,
      x,
      y,
      z,
      side * corner * 0.00152,
      (corner * 0.00247 + cheek * 0.00151) * (1 + side * 0.104),
      corner * 0.00082 - cheek * 0.00094,
      brow * (0.00174 + side * 0.00056),
    )
  }
  const weights = new Float32Array(deltas)
  return (smile: number, arch: number) => {
    for (let j = 0; j < weights.length; j += 8) {
      position.setXYZ(
        weights[j],
        weights[j + 1] + weights[j + 4] * smile,
        weights[j + 2] + weights[j + 5] * smile + weights[j + 7] * arch,
        weights[j + 3] + weights[j + 6] * smile,
      )
    }
    position.addUpdateRange(span.start * 3, (span.end - span.start) * 3)
    position.needsUpdate = true
  }
}

export function faceAnimation(mesh: T.Mesh, pupils: Span[], seed: number, span?: Span) {
  const { uv, position } = mesh.geometry.attributes
  if (!(uv instanceof T.BufferAttribute && position instanceof T.BufferAttribute))
    throw new Error('Missing face attributes')
  const eyes = pupils.map(({ start, end }) => ({ start, rest: uv.array.slice(2 * start, 2 * end) }))
  let move: ReturnType<typeof muscles> | undefined
  let clock = 0,
    last = -1,
    lastSmile = -1,
    lastBrow = -1,
    lastX = 0,
    lastY = 0,
    aperture = 1,
    previousAperture = 1
  const from = new T.Vector3(),
    to = new T.Vector3()
  // WebGL uploads the changed ranges at the next render. Invisible actors,
  // distant pedestrians and crowd impostors never generate facial uploads.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (
      from
        .setFromMatrixPosition(camera.matrixWorld)
        .distanceToSquared(to.setFromMatrixPosition(mesh.matrixWorld)) > 49
    )
      return
    let x: number, y: number
    if (span) {
      if (Math.abs(clock - last) < 1 / 30) return
      last = clock
      const aim = fixation(clock, seed, 0.039, 0.09)
      const turn = lookAround(clock, seed)
      x = aim * 1.38 + (aim - turn) * 1.26 + 0.18 * Math.sin(clock * 5.32 + seed)
      y = 0.4 * Math.sin(clock * 1.31 + seed) + 0.59 * aim
      const smile = T.MathUtils.smoothstep(turn * (seed % 2 ? -1 : 1), -0.14, 0.99)
      const arch = 0.8 * Math.abs(aim) + 0.14 * Math.cos(clock * 1.49 + seed)
      if (Math.abs(smile - lastSmile) + Math.abs(arch - lastBrow) > 0.042) {
        move ??= muscles(position, span)
        move(smile, arch)
        lastSmile = smile
        lastBrow = arch
      }
    } else {
      // The counter staff have independent head pivots. Follow their working
      // posture toward the utensils, without adding a second animation clock.
      const head = mesh.parent?.parent
      if (!head) return
      x = T.MathUtils.clamp(head.rotation.y * 6, -2.35, 2.35)
      y = T.MathUtils.clamp(
        0.42 + 4.8 * (head.parent?.rotation.x ?? 0.14) - head.rotation.x * 4,
        -0.25,
        1.89,
      )
    }
    const open = span ? aperture : mesh.scale.y
    if (Math.abs(lastX - x) + Math.abs(lastY - y) < 0.032 && Math.abs(open - previousAperture) < 0.006)
      return
    previousAperture = open
    // Close from the top, clipping the iris at a constant physical radius.
    // The skin carries a curved lash shadow for full closure.
    const dy = (y - (span ? 1.96 : 0) * (1 - open)) * pupilScale[1]
    lastX = x
    lastY = y
    for (const { start, rest } of eyes) {
      for (let j = 0; j < rest.length; j += 2)
        uv.setXY(
          start + j / 2,
          rest[j] + x * pupilScale[0],
          irisCenter + (rest[j + 1] - irisCenter) * open + dy,
        )
      uv.addUpdateRange(start * 2, rest.length)
    }
    uv.needsUpdate = true
  }
  return (t: number, opening = 1) => {
    clock = t
    aperture = opening
  }
}
