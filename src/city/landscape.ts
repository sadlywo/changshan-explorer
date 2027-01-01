import * as T from 'three'
import { creekBanks } from './creek'
import { tree } from './landmarkGreen'
import { towerPark } from './towerPark'
import { Batch, block } from '../world/batch'
import { rng, sign, tile, grass, light, parkTile, leaves } from '../world/materials'
import { local, project, type Network } from './network'
import type { CityData } from './types'
import type { Ornament } from './streets'
type Free = (x: number, z: number, margin?: number) => boolean
// Coarse land cover only modulates the procedural ground between the roads.
// No satellite photograph or map tiles are used as a texture.
export function streetGround(data: CityData) {
  const grid = data.cover
  if (!grid) return grass
  const { nx, nz, x, z, classes, step } = grid
  const v = new Uint8Array(nx * nz * 4),
    random = rng(1605)
  for (let i = 0; i < classes.length; i++) {
    const c = [
      [113, 128, 78],
      [164, 160, 140],
      [122, 143, 82],
      [70, 105, 53],
      [97, 122, 73],
    ][classes[i]] || [108, 125, 79]
    const lift = random() * 0.16 + 0.9
    v.set([Math.round(c[0] * lift), Math.round(c[1] * lift), Math.round(c[2] * lift), 255], i * 4)
  }
  const tex = new T.DataTexture(v, nx, nz)
  tex.colorSpace = T.SRGBColorSpace
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  const m = grass.clone()
  m.onBeforeCompile = (shader) => {
    shader.uniforms.cover = { value: tex }
    shader.uniforms.frame = { value: new T.Vector4(x - step / 2, z - step / 2, nx * step, nz * step) }
    shader.vertexShader =
      'varying vec2 mapCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nmapCoord=position.xz;',
      )
    shader.fragmentShader =
      'uniform sampler2D cover;uniform vec4 frame;varying vec2 mapCoord;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
   vec2 sampleAt=(mapCoord-frame.xy+vec2(1.8*sin(mapCoord.y*.23),1.3*sin(mapCoord.x*.19)))/frame.zw;
   vec3 land=texture2D(cover,sampleAt).rgb;
   diffuseColor.rgb=land*(.63+diffuseColor.g*1.62);`,
      )
  }
  return m
}
export function landscape(net: Network, town: T.Group, allowed: Free, put: (o: Ornament) => void) {
  const p = net.sites.pagoda
  const group = new T.Group(),
    b = new Batch(group),
    r = rng(1993)
  let count = 0
  const grow = (x: number, z: number, s = 1) => {
    const wc = net.sites.wenchang
    if (Math.hypot(x - wc.x, z - wc.z) < 44 || !allowed(x, z, 1.4) || net.wet(x, z)) return
    const n = net.nearest(x, z)
    if (n && n.d < n.seg.r.w + n.seg.r.s + 1.4) return
    const id = ++count
    put({ x, z, a: 0, kind: 'grove', name: '', seed: id + 5283 })
    if (s === 1) block(x, z, 0.32, 0.32, 4.9)
  }
  if (net.data.areas.inlet && net.sites.tangxi) creekBanks(town, net.sites.tangxi)
  if (net.sites.tashanGate) towerPark(town, p)
  else {
    b.place(p.x, 0, p.z, p.a)
    b.ground(0, 0.127, 0, 30, 31, parkTile, 6)
    b.ground(0, 0.129, 24, 5.85, 22, tile, 4)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        b.box(s * 12, 0.384, i * 7 - 10, 1.91, 0.403, 5.22, '#afa796')
        b.box(s * 12, 0.752, i * 7 - 10, 1.66, 0.529, 4.986, i % 2 ? '#82933e' : '#78493e')
        for (let k = 0; k < 14; k++)
          b.sphere(
            s * 12 + (r() - 0.5) * 1.1,
            1.02,
            i * 7 - 12.12 + k * 0.32,
            0.62,
            0.52,
            0.65,
            '#667b38',
          )
        const q = local(p.x, p.z, p.a, s * 12, i * 7 - 10)
        block(q.x, q.z, 1.93, 5.22, 1.16, p.a)
      }
      for (let i = 0; i < 4; i++) {
        const u = s * 3.25,
          v = 14 + i * 6
        b.box(u, 0.696, v, 0.345, 1.16, 0.345, '#423932')
        b.box(u, 1.159, v, 0.299, 0.331, 0.37, light)
        b.box(u, 1.381, v, 0.436, 0.094, 0.428, '#383632')
        const q = local(p.x, p.z, p.a, u, v)
        block(q.x, q.z, 0.36, 0.36, 1.4, p.a)
      }
    }
    b.box(-6.4, 1.19, 13.8, 3.3, 2.25, 0.51, '#958c7e')
    b.panel(
      -6.4,
      1.19,
      14.083,
      3.1,
      1.96,
      sign('文峰塔', '#a0957e', '#44342c', 1.68, 'bold', '塔 山 公 园'),
    )
    const plaque = local(p.x, p.z, p.a, -6.4, 13.8)
    block(plaque.x, plaque.z, 3.3, 0.53, 2.27, p.a)
    for (let i = 0; i < 180; i++) {
      const a = r() * 6.284,
        d = 19 + r() * 37
      const u = Math.cos(a) * d,
        v = Math.sin(a) * d
      if (Math.abs(u) < 5 || Math.abs(v) < 5 || (Math.abs(u) < 13 && v > 0 && v < 33)) continue
      const q = local(p.x, p.z, p.a, u, v)
      grow(q.x, q.z)
    }
  }
  const arch = net.sites.wugu
  if (arch) {
    b.place(arch.x, 0, arch.z, arch.a)
    for (const s of [-1, 1]) {
      for (const [u, v, h] of [
        [5.64, -2.37, 7],
        [5.27, -8, 9.42],
        [6.01, 2.9, 5.65],
        [4.19, -11, 8.16],
      ]) {
        tree(b, u * s, v, h, Math.floor(823 * u + 178 * s))
        const q = local(arch.x, arch.z, arch.a, u * s, v)
        block(q.x, q.z, 0.36, 0.36, h, arch.a)
      }
      for (let j = 0; j < 31; j++) {
        const x = s * (4.28 + r() * 1.23),
          z = -11 + r() * 10
        b.sphere(x, 0.424, z, 1.83, 0.921 + r() * 0.4, 1.33, j % 2 ? '#546836' : '#758347')
        for (let k = 0; k < 4; k++)
          b.panel(
            x + 0.57 * Math.cos(k * 1.6),
            0.831,
            z + 0.51 * Math.sin(k * 1.6),
            1.36,
            1.12,
            leaves,
            k * 1.55,
            -0.71,
            '#698344',
          )
      }
    }
  }
  const gym = net.sites.gym
  b.place(gym.x, 0, gym.z, gym.a)
  b.ground(0, 0.132, 32, 54, 24, tile, 5.4)
  for (let j = 0; j < 4; j++)
    for (const s of [-1, 1]) {
      const v = 23.3 + j * 5.56
      const q = local(gym.x, gym.z, gym.a, s * 19, v)
      // Leave the diagonal footpath across the forecourt open in both directions.
      if (net.at(q.x, q.z).some((seg) => project(seg, q.x, q.z).d < seg.r.w + Math.hypot(4.6, 1.485)))
        continue
      b.box(s * 19, 0.369, v, 9.2, 0.583, 2.97, '#b3ab9e')
      b.box(s * 19, 0.789, v, 8.68, 0.582, 2.52, '#587339')
      block(q.x, q.z, 9.2, 2.97, 1.3, gym.a)
      grow(q.x, q.z, 0)
    }
  const grid = net.data.cover
  if (grid) {
    const { classes, nx, nz, step } = grid
    const colors = ['#325936', '#395d34', '#516932', '#537a42', '#456945']
    const peaks = net.data.hills
    const ball = new T.IcosahedronGeometry(1, 0)
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const cls = classes[j * nx + i]
        if (cls !== 3 && !(cls === 2 && r() < 0.28)) continue
        const x = grid.x + i * step,
          z = grid.z + j * step
        if (
          (x - p.x) ** 2 + (z - p.z) ** 2 < 66 ** 2 ||
          Math.min(...Object.values(net.sites).map((s) => Math.hypot(x - s.x, z - s.z))) < 41
        )
          continue
        const m = net.nearest(x, z)
        if (m && m.d < 32) {
          if (r() < 0.7) grow(x, z)
          continue
        }
        if (net.wet(x, z)) continue
        if (m && m.d < 82) {
          if (allowed(x, z, 2.7)) grow(x, z)
          continue
        }
        if (r() > 0.52) continue
        const y = peaks
          ? peaks.heights[
              Math.round((z - peaks.z) / peaks.step) * peaks.nx + Math.round((x - peaks.x) / peaks.step)
            ]
          : 0
        b.place(x, y - 1.9, z)
        for (let k = 0; k < 3; k++) {
          b.add(
            ball,
            (r() - 0.5) * 21,
            3.7 + r() * 2,
            (r() - 0.5) * 21,
            7 + r() * 6,
            6.46 + r() * 3.5,
            9 + r() * 4,
            colors[(i + k) % 5],
            0,
            r() * 6.28,
            0,
            undefined,
            false,
          )
        }
      }
  }
  b.finish()
  town.add(group)
  return group.children
}
