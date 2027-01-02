import * as T from 'three'
import type { Batch } from '../world/batch'
import { bulb, rng } from '../world/materials'
import { tau } from './landmarkShapes'

const time = { value: 0 },
  evening = { value: 0 }
const lens = bulb('#9dd9ed')

// All droplets share a clock. No per-frame geometry uploads or CPU updates.
export function updateFountain(t: number, dusk: boolean) {
  time.value = t
  evening.value = Number(dusk)
}

// Local UVs keep reflections stable when a landmark is rotated or moved.
// Add a grazing-angle sky sheen and expanding rings without sampling the
// framebuffer. The stone / water base materials still export as standard PBR.
export function wetFinish(surface: T.MeshStandardMaterial, pool: boolean) {
  surface.customProgramCacheKey = () => (pool ? 'wenfeng-pool' : 'wenfeng-spray')
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.wenfengTime = time
    shader.uniforms.wenfengDusk = evening
    shader.fragmentShader =
      'uniform float wenfengTime, wenfengDusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 wp = (vMapUv - 0.5) * ${pool ? '3.52' : '34.4'};
      float grazing = 1. - clamp(dot(normalize(vViewPosition),normal),0.,1.);
      vec3 skyGleam = mix(vec3(0.67,0.84,0.92),vec3(0.47,0.24,0.17),wenfengDusk);
      float drift = sin(wp.x * 9.2 + wenfengTime * 1.7) + sin(wp.y * 8.6 - wenfengTime * 0.8);
      ${
        pool
          ? `
        float glint = sin(wp.y*71.+drift*2.+wenfengTime*1.4) + sin(22.*wp.x + wp.y*44. - drift);
        outgoingLight = mix(outgoingLight,skyGleam,0.07 + 0.65*pow(grazing,3.) + 0.19*smoothstep(1.23,2.,glint));
      `
          : `
        float wr=length(wp);
        float sprayEdge=1.-smoothstep(2.57,3.69,wr+0.071*drift);
        if(sprayEdge>0.){
          float jet=wr<0.56 ? 0. : (wr < 1.64 ? 1.005 : 2.306);
          float count=wr<1.64?8.:12.;
          float angle=atan(wp.x,wp.y+0.00001)*count/6.2831853;
          float q=6.2831853*floor(angle+0.5)/count;
          float r=length(wp-jet*vec2(sin(q),cos(q)));
          float power=smoothstep(-0.75,0.66,sin(wenfengTime*0.62-jet*1.03));
          float waves=sin(52.*r-10.*wenfengTime+drift);
          float ripple=power*(1.-smoothstep(0.16,0.68,r))*smoothstep(0.48,1.,waves);
          outgoingLight=mix(outgoingLight,skyGleam,sprayEdge*(0.05+0.28*ripple+0.39*grazing*grazing));
          outgoingLight+=vec3(0.055,0.285,0.38)*wenfengDusk*power*(1.-smoothstep(0.,0.57,r));
        }
      `
      }
      #include <opaque_fragment>`,
      )
  }
}

export function fountain(b: Batch, z: number, scale: number) {
  const xyz: number[] = [],
    spray: number[] = [],
    random = rng(691)
  // Rings of flush grates. The plaza is a continuous walkable surface.
  for (const [count, radius, height, drops] of [
    [1, 0, 6.3, 1100],
    [8, 1.87, 2.57, 248],
    [12, 4.29, 1.24, 146],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (tau * i) / count
      const x = radius * scale * Math.sin(angle),
        dz = radius * scale * Math.cos(angle)
      const d = !radius ? 0.39 : 0.186
      b.pole(x, 0.153, z + dz, d, 0.025, '#2f3939')
      b.pole(x, 0.171, z + dz, d * 0.82, 0.014, '#959690')
      b.pole(x, 0.178, z + dz, d * 0.64, 0.01, lens)
      b.pole(x, 0.186, z + dz, d * 0.41, 0.011, '#514f42')
      b.pole(x, 0.192, z + dz, d * 0.28, 0.006, '#202527')
      for (let j = 0; j < drops; j++) {
        xyz.push(x, 0.193, dz)
        const a = random() * tau,
          speed = (0.064 + 0.704 * random() ** 2) * (radius ? 0.59 : 0.96)
        spray.push(
          j / drops,
          height * (0.81 + 0.19 * random()),
          Math.cos(a) * speed,
          Math.sin(a) * speed,
        )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('spray', new T.Float32BufferAttribute(spray, 4))
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 3, 0), 7)
  const material = new T.ShaderMaterial({
    uniforms: { time, evening },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      attribute vec4 spray;
      varying float alpha;
      void main() {
        // The centre jet intermittently subsides to reveal the horse.
        float ring = length(position.xz);
        float phase = time * 0.62 - ring * 1.03;
        float pressure = smoothstep(-0.75, 0.66, sin(phase));
        float duration = sqrt(8.0 * spray.y / 9.81);
        float t = fract(spray.x + time / duration);
        vec3 p = position;
        p.y += spray.y * pressure * 4.0 * t * (1.0 - t);
        p.xz += spray.zw * pressure * (t + 0.04);
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((65.0 + spray.y * 6.0) / -mv.z, 1.3, 12.0);
        alpha = smoothstep(0.04, 0.2, pressure) * (0.61 - t * 0.34);
      }`,
    fragmentShader: `
      uniform float evening;
      varying float alpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        vec3 colour = mix(vec3(0.69,0.92,1.0), vec3(0.2,0.72,1.0), evening);
        gl_FragColor = vec4(colour, alpha * (1.0 - smoothstep(0.1,0.5,d)));
        #include <colorspace_fragment>
      }`,
  })
  const jets = new T.Points(geo, material)
  jets.position.z = z
  jets.applyMatrix4(b.parent)
  b.group.add(jets)
}
