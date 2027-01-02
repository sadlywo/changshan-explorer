import * as T from 'three'
import { riverUniforms, reflectionHeader } from './showers'
import { streetGround } from './landscape'
import { surface, rng } from '../world/materials'
import { asphalt, pavers } from './roadFinish'
import type { CityData, Point } from './types'

function geom(positions: number[], tris: number[], uvs: number[], colors?: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (uvs.length) g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(tris)
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
function sheet(parts: Point[][][], y: number, size: number) {
  const v: number[] = [],
    faces: number[] = [],
    uv: number[] = []
  for (const loops of parts) {
    const rings = loops.map((r) => r.map(([x, z]) => new T.Vector2(x, z)))
    if (rings[0].length < 3) continue
    const tri = T.ShapeUtils.triangulateShape(rings[0], rings.slice(1)),
      offset = v.length / 3
    for (const ring of rings)
      for (const { x, y: z } of ring) {
        v.push(x, y, z)
        uv.push(x / size, -z / size)
      }
    for (const [a, b, c] of tri) faces.push(offset + c, offset + b, offset + a)
  }
  return geom(v, faces, uv)
}
function edge(rings: Point[][], y: number, height: number) {
  const v: number[] = [],
    faces: number[] = [],
    uv: number[] = []
  for (const pts of rings)
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i],
        [u, t] = pts[(i + 1) % pts.length]
      const d = Math.hypot(x - u, z - t),
        j = v.length / 3
      v.push(x, y, z, x, y + height, z, u, y, t, u, y + height, t)
      faces.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
      uv.push(0, 0, 0, height / 4, d / 4, 0, d / 4, height / 4)
    }
  return geom(v, faces, uv)
}
export function terrain(town: T.Group, data: CityData) {
  const bridge = data.places.find(([id]) => id === 'tangxi')
  const water = new T.ShaderMaterial({
    defines: bridge ? { STONE_BRIDGE: 1 } : {},
    uniforms: {
      ...riverUniforms,
      origin: { value: bridge ? new T.Vector2(bridge[1], bridge[2]) : new T.Vector2() },
      clock: { value: 0 },
      evening: { value: 0 },
    },
    side: T.DoubleSide,
    vertexShader: `varying vec3 pos;
  void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      reflectionHeader +
      `varying vec3 pos;
  uniform float clock,evening;
  uniform vec2 origin;
  void main(){
    vec2 p=pos.xz; vec3 eye=normalize(cameraPosition-pos);
    p+=vec2(1.62*sin(p.y*.65+p.x*.2+clock*.22),.776*sin(p.x*1.04-clock*.44));
    float a=sin(p.y*5.3+clock*1.7+cos(p.x*.75+clock*.52)*2.);
    float b=cos(p.x*2.41+sin(p.y*4.1+clock*1.15)+p.y*9.3-clock);
    float c=cos(p.x*1.66+sin(p.y*.6)+p.y*2.4+clock*.76);
    vec3 n=normalize(vec3(a*.032+c*.019,1.,b*.057+c*.037));
    vec3 reflected=reflect(-eye,n);
    vec3 tint=mix(vec3(.041,.22,.22),vec3(.029,.094,.13),evening);
    vec3 sky=mix(vec3(.52,.72,.82),vec3(.87,.45,.24),evening);
    tint=mix(tint,sky,pow(1.-clamp(dot(eye,n),0.,1.),3.)*.88);
    float light=pow(max(0.,dot(reflected,normalize(vec3(-.76+evening*1.61,.24,.48)))),140.);
    tint+=vec3(1.,.86,.6)*light*.85+vec3(.35,.55,.60)*max(0.,a*b*c)*.12;
    tint=mix(tint,mix(vec3(.61,.71,.75),vec3(.55,.31,.18),evening),smoothstep(145.,720.,length(cameraPosition-pos)));
    if (reflectRiver>.0&&pos.y>-4.05) {
      vec4 image=reflectedScene(pos,vec2(a*.003,b*.009+.003*c));
      tint=mix(tint,image.rgb*vec3(.81,.95,.96),image.a*.67*(1.-smoothstep(.41,.98,eye.y)));
    }
    tint*=1.-.49*nightfall;
    #ifdef STONE_BRIDGE
      // Intersect a reflected ray with the near parapet and arch soffits.
      // The water can show the three spans without a second scene pass.
      vec2 q=pos.xz-origin;
      if(abs(q.x)<66. && abs(q.y)<28.){
        tint*=mix(.52,1.,smoothstep(1.,9.,abs(q.x)));
        float t=(q.x-sign(q.x)*3.79)/(eye.x+.00001);
        vec2 hit=vec2(q.y-t*eye.z,pos.y+t*eye.y)+.18*vec2(b,c)+.12*vec2(a,b);
        float span=mod(hit.x+8.,16.)-8.;
        float soffit=-7.43+sqrt(max(0.,40.96-span*span));
        if(t>0.&&abs(hit.x)<24.&&hit.y<.4&&hit.y>soffit){
          vec3 stone=vec3(.158,.094,.067)*(.81+.22*a-.19*evening);
          tint=mix(tint,stone,.66*(1.-smoothstep(52.,66.,abs(q.x))));
        }
      }
    #endif
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
  }`,
  })
  const add = (g: T.BufferGeometry, m: T.Material, shadow = true) => {
    const obj = new T.Mesh(g, m)
    obj.receiveShadow = shadow
    town.add(obj)
  }
  const darkGrass = surface('#516935', 'grass')
  const defs: Record<string, [number, number, T.Material]> = {
    grass: [0.008, 11, streetGround(data)],
    green: [0.019, 7, darkGrass],
    water: [-3.8, 1, water],
    road: [0.035, 6.2, asphalt],
    walk: [0.119, 4.8, pavers],
  }
  for (const key of Object.keys(defs)) {
    const [y, scale, m] = defs[key]
    for (const block of data.areas[key]) add(sheet(block, y, scale), m, key !== 'water')
  }
  // Lower the western tributary under the historic arches. Match the river
  // again at the mouth so no step shows between the two water surfaces.
  if (bridge && data.areas.inlet)
    for (const block of data.areas.inlet) {
      const g = sheet(block, -6.6, 1)
      const pos = g.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const t = T.MathUtils.smoothstep(bridge[2] - pos.getZ(i), 54, 103)
        pos.setY(i, -6.6 + t * 2.8)
      }
      add(g, water, false)
    }
  const granite = surface('#8d897c', 'wall', 6)
  granite.side = T.DoubleSide
  add(edge(data.banks, -7.1, 7.12), granite)
  add(
    edge(data.curbs, 0.02, 0.099),
    new T.MeshStandardMaterial({ color: '#a49f91', side: T.DoubleSide }),
  )
  const hills = data.hills
  if (hills) {
    const { x, z, step, nx, nz, heights: h } = hills
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    const random = rng(370)
    for (let j = 0; j < nz - 1; j += 22)
      for (let i = 0; i < nx - 1; i += 22) {
        const p: number[] = [],
          tri: number[] = [],
          col: number[] = []
        const w = Math.min(22, nx - 1 - i),
          d = Math.min(22, nz - 1 - j)
        for (let v = 0; v <= d; v++)
          for (let u = 0; u <= w; u++) {
            const idx = (j + v) * nx + i + u,
              t = h[idx],
              a = v * (w + 1) + u
            p.push(x + (i + u) * step, t - 1.4, z + (j + v) * step)
            const c = new T.Color('#345637').lerp(new T.Color('#74905f'), random() * 0.38 + t * 0.00085)
            col.push(c.r, c.g, c.b)
            if (u < w && v < d && (t || h[idx + 1] || h[idx + nx] || h[idx + nx + 1]))
              tri.push(a, a + w + 1, a + 1, a + 1, a + w + 1, a + w + 2)
          }
        if (tri.length) add(geom(p, tri, [], col), m, false)
      }
  }
  return (time: number, dusk: boolean) => {
    water.uniforms.clock.value = time
    water.uniforms.evening.value = +dusk
  }
}
