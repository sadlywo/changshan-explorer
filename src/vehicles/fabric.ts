import * as T from 'three'
import type { V } from './geometry'

// The shared atlas is generated once at startup. Bounds leave a gutter to
// prevent hair, skin and fabric from leaking across seams in lower mip levels.
const W = 1024,
  H = 512
const clamp = T.MathUtils.clamp
const tones = [0xcd977d, 0xe5b198, 0xdaa58d]
export function skinTone(seed: number, role: string) {
  return role === 'steamer' ? 0xe4af88 : role === 'baker' ? 0xc99067 : tones[seed % tones.length]
}
export function complexion(_u: number, _v: number, p: V): [number, number] {
  // Gradually roll the cheek UVs around the ear. A planar projection
  // stretches a single column of pores into stripes in a side view.
  const x = Math.abs(p[0]),
    side = T.MathUtils.smoothstep(x, 0.033, 0.066)
  const wrap = x + side * (0.34 * clamp(p[2] + 0.056, 0, 0.067) - 0.15 * x)
  return [clamp(228 + 2460 * Math.sign(p[0]) * wrap, 8, 450) / W, clamp(108 + 2380 * p[1], 10, 497) / H]
}
// Keep physical thread spacing similar along sleeves, trouser legs and
// the torso. Four mirrored repeats around a ring avoid an abrupt UV seam.
export function cloth(u: number, _v: number, p: V): [number, number] {
  const across = Math.abs(2 * ((u * 2) % 1) - 1)
  return [clamp(537 + 809 * p[1], 470, 1009) / W, (8 + 83 * across) / H]
}
export function strand(u: number, v: number): [number, number] {
  return [(478 + 531 * u) / W, (290 + 204 * v) / H]
}

// The alpha gradient at the foot of the hair tile represents very fine
// strands. The opaque section also supplies the bun and swept-back hair.
export function roots(u: number, t: number): [number, number] {
  const y = t < 0.125 ? 245 + 304 * t : 283 + 240 * (t - 0.125)
  return [(478 + 531 * Math.abs(2 * ((2 * u) % 1) - 1)) / W, y / H]
}

// Translating these coordinates lets the iris
// slide behind the lids and keeps the limbal ring and corneal glints together.
const eyeX = 740,
  eyeY = 166,
  eyeScale = 6
export const irisCenter = eyeY / H
export const pupilScale = [eyeScale / W, eyeScale / H]
export function eyeAtlas(x: number, y: number): [number, number] {
  return [(eyeX + eyeScale * x) / W, (eyeY + eyeScale * y) / H]
}

export function lipAtlas(u: number, v: number): [number, number] {
  return [(890 + u * 118) / W, (116 + 103 * v) / H]
}

// A half-size tangent-space map lets the light move across pores, threads
// and hair. Sample intra-tile differences only: a skin-to-fabric edge is
// a UV seam, not a physical ridge. All characters share this map in glTF.
function surfaceNormals(pixels: Uint8ClampedArray) {
  const w = W / 2,
    h = H / 2
  const normals = new Uint8ClampedArray(w * h * 4)
  const at = (x: number, y: number) => pixels[(y * W + x) * 4 + 1]
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = i * 2,
        y = j * 2
      let s = 0
      if (x > 4 && x < 454 && y > 4 && y < 508) s = 0.0101
      if (x > 466 && x < 1020) {
        if (y > 244 && y < 508) s = 0.0034
        if (y > 4 && y < 100) s = 0.006
        if (y > 110 && y < 228) s = x < 593 ? 0.0074 : x > 881 ? 0.0045 : 0
      }
      const dx = s * (at(x + 1, y) - at(x, y)),
        dy = s * (at(x, y + 1) - at(x, y))
      const scale = 127.5 / Math.sqrt(1 + dx * dx + dy * dy)
      const k = 4 * (j * w + i)
      normals[k] = 127.5 - scale * dx
      normals[k + 1] = 127.5 + scale * dy
      normals[k + 2] = 127.5 + scale
      normals[k + 3] = 255
    }
  const texture = new T.DataTexture(new Uint8Array(normals.buffer), w, h)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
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
        coverage = 255,
        red = 0,
        blue = 0
      if (x < 458) {
        // Approximate small capillary colour shifts, pores and uneven pigment
        // at three spatial scales. Keep them subtle in neutral daylight.
        const u = Math.abs(x - 228) / 2.46,
          v = (y - 108) / 2.38
        const freckle = soft((v - 49) / 15) * soft((u - 35) / 25)
        const flush = 6.3 * freckle + 5.2 * soft((v - 36) / 14) * soft(u / 18)
        const shade = soft((v - 67) / 10) * soft((u - 31) / 22)
        light =
          244 +
          noise(0.04 * x, 0.04 * y) * 7.6 +
          noise(0.16 * x, 0.16 * y) * 6.8 +
          noise(x * 0.63, y * 0.59) * 9 +
          (rand() - 0.5) * 7 -
          31 * soft((v - 110) / 45) * soft((u - 75) / 14) -
          11 * shade
        red = flush + shade * 4 + noise(0.096 * x, 0.096 * y) * 10
        blue = 4.7 * shade - flush * 0.47 + noise(0.037 * x, 0.037 * y) * 7
        if (rand() < 0.015 * freckle) light -= 14 + rand() * 21
      } else if (y >= 104 && y < 238 && x < 598) {
        // Loop pairs in the exposed rib knit at the top of the zipper.
        const rib = (x + 0.31 * Math.cos(y * 0.58)) * 1.08
        const loop = Math.cos(0.82 * y + 1.29 * Math.sin(rib))
        light = 215 + 19 * Math.cos(rib) + 9 * loop + 14 * noise(0.33 * x, 0.27 * y)
        red = 6
        blue = -6
      } else if (y >= 104 && y < 238 && x > 878) {
        const t = (x - 949) / 59,
          f = (y - 116) / 103
        const crease = noise(x * 0.69 + 6 * t * f, y * 0.044)
        light = 244 + 35 * crease + 10 * noise(x * 0.51, y * 0.59)
        red = 3
        blue = -4
      } else if (y >= 104 && y < 238) {
        const a = (x + 0.5 - eyeX) / eyeScale
        const b = (y + 0.5 - eyeY) / eyeScale
        const r = Math.hypot(a, b)
        if (r < 6.04) {
          const angle = Math.atan2(a, b)
          const fibers = noise(71 * angle, r * 0.78) * 34 + noise(39 * angle, r * 0.44) * 25
          const brown =
            T.MathUtils.smoothstep(r, 2.28, 2.68) * (1 - T.MathUtils.smoothstep(r, 4.98, 5.84))
          light = 12 + brown * (42 + fibers - 6.4 * b)
          red = 2 + brown * 17
          blue = 2 - brown * 20
        } else {
          light = 197 + noise(a * 0.55, b * 0.58) * 13 - 38 * soft((r - 5.92) / 0.72)
          red = 11
          blue = -1
        }
        const reflection =
          347 * soft((a + 1.72) / 0.82) * soft((b - 1.2) / 0.77) +
          131 * soft((a + 2.79) / 0.34) * soft((b - 0.89) / 0.3)
        const bounce = 85 * soft((a - 1.54) / 0.81) * soft((b + 1.92) / 0.37)
        light += reflection + bounce
      } else if (y < 104) {
        const weave = (x + 2 * y) % 4
        light =
          218 +
          weave * 6 +
          (rand() - 0.5) * 21 +
          noise(x * 0.17, y * 0.61) * 21 +
          noise(x * 0.034, y * 0.036) * 13
      } else {
        // Comb from the hairline toward the crown. Thin, irregular groups
        // cross one another, with a long highlight on the curved locks.
        const v = (y - 247) / 247
        const along = x + Math.sin(x * 0.089 + v * 6) * 1.3 + Math.sin(v * 4) * 5
        const sheen = soft((v - 0.56 - 0.11 * Math.sin(x * 0.087)) / 0.17)
        if (y >= 241 && y < 285) {
          const hair = along + 0.51 * Math.sin(x * 0.046 + v * 16)
          const length =
            262 +
            10 * noise(hair * 0.112, 0.5) +
            15 * noise(hair * 0.56, 1.3) +
            24 * noise(hair * 0.988, 0.86)
          coverage = 255 * T.MathUtils.smoothstep(y, length - 2.3, length + 2.6)
        }
        light =
          177 +
          99 * noise(along * 0.133, v * 1.5) +
          134 * noise(along * 0.67, v * 3) +
          116 * noise(along * 1.47, v * 6) +
          28 * noise(x * 0.1, v * 9) +
          sheen * 39 +
          (rand() - 0.5) * 13
        blue = 4 * sheen
      }
      pixels[n++] = light + red
      pixels[n++] = light
      pixels[n++] = light + blue
      pixels[n++] = coverage
    }
  // Freckles are distributed over the cheeks instead of speckling the eyes.
  for (let k = 0; k < 102; k++) {
    const a = 228 + (k % 2 ? -1 : 1) * (43 + rand() * 103)
    const b = 221 + (rand() + rand() - 1) * 44
    const r = 0.35 + rand() * 1.41
    for (let y = Math.floor(b) - 3; y <= b + 3; y++)
      for (let x = Math.floor(a) - 3; x <= a + 3; x++) {
        const falloff = soft(Math.hypot(x - a, y - b) / r)
        const index = (y * W + x) * 4
        pixels[index] -= 16 * falloff
        pixels[index + 1] -= 27 * falloff
        pixels[index + 2] -= 33 * falloff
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
          ? 186 -
            44 * soft(u / 19) * soft((v - 49) / 33) -
            27 * soft(u / 51) * soft((v - 111) / 20) -
            15 * soft((Math.abs(u) - 42) / 18) * soft((v - 54) / 16)
          : y < 7 || (x < 38 && y < 15)
            ? 227
            : y < 15
              ? x >= 55
                ? 176
                : 128
              : 161
      rough.set([255, value, 0, 255], (64 * y + x) * 4)
    }
  const roughnessMap = new T.DataTexture(rough, 64, 32)
  roughnessMap.magFilter = roughnessMap.minFilter = T.LinearFilter
  roughnessMap.needsUpdate = true
  // Supply the packed glTF G/B channels directly. Keep the same texture
  // on both slots so the exporter can consume its raw byte data.
  return new T.MeshStandardMaterial({
    map,
    alphaTest: 0.46,
    roughnessMap,
    normalMap: surfaceNormals(pixels),
    // Derivative tangents in Three.js use the opposite bitangent to glTF.
    // Store glTF-oriented green directly so export can reuse the raw bytes.
    normalScale: new T.Vector2(1, -1),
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
  const skinBones =
    mesh instanceof T.SkinnedMesh
      ? mesh.skeleton.bones.map(
          (b) => b.name === 'head' || b.name === 'eyelids' || b.name.startsWith('hand'),
        )
      : []
  for (let i = 0; i < position.count; i++) {
    if (coords.getX(i)) continue
    const face = skinOnly || (skinIndex && skinBones[skinIndex.getX(i)])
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
