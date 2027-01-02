import * as T from 'three'
import type { V } from './geometry'

// The shared atlas is generated once at startup. Bounds leave a gutter to
// prevent hair, skin and fabric from leaking across seams in lower mip levels.
const W = 1024,
  H = 512
const clamp = T.MathUtils.clamp
const tones = [0xcf9878, 0xe6b18e, 0xdca484]
export function skinTone(seed: number, role: string) {
  return role === 'steamer' ? 0xe4af88 : role === 'baker' ? 0xc99067 : tones[seed % tones.length]
}
export function complexion(_u: number, _v: number, p: V): [number, number] {
  return [(228 + 2460 * p[0]) / W, clamp(108 + 2380 * p[1], 10, 497) / H]
}
export function strand(u: number, v: number): [number, number] {
  return [(478 + 531 * u) / W, (251 + 243 * v) / H]
}

// The eye opening stays fixed. Translating these coordinates lets the iris
// slide behind the lids and keeps the limbal ring and corneal glints together.
const eyeX = 740,
  eyeY = 166,
  eyeScale = 6
export const pupilScale = [eyeScale / W, eyeScale / H]
export function eyeAtlas(x: number, y: number): [number, number] {
  return [(eyeX + eyeScale * x) / W, (eyeY + eyeScale * y) / H]
}

export function characterMaterial() {
  const pixels = new Uint8ClampedArray(W * H * 4)
  let seed = 31846
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return (seed >>> 8) / 16777216
  }
  const tile = Float32Array.from({ length: 4096 }, () => rand() - 0.5)
  const at = (x: number, y: number) => tile[(x & 63) + ((y & 63) << 6)]
  const noise = (x: number, y: number) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b
    const t = u * u * (3 - 2 * u),
      s = v * v * (3 - 2 * v)
    return (
      (1 - s) * (at(a, b) * (1 - t) + at(a + 1, b) * t) +
      s * (at(a, b + 1) * (1 - t) + at(a + 1, b + 1) * t)
    )
  }
  const soft = (d: number) => Math.exp(-d * d)
  for (let y = 0, n = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let light: number,
        red = 0,
        blue = 0
      if (x < 458) {
        // Approximate small capillary colour shifts, pores and uneven pigment
        // at three spatial scales. Keep them subtle in neutral daylight.
        const u = Math.abs(x - 228) / 2.46,
          v = (y - 108) / 2.38
        const freckle = soft((v - 49) / 15) * soft((u - 35) / 25)
        const flush = 7 * freckle + 5 * soft((v - 36) / 14) * soft(u / 18)
        const shade = soft((v - 67) / 10) * soft((u - 31) / 22)
        light =
          239 +
          noise(0.04 * x, 0.04 * y) * 8.8 +
          noise(0.16 * x, 0.16 * y) * 9 +
          noise(x * 0.63, y * 0.59) * 12 +
          (rand() - 0.5) * 7 -
          31 * soft((v - 110) / 45) * soft((u - 75) / 14) -
          15 * shade
        red = flush + shade * 4 + noise(0.096 * x, 0.096 * y) * 10
        blue = -flush * 0.76 + noise(0.037 * x, 0.037 * y) * 7
        if (rand() < 0.02 * freckle) light -= 18 + rand() * 24
      } else if (y >= 104 && y < 238 && x < 598) {
        // Loop pairs in the exposed rib knit at the top of the zipper.
        const rib = (x + 0.31 * Math.cos(y * 0.58)) * 1.08
        const loop = Math.cos(0.82 * y + 1.29 * Math.sin(rib))
        light = 215 + 19 * Math.cos(rib) + 9 * loop + 14 * noise(0.33 * x, 0.27 * y)
        red = 6
        blue = -6
      } else if (y >= 104 && y < 238) {
        const a = (x + 0.5 - eyeX) / eyeScale
        const b = (y + 0.5 - eyeY) / eyeScale
        const r = Math.hypot(a, b)
        if (r < 5.92) {
          const angle = Math.atan2(a, b)
          const fibers = noise(71 * angle, r * 0.78) * 34 + noise(39 * angle, r * 0.44) * 25
          const brown =
            T.MathUtils.smoothstep(r, 2.32, 2.75) * (1 - T.MathUtils.smoothstep(r, 4.95, 5.88))
          light = 18 + brown * (46 + fibers - 4.8 * b)
          red = 5 + brown * 22
          blue = 2 - brown * 20
        } else {
          light = 198 + noise(a * 0.55, b * 0.58) * 12
          red = 11
          blue = -1
        }
        const reflection = 311 * soft((a + 1.78) / 0.76) * soft((b - 1.22) / 0.64)
        const bounce = 104 * soft((a - 1.54) / 0.87) * soft((b + 1.92) / 0.35)
        light += reflection + bounce
      } else if (y < 104) {
        const weave = (x + 2 * y) % 4
        light =
          221 +
          weave * 4 +
          (rand() - 0.5) * 13 +
          noise(x * 0.17, y * 0.61) * 13 +
          noise(x * 0.034, y * 0.036) * 10
      } else {
        // Comb from the hairline toward the crown. Thin, irregular groups
        // cross one another, with a long highlight on the curved locks.
        const v = (y - 250) / 243
        const along = x + Math.sin(x * 0.089 + v * 6) * 1.3 + Math.sin(v * 4) * 5
        const sheen = soft((v - 0.66 - 0.12 * Math.sin(x * 0.067)) / 0.19)
        light =
          195 +
          89 * noise(along * 0.22, v * 2) +
          129 * noise(along * 1.21, v * 4) +
          67 * noise(along * 2.81, v * 8) +
          17 * noise(x * 0.1, v * 9) +
          sheen * 25 +
          (rand() - 0.5) * 13
        blue = 4 * sheen
      }
      pixels[n++] = light + red
      pixels[n++] = light
      pixels[n++] = light + blue
      pixels[n++] = 255
    }
  // Freckles are distributed over the cheeks instead of speckling the eyes.
  for (let k = 0; k < 102; k++) {
    const a = 228 + (k % 2 ? -1 : 1) * (43 + rand() * 103)
    const b = 221 + (rand() + rand() - 1) * 44
    const r = 0.3 + rand() * 1.53
    for (let y = Math.floor(b) - 3; y <= b + 3; y++)
      for (let x = Math.floor(a) - 3; x <= a + 3; x++) {
        const falloff = soft(Math.hypot(x - a, y - b) / r)
        const index = (y * W + x) * 4
        pixels[index] -= 16 * falloff
        pixels[index + 1] -= 33 * falloff
        pixels[index + 2] -= 39 * falloff
      }
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), W, H)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const rough = new Uint8Array(64 * 32 * 4)
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 64; x++) {
      const u = (16 * x + 8 - 228) / 2.46,
        v = (16 * y + 8 - 108) / 2.38
      const value =
        x < 29
          ? 208 - 37 * soft(u / 19) * soft((v - 49) / 33)
          : y < 7 || (x < 38 && y < 15)
            ? 227
            : y < 15
              ? 158
              : 196
      rough.set([255, value, 0, 255], (64 * y + x) * 4)
    }
  const roughnessMap = new T.DataTexture(rough, 64, 32)
  roughnessMap.magFilter = roughnessMap.minFilter = T.LinearFilter
  roughnessMap.needsUpdate = true
  // Supply the packed glTF G/B channels directly. Keep the same texture
  // on both slots so the exporter can consume its raw byte data.
  return new T.MeshStandardMaterial({
    map,
    roughnessMap,
    metalnessMap: roughnessMap,
    roughness: 1,
    vertexColors: true,
    side: T.DoubleSide,
  })
}

const textile = characterMaterial()
export function finishCharacter(mesh: T.Mesh, skinOnly = false) {
  const { position, skinIndex, uv } = mesh.geometry.attributes
  const coords = uv ?? new T.BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    if (coords.getX(i)) continue
    const face = skinOnly || skinIndex?.getX(i) === 1 || skinIndex?.getX(i) === 2
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const u = x + 0.52 * z
    if (face) {
      coords.setXY(i, clamp(228 + u * 1666, 12, 439) / W, clamp(47 + (y + 0.34 * z) * 170, 5, 94) / H)
      continue
    }
    coords.setXY(i, clamp(742 + u * 604, 475, 1004) / W, clamp(30 + (y + 0.26 * z) * 86, 8, 88) / H)
  }
  if (!uv) mesh.geometry.setAttribute('uv', coords)
  mesh.material = textile
  return mesh
}
