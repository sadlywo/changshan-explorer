import * as T from 'three'
import type { Batch } from './batch'
import { canvas, grass, leaves, light, parkTile, rng } from './materials'

const waterY = -1.55
const pale = '#bebbaa',
  rail = '#465653',
  teak = '#875336',
  pier = '#8d9187'
const ring = new T.TorusGeometry(0.29, 0.053, 7, 22)
const boxGeom = new T.BoxGeometry()
function span(
  b: Batch,
  a: [number, number, number],
  d: [number, number, number],
  diam: number,
  c: string,
) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...d),
    dir = end.clone().sub(start)
  const len = dir.length(),
    mid = start.lerp(end, 0.5)
  const rot = new T.Euler().setFromQuaternion(
    new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()),
    'YXZ',
  )
  b.add(boxGeom, mid.x, mid.y, mid.z, diam, len, diam, c, rot.x, rot.y, rot.z, undefined, false)
}

// Single-pass ripple shading. Project the far tree line and bridge onto the
// river using the reflected eye ray, avoiding a second full scene render.
function surface(b: Batch) {
  const random = rng(92733)
  const texture = canvas(256, 256, (g) => {
    const data = g.createImageData(256, 256)
    for (let j = 0; j < data.data.length; j += 4) {
      data.data[j] = random() * 255
      data.data[j + 1] = random() * 255
      data.data[j + 2] = random() * 255
      data.data[j + 3] = 255
    }
    g.putImageData(data, 0, 0)
  })
  texture.colorSpace = T.NoColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ripple: { value: texture },
      time: { value: 0 },
      evening: { value: 0 },
    },
    fog: true,
    vertexShader: `
      varying vec3 point;
      #include <fog_pars_vertex>
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time,evening;
      uniform sampler2D ripple;
      varying vec3 point;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=point.xz;
        vec3 w1=texture2D(ripple,p*vec2(.008,.042)+time*vec2(.002,.004)).rgb-.5;
        vec3 w2=texture2D(ripple,p*vec2(.0023,.013)+time*vec2(-.001,.0013)).rgb-.5;
        vec3 w3=texture2D(ripple,p*vec2(.00095,.003)+time*.0005).rgb-.5;
        vec3 V=normalize(cameraPosition-point);
        vec3 N=normalize(vec3(w1.x*.034+w2.y*.023,1.,w1.z*.049+w2.x*.028+w3.x*.013));
        vec3 R=reflect(-V,N);
        float f=pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec3 sky=mix(vec3(.47,.63,.69),vec3(.36,.208,.169),evening);
        vec3 base=mix(vec3(.047,.164,.151),vec3(.024,.073,.087),evening);
        vec3 reflected=sky;
        float dist=(point.z+209.)/max(.01,-R.z);
        vec3 hit=point+dist*R;
        float canopy=4.7+sin(hit.x*.38)+.56*cos(hit.x*1.72);
        float trees=(1.-smoothstep(canopy-.8,canopy+.6,hit.y))*step(.0,-R.z);
        float houses=step(.1,-R.z)*step(hit.y,10.+8.*cos(floor(hit.x/24.)*9.))*step(.28,fract(hit.x/24.));
        reflected=mix(reflected,vec3(.18,.197,.18),houses*.52);
        reflected=mix(reflected,vec3(.048,.103,.074),trees*.91);
        vec3 deck=point+R*((162.-point.x+.254*(point.z+171.))/max(.01,R.x-.254*R.z));
        float girder=step(.0,R.x)*step(abs(deck.y-5.),.87)*step(abs(deck.z+172.),55.);
        reflected=mix(reflected,vec3(.081,.096,.083),girder);
        float shade=1.-smoothstep(1.,5.,-point.z-130.);
        vec3 color=mix(base,reflected,.08+.64*f)*(1.-shade*.42);
        float glint=smoothstep(.33,.51,w1.x+w1.y*.28+w2.z*.43+w3.y*.21);
        color+=vec3(.27,.26,.20)*glint*(1.-f*.6);
        color+=w3.y*.027+w2.y*.013;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  mat.onBeforeRender = () => {
    mat.uniforms.time.value = performance.now() * 0.001
    mat.uniforms.evening.value = light.emissiveIntensity > 1 ? 1 : 0
  }
  const water = new T.Mesh(new T.PlaneGeometry(696, 88), mat)
  water.rotation.x = -Math.PI / 2
  water.position.set(0, waterY, -173)
  water.name = '滨水示意 · 波纹与近似倒影'
  b.group.add(water)
}

function boat(b: Batch, x: number, z: number, a: number, c: string) {
  b.place(x, waterY, z, a)
  b.ao(0, 0, 9.8, 2.85, 0.022)
  const shape = new T.Shape()
  shape.moveTo(-3.66, 0)
  shape.bezierCurveTo(-2.8, 0.84, -2, 0.94, 2.73, 0.72)
  shape.lineTo(2.95, 0.54)
  shape.lineTo(2.95, -0.54)
  shape.lineTo(2.73, -0.72)
  shape.bezierCurveTo(-2, -0.94, -2.8, -0.84, -3.66, 0)
  const hull = new T.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 9,
  })
  b.add(hull, 0, -0.08, 0, 1, 1, 1, c, -Math.PI / 2, 0, 0)
  b.add(hull, 0, 0.385, 0, 1.01, 0.99, 0.115, '#e0d1aa', -Math.PI / 2, 0, 0)
  b.add(hull, 0, 0.437, 0, 0.93, 0.86, 0.033, '#664c39', -Math.PI / 2, 0, 0)
  for (let j = 0; j < 5; j++) b.box(-1.84 + j * 0.986, 0.501, 0, 0.255, 0.073, 1.252, '#9c774b')
  for (const s of [-1, 1]) {
    b.box(0.48, 0.65, s * 0.712, 3.67, 0.059, 0.071, teak)
    for (const u of [-1.27, 0.22, 1.89]) b.pole(u, 1.181, s * 0.702, 0.045, 1.392, rail)
    b.box(0.32, 1.851, s * 0.439, 3.712, 0.056, 0.93, '#738b80', s * 0.264)
    b.box(0.32, 1.702, s * 0.869, 3.74, 0.138, 0.03, '#425e5c')
    for (const u of [-2.03, 0.2, 2.19])
      b.add(ring, u, 0.296, s * 0.816, 0.59, 0.59, 0.59, '#333538', 0, 0, 0)
  }
  b.box(2.92, 0.567, 0, 0.436, 0.273, 0.351, '#36474f')
  b.pole(2.961, 0.233, 0, 0.143, 0.547, rail)
  b.box(1.537, 0.761, 0, 0.61, 0.499, 1.175, '#a07452')
  b.box(1.537, 1.028, 0, 0.645, 0.052, 1.211, '#d3c6ae')
  b.box(-2.69, 0.514, 0.042, 0.428, 0.098, 0.726, teak)
  b.place(0, 0, 0)
  for (const sign of [-1, 1]) {
    const moor = x + sign * 4.32
    b.pole(moor, waterY + 0.74, z + 1.65, 0.229, 2.062, '#655348')
    b.pole(moor, waterY + 1.563, z + 1.65, 0.242, 0.147, '#d9cfb9')
    b.pole(moor, waterY + 1.248, z + 1.65, 0.251, 0.193, '#5f6f6c')
    b.ao(moor, z + 1.65, 1.531, 0.698, waterY + 0.013)
    const end = sign < 0 ? -3.45 : 2.76
    span(
      b,
      [x + end, waterY + 0.45, z - end * Math.sin(a)],
      [moor, waterY + 1.229, z + 1.65],
      0.032,
      '#92826e',
    )
  }
  // Tapered shadows and broken reflected colour beneath the hull.
  for (let j = 0; j < 29; j++) {
    const u = Math.sin(j * 12.734) * 2.45
    b.ground(
      x + u,
      waterY + 0.009 + j * 0.00021,
      z + 0.98 + j * 0.076 - u * Math.sin(a),
      1.35 + 0.92 * Math.cos(j * 0.81),
      0.049 + 0.039 * Math.sin(j * 0.33),
      j % 3 === 0 ? '#5f8179' : '#375952',
    )
  }
}

function bridge(b: Batch) {
  // Scenic model beyond the playable east boundary, no nav graph edges.
  b.place(162, 0, -171, 0.249)
  const concrete = '#c8c6ba',
    steel = '#8b979b'
  b.box(0, 4.62, 0, 12.7, 1.32, 107, concrete)
  b.box(0, 5.291, 0, 12.1, 0.081, 107, '#727778')
  for (const s of [-1, 1]) {
    b.box(s * 6.19, 5.619, 0, 0.237, 0.732, 107, concrete)
    b.box(s * 6.19, 6.18, 0, 0.167, 0.151, 107, rail)
    for (let j = -51; j <= 51; j += 3) b.box(s * 6.19, 5.975, j, 0.113, 0.46, 0.135, steel)
    for (const d of [-1, 1]) {
      span(b, [s * 5.52, 5.19, 23 * d], [s * 2.49, 25.9, 23 * d], 1.05, concrete)
      for (let j = 0; j < 7; j++) {
        const h = 15 + j * 1.63
        const anchor = s * (5.52 - ((h - 5.19) * 3.03) / 20.71)
        for (const k of [-1, 1]) {
          span(b, [anchor, h, 23 * d], [s * 5.53, 5.41, 23 * d + k * (5.4 + 2.76 * j)], 0.072, steel)
        }
      }
      b.box(s * 4.55, 1.051, d * 23, 1.52, 6.12, 2.39, concrete)
    }
  }
  for (const d of [-1, 1]) {
    b.box(0, 24.22, d * 23, 5.74, 1.106, 1.052, concrete)
    b.box(0, 3.44, d * 23, 12.71, 1.1, 2.63, concrete)
    b.box(0, 1.823, d * 52, 13.87, 5.76, 9.9, concrete)
    b.box(0, 2.076, d * 74, 12.7, 1.34, 41.53, concrete, d * 0.123)
    for (const edge of [-1, 1]) {
      b.box(edge * 6.184, 3.069, d * 74, 0.236, 0.89, 41.53, concrete, d * 0.123)
      b.box(edge * 6.184, 3.602, d * 74, 0.172, 0.137, 41.53, rail, d * 0.123)
    }
    for (let k = 0; k < 4; k++) {
      const h = 3.62 - k * 0.897
      b.box(0, h * 0.5 - 0.11, d * (58 + k * 7.3), 9.39, h + 0.23, 2.01, '#9fa598')
    }
  }
  b.place(0, 0, 0)
}

export function riverside(b: Batch) {
  const random = rng(150257)
  b.place(0, 0, 0)
  // Recessed revetment and the walk behind it. Furniture stays beyond z=-126.
  b.ground(0, 0.146, -125.53, 307, 9.69, parkTile, 6)
  b.ground(0, -0.085, 109.5, 698, 477, grass, 12)
  b.ground(0, -0.085, -282, 698, 146, grass, 12)
  b.box(0, -0.988, -130.15, 698, 2.19, 2.41, '#676c62')
  b.box(0, -0.739, -131.68, 698, 1.499, 1.452, '#898579')
  for (let i = 0; i < 5; i++) {
    b.box(
      0,
      -0.048 - 0.248 * i,
      -131.28 - 0.47 * i,
      352,
      0.276,
      0.527,
      i % 2 === 0 ? '#a09a88' : '#b3ae9d',
    )
  }
  b.ground(0, 0.154, -128.04, 304, 0.473, '#948876')
  b.ground(0, 0.154, -121.74, 304, 0.438, '#9c8972')
  b.box(0, 0.231, -129.62, 306, 0.217, 0.557, pale)
  for (let i = -150; i < 150; i += 3) {
    b.box(i, 0.75, -129.62, 0.254, 1.105, 0.296, pale)
    b.box(i, 1.306, -129.62, 0.334, 0.088, 0.357, pale)
    b.box(i + 1.5, 1.191, -129.62, 2.87, 0.093, 0.096, rail)
    b.box(i + 1.5, 0.479, -129.62, 2.87, 0.061, 0.072, rail)
    for (let j = 0; j < 11; j++) b.box(i + 0.229 + j * 0.254, 0.828, -129.62, 0.033, 0.681, 0.043, rail)
    b.box(i + 1.5, 0.964, -129.62, 2.87, 0.028, 0.042, rail)
    if (i % 42 === 0) b.add(ring, i, 0.786, -129.372, 1, 1, 1, '#d8612d', 0, 0, 0)
  }
  for (let x = -134; x < 138; x += 22) {
    for (let i = 0; i < 5; i++) b.box(x, 0.601, -127.55 + i * 0.105, 2.242, 0.067, 0.093, teak)
    for (let i = 0; i < 3; i++) b.box(x, 0.764 + i * 0.129, -127.024, 2.242, 0.109, 0.071, teak)
    for (const side of [-1, 1]) b.box(x + side * 0.821, 0.369, -127.334, 0.114, 0.464, 0.546, rail)
    b.ao(x, -127.36, 3.39, 1.599, 0.162)
    const u = x + 3.8
    b.pole(u, 0.731, -128.358, 0.129, 1.171, rail)
    b.pole(u, 1.318, -128.358, 0.203, 0.194, light)
    b.pole(u, 1.45, -128.358, 0.235, 0.069, rail)
  }
  for (let i = -169; i < 170; i += 3.35) {
    const x = i + random() * 0.83,
      z = -207.42 - random() * 1.48,
      h = 1.4 + random() * 1.41
    b.sphere(x, -1.131, z, 5.92, h, 3.907, random() > 0.42 ? '#878b7c' : '#9d9e8f')
    if (random() > 0.51) b.sphere(x + 0.51, -0.59, z + 1.1, 2.57, 1.131, 1.84, '#7d8866')
  }
  b.box(0, -0.99, -209.231, 694, 2.276, 1.091, pier)
  b.box(0, 0.235, -209.26, 694, 0.253, 1.294, pale)
  for (let i = -245; i < 247; i += 5.6) {
    if (Math.abs(i - 152) < 10) continue
    const x = i + random() * 1.81,
      z = -210.9 - random() * 1.61
    const h = 3.55 + random() * 3.71
    b.pole(x, h * 0.31, z, 0.331, h * 0.671, '#695b4a')
    b.sphere(x, 0.679, z + 1.21, 6.57, 1.803, 1.77, '#54693e')
    const c = ['#697f42', '#596d3b', '#789250', '#758449'][Math.floor(random() * 4)]
    for (let j = 0; j < 4; j++) {
      const u = x + Math.cos(j * 2.41) * 1.31,
        v = z + Math.sin(j * 2.41) * 1.19,
        y = h * 0.681 + j * 0.399
      b.sphere(u, y, v, 3.86, 3.5, 3.644, c)
      b.panel(u, y + 0.23, v + 0.98, 4.79, 4.37, leaves, (random() - 0.5) * 1.84, 0, c)
    }
  }
  for (let i = 0; i < 121; i++) {
    const x = -149 + random() * 298,
      z = -133.72 - random() * 1.1
    if (Math.abs(x - 14) < 8 || Math.abs(x + 52) < 8 || Math.abs(x - 109) < 8) continue
    const c = random() > 0.5 ? '#717767' : '#8a8677'
    b.sphere(x, -1.368, z, 1.34 + random(), 0.46 + random() * 0.4, 1.046, c)
    for (let j = 0; j < 6; j++) {
      b.box(
        x + random() * 0.51,
        -1.127,
        z,
        0.033,
        0.93 * random() + 0.423,
        0.079,
        '#7c8751',
        0.31 - random() * 0.67,
        0,
        0.57 - random(),
      )
    }
  }
  surface(b)
  boat(b, 14, -154.3, 0.103, '#335861')
  boat(b, -52, -152.9, -0.149, '#6e4431')
  boat(b, 109, -153.6, 0.15, '#3e6b70')
  bridge(b)
  b.place(0, 0, 0)
}
