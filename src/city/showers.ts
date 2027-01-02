import * as T from 'three'
import { rng } from '../world/materials'
import { asphalt, pavers } from './roadFinish'
import type { Network } from './network'

// Only one secondary pass, either the broad river plane or the wet asphalt.
// World-space projection keeps reflections attached to the road as we turn.
const surface = {
  mirrorView: { value: null as T.Texture | null },
  mirrored: { value: new T.Matrix4() },
  wetness: { value: 0 },
  reflectRoad: { value: 0 },
  reflectRiver: { value: 0 },
  rainTime: { value: 0 },
  nightfall: { value: 0 },
}
export const riverUniforms = surface
export const reflectionHeader = `
  uniform sampler2D mirrorView;
  uniform mat4 mirrored;
  uniform float wetness,reflectRoad,reflectRiver,rainTime,nightfall;
  vec4 reflectedScene(vec3 position,vec2 ripple){
    vec4 q=mirrored*vec4(position,1.);
    vec2 uv=q.xy/max(.001,q.w)*.5+.5+ripple;
    float fade=smoothstep(.0,.046,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    return vec4(texture2D(mirrorView,uv).rgb,fade);
  }
`
function wetSurface(m: T.MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, surface)
    shader.vertexShader =
      'varying vec3 wetPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n wetPosition=position;',
      )
    shader.fragmentShader =
      'varying vec3 wetPosition;\n' +
      reflectionHeader +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(wetness>.0){
        vec2 p=wetPosition.xz;
        vec2 v=vec2(sin(p.x*2.35+p.y*2.1),sin(p.y*1.3-p.x+.5*sin(p.x*3.8)));
        float puddles=smoothstep(.36,1.35,v.x+v.y+.51*sin(6.*p.y+sin(p.x*8.)));
        float angle=pow(1.-abs(normalize(cameraPosition-wetPosition).y),2.);
        float gloss=(.032+.21*angle+.22*puddles)*wetness;
        vec3 skyColor=mix(vec3(.43,.49,.55),vec3(.052,.095,.17),nightfall);
        vec3 sheen=skyColor;
        if(reflectRoad>.0) {
          vec2 wiggle=vec2(sin(p.x*27.+rainTime*4.),cos(p.y*43.+rainTime*4.5));
          vec4 reflected=reflectedScene(wetPosition,(v*.003+wiggle*.0014)*(1.3-.7*puddles));
          sheen=mix(skyColor,reflected.rgb,reflected.a);
        }
        outgoingLight=mix(outgoingLight*(1.-.42*wetness),sheen,gloss);
      }
      #include <opaque_fragment>`,
      )
  }
}
export function showers(net: Network, scene: T.Scene) {
  wetSurface(asphalt)
  wetSurface(pavers)
  const lens = new T.PerspectiveCamera()
  const frame = new T.WebGLRenderTarget(512, 320, { type: T.UnsignedByteType })
  const random = rng(4389)
  const n = 1750,
    drops = new Float32Array(n * 6)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = drops[i + 3] = random() * 32
    drops[i + 1] = drops[i + 4] = random() * 15
    drops[i + 2] = drops[i + 5] = random() * 32
  }
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    lines,
    new T.ShaderMaterial({
      uniforms: surface,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float rainTime;
    varying float alpha;
    void main(){
      float t=mod(rainTime,960.);
      vec3 p=position+vec3(t*1.3,-t*10.,t*.6);
      p=mod(p-cameraPosition+vec3(16.,4.,16.),vec3(32.,15.,32.))+cameraPosition-vec3(16.,4.,16.);
      p+=float(gl_VertexID%2)*vec3(-.036,.23,-.013);
      alpha=.34*smoothstep(.85,3.,length(cameraPosition-p))*(1.-smoothstep(9.,17.,length(cameraPosition-p)));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying float alpha;uniform float nightfall;
    void main(){gl_FragColor=vec4(.78,.86,.93,alpha*(1.-nightfall*.35));}`,
    }),
  )
  rain.frustumCulled = false
  rain.visible = false
  scene.add(rain)
  const direction = new T.Vector3(),
    focus = new T.Vector3(),
    plane = new T.Plane()
  const clip = new T.Vector4(),
    q = new T.Vector4()
  let pass = 0
  return (
    renderer: T.WebGLRenderer,
    camera: T.PerspectiveCamera,
    t: number,
    wet: boolean,
    high: boolean,
    night: boolean,
    roof = false,
  ) => {
    const eye = camera.position
    const strength = Number(wet && eye.y < 45)
    surface.wetness.value = strength
    surface.nightfall.value = +night
    surface.rainTime.value = t
    rain.visible = false
    if (!high || eye.y > 45 || eye.y < 0.22) {
      surface.reflectRiver.value = surface.reflectRoad.value = 0
      rain.visible = !!strength && !roof
      return
    }
    camera.getWorldDirection(direction)
    let river = false
    for (const d of [0, 11, 32, 69, 110])
      if (net.wet(eye.x + d * direction.x, eye.z + d * direction.z)) {
        river = true
        break
      }
    if (!river && !wet) {
      surface.reflectRiver.value = surface.reflectRoad.value = 0
      return
    }
    const changed = (river ? surface.reflectRiver : surface.reflectRoad).value === 0
    if (changed || pass++ % 2 === 0) {
      const y = river ? -3.8 : 0.039
      lens.position.copy(eye)
      lens.position.y = 2 * y - eye.y
      lens.up.set(0, -1, 0)
      direction.y *= -1
      lens.lookAt(focus.copy(lens.position).add(direction))
      lens.updateMatrixWorld()
      lens.projectionMatrix.copy(camera.projectionMatrix)
      // Replace the near plane with the horizontal mirror. Prevent the
      // underside of the street, foundations or submerged banks leaking in.
      plane.setComponents(0, 1, 0, -y - 0.015).applyMatrix4(lens.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const m = lens.projectionMatrix.elements
      q.set(
        (Math.sign(clip.x) + m[8]) / m[0],
        (Math.sign(clip.y) + m[9]) / m[5],
        -1,
        (1 + m[10]) / m[14],
      )
      clip.multiplyScalar(2 / Math.max(0.0001, clip.dot(q)))
      m[2] = clip.x
      m[6] = clip.y
      m[10] = clip.z + 1
      m[14] = clip.w
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
      surface.mirrored.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
      const prior = renderer.getRenderTarget(),
        shadows = renderer.shadowMap.autoUpdate
      surface.mirrorView.value = null
      surface.reflectRiver.value = surface.reflectRoad.value = 0
      try {
        renderer.shadowMap.autoUpdate = false
        renderer.setRenderTarget(frame)
        renderer.render(scene, lens)
      } finally {
        renderer.setRenderTarget(prior)
        renderer.shadowMap.autoUpdate = shadows
      }
      surface.mirrorView.value = frame.texture
      surface.reflectRiver.value = +river
      surface.reflectRoad.value = +!river
    }
    rain.visible = !!strength && !roof
  }
}
