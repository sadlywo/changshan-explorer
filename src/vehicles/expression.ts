import * as T from 'three'
import { irisCenter, pupilScale } from './fabric'

export type Span = { start: number; end: number }
type FaceSpan = Span & {
  lower: number
  upper: number
  inside: number
  columns: number
  rings: number
  halfWidth: number
}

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
function muscles(position: T.BufferAttribute, span: FaceSpan) {
  const deltas: number[] = []
  const soft = (x: number) => Math.exp(-x * x)
  for (let i = span.start; i < span.end; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const u = Math.abs(x * 1000),
      v = y * 1000
    if (z > -0.022 || u > 62 || v < -35 || v > 111) continue
    const corner = soft((u - 23) / 15.5) * soft((v - 12) / 13)
    const cheek = soft((u - 36) / 17) * soft((v - 43) / 18)
    const brow = soft((u - 29) / 24) * soft((v - 90) / 9)
    // Weight the chin and lower lip separately. The skin below the
    // vermilion moves with the mandible, fading toward the jaw hinge.
    const side = Math.sign(x)
    const full = Math.max(0, 1 - (u / span.halfWidth) ** 2) ** 2.14
    const ala = soft((u - 11) / 6.1) * soft((v - 36) / 6.9)
    const chin = soft(u / 39) * (1 - T.MathUtils.smoothstep(v, -6, 12))
    let release = -1.62 * chin
    if (i >= span.lower) {
      const origin = i >= span.inside ? span.inside : i >= span.upper ? span.upper : span.lower
      const ring = Math.floor((i - origin) / (span.columns + 1))
      if (i >= span.inside) release = (-2.18 + ring * 0.65) * full
      else
        release = T.MathUtils.lerp(
          (i >= span.upper ? 0.42 : -2.18) * full,
          release,
          (ring / span.rings) ** 1.42,
        )
    }
    if (corner + cheek + brow + Math.abs(release) + ala < 0.046) continue
    deltas.push(
      i,
      x,
      y,
      z,
      side * corner * 0.00152,
      (corner * 0.00234 + cheek * 0.00151) * (1 + side * 0.104),
      corner * 0.00082 - cheek * 0.00094,
      brow * (0.00174 + side * 0.00056),
      release * 0.001,
      chin * 0.00029,
      side * ala * 0.00046,
    )
  }
  const weights = new Float32Array(deltas)
  return (smile: number, arch: number, breath: number) => {
    for (let j = 0; j < weights.length; j += 11) {
      position.setXYZ(
        weights[j],
        weights[j + 1] + weights[j + 4] * smile + weights[j + 10] * breath,
        weights[j + 2] + weights[j + 5] * smile + weights[j + 7] * arch + weights[j + 8] * breath,
        weights[j + 3] + weights[j + 6] * smile + weights[j + 9] * breath,
      )
    }
    position.addUpdateRange(span.start * 3, (span.end - span.start) * 3)
    position.needsUpdate = true
  }
}

export function faceAnimation(mesh: T.Mesh, pupils: Span[], seed: number, span?: FaceSpan) {
  const { uv, position } = mesh.geometry.attributes
  if (!(uv instanceof T.BufferAttribute && position instanceof T.BufferAttribute))
    throw new Error('Missing face attributes')
  const eyes = pupils.map(({ start, end }) => ({ start, rest: uv.array.slice(2 * start, 2 * end) }))
  let move: ReturnType<typeof muscles> | undefined
  let clock = 0,
    last = -1,
    lastSmile = -1,
    lastBrow = -1,
    lastBreath = -1,
    lastX = 0,
    lastY = 0,
    aperture = 1,
    lidOffset = 0,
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
      // Follow the torso's breathing phase. The lower lip relaxes on
      // exhalation with a wider release at the peak of a smile.
      const exhale = T.MathUtils.smoothstep(-Math.cos(clock * 2.1 + seed), -0.72, 0.92)
      const breath = exhale * (0.46 + 0.54 * smile)
      if (
        Math.abs(smile - lastSmile) + Math.abs(arch - lastBrow) > 0.042 ||
        Math.abs(breath - lastBreath) > 0.022
      ) {
        move ??= muscles(position, span)
        move(smile, arch, breath)
        lastBreath = breath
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
    const dy = (y + lidOffset) * pupilScale[1]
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
  return (t: number, opening = 1, offset = 0) => {
    lidOffset = offset
    clock = t
    aperture = opening
  }
}
