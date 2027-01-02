import * as T from 'three'
import { night, rng } from './materials'
export function environment(scene: T.Scene, renderer: T.WebGLRenderer, urban = false) {
  const hemi = new T.HemisphereLight(0xd9edff, 0xd7c7b1, 1.7),
    sun = new T.DirectionalLight(0xffe0af, 2.65)
  scene.add(hemi, sun, sun.target)
  sun.castShadow = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const sh = sun.shadow
  sh.mapSize.set(2048, 2048)
  sh.normalBias = 0.034
  sh.bias = -0.00017
  sh.radius = 2
  Object.assign(sh.camera, { left: -41, right: 41, bottom: -41, top: 41, near: 1, far: 175 })
  sh.camera.updateProjectionMatrix()
  const haze = new T.FogExp2('#c5d8db', urban ? 0.00295 : 0.0059)
  scene.fog = haze
  const sunDir = new T.Vector3(-0.48, 0.65, 0.55).normalize()
  const sky = new T.Mesh(
    new T.SphereGeometry(urban ? 1670 : 590, 40, 16),
    new T.ShaderMaterial({
      uniforms: { wet: { value: 0 }, late: { value: 0 }, dusk: { value: 0 }, dir: { value: sunDir } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
   varying vec3 v; uniform float wet,late,dusk; uniform vec3 dir;
   float hash(vec2 p){return fract(sin(dot(p,vec2(45.25,71.13)))*3314.586);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   void main(){
    vec3 r=normalize(v);
    float height=smoothstep(-.13,.62,r.y);
    vec3 c=mix(mix(vec3(.86,.86,.79),vec3(.15,.45,.76),height),mix(vec3(.84,.37,.18),vec3(.049,.078,.18),height),dusk);
    float s=max(0.,dot(dir,r));c+=vec3(1.,.58,.29)*pow(s,12.)*.45+pow(s,240.)*.76;
    vec2 uv=r.xz/(max(r.y,0.)+.05)*1.5;
    float f=.58*noise(uv)+.25*noise(uv*2.5)+.13*noise(uv*6.1)+.07*noise(uv*12.);
    c=mix(c,mix(vec3(1.,.94,.81),vec3(.94,.49,.28),dusk),smoothstep(.53,.75,f)*.74*smoothstep(.04,.22,r.y));
    c=mix(c, mix(vec3(.088,.135,.24),vec3(.008,.015,.058),height)+vec3(.021)*f,late);
    vec3 overcast=mix(vec3(.57,.62,.65),vec3(.22,.295,.36),height)*(.7+.56*f);
    c=mix(c,overcast*(1.-.90*late),wet);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.renderOrder = -1
  scene.add(sky)
  const ridge = new T.Group()
  scene.add(ridge)
  const random = rng(2399)
  for (let ring = 0; ring < 3; ring++) {
    const pts: number[] = [],
      faces: number[] = []
    const segments = urban ? 2048 : 360
    for (let j = 0; j <= segments; j++) {
      const a = (j * 2 * Math.PI) / segments,
        dist = urban ? 1250 + ring * 116 : 260 + ring * 68
      const h =
        18 +
        Math.sin(a * 8) * 6 +
        Math.sin(a * 21 + ring) * 3 +
        random() * 6 +
        ring * 15 +
        Math.pow(Math.max(0, Math.cos(a - 0.6)), 4) * 68
      for (let y of [
        urban ? -250 : -30,
        urban
          ? h * 1.86 + 39 + 22 * Math.cos(a * 5 + ring) + 10 * Math.sin(a * 35) + 4 * Math.cos(a * 74)
          : h,
      ])
        pts.push(dist * Math.sin(a), y, dist * Math.cos(a))
      let i = j * 2
      if (j > 0) faces.push(i - 2, i - 1, i, i - 1, i + 1, i)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setIndex(faces)
    ridge.add(
      new T.Mesh(
        g,
        urban
          ? new T.ShaderMaterial({
              uniforms: {
                tint: { value: new T.Color(['#709783', '#85a09b', '#a3b5ae'][ring]) },
                mist: { value: haze.color },
              },
              vertexShader: `varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
              fragmentShader: `varying vec3 v;uniform vec3 tint,mist;
          float hash(vec2 p){return fract(sin(dot(p,vec2(36.5,71.2)))*22734.61);}
          float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
          void main(){
            vec2 p=v.xz*.013+vec2(v.y*.009,.005*v.y);
            float n=.51*noise(p)+.28*noise(p*3.)+.14*noise(p*11.)+.07*noise(p*39.);
            float mask=smoothstep(3.,125.,v.y+n*28.-13.);
            vec3 c=mix(mist,tint*(.81+.38*n),.82*mask);
            gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
          }`,
              side: T.DoubleSide,
            })
          : new T.MeshBasicMaterial({
              color: ['#679080', '#809c93', '#a2b6ab'][ring],
              side: T.DoubleSide,
              fog: false,
            }),
      ),
    )
  }
  let rainy = false
  function set(evening: boolean, hour = 7.25, rain = false) {
    const late = hour >= 19.5,
      midday = hour >= 10.5 && hour < 16
    rainy = rain
    sky.material.uniforms.wet.value = +rain
    sky.material.uniforms.late.value = +late
    sky.material.uniforms.dusk.value = evening ? 1 : 0
    sunDir.set(evening ? 0.85 : -0.76, evening ? 0.31 : 0.86, 0.48).normalize()
    sun.color.set(evening ? 0xff9a52 : 0xffe2b4)
    sun.intensity = evening ? 1.87 : 3.15
    hemi.color.set(evening ? 0xa9b5e5 : 0xd6e9ff)
    hemi.intensity = evening ? 0.87 : 1.62
    haze.color.set(evening ? '#b48c86' : '#d0dccc')
    if (midday) {
      sunDir.set(0.19, 1, 0.14).normalize()
      sun.color.set('#ffeed9')
      sun.intensity = 3.44
      hemi.intensity = 1.76
    } else if (!evening) {
      sunDir.set(-0.84, 0.73, 0.45).normalize()
      hemi.color.set('#cedffc')
      hemi.intensity = 1.43
    }
    if (rain) {
      haze.color.set('#9eafbe')
      sun.intensity = 0.81
      sun.color.set('#dbeaff')
      hemi.intensity = 1.8
    }
    if (late) {
      sunDir.set(0.4, 0.82, 0.51).normalize()
      sun.intensity = 0.57
      sun.color.set('#819ec7')
      hemi.color.set('#94aedc')
      hemi.intensity = 0.67
      haze.color.set('#273348')
    }
    hemi.groundColor.set(late ? '#9087a1' : '#d7c7b1')
    night.forEach((m) => (m.emissiveIntensity = evening ? 1.65 : 0.048))
  }
  function move(p: T.Vector3) {
    if (urban) haze.density = p.y > 65 ? 0.00185 : rainy ? 0.0062 : p.y > 16 ? 0.00208 : 0.0032
    if (urban) ridge.position.set(p.x, 0, p.z)
    sky.position.copy(p)
    sun.target.position.set(Math.round(p.x / 3) * 3, 0, Math.round(p.z / 3) * 3)
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 85)
  }
  return { set, move }
}
