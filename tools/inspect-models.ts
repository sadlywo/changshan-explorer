import { shopPrint, streetPanel } from './atlas-export'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  AnimationMixer,
  Box3,
  SkinnedMesh,
  MeshStandardMaterial,
  Vector3,
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  HemisphereLight,
  DirectionalLight,
} from 'three'
export async function inspect(name: string) {
  const { scene, animations } = await new GLTFLoader().loadAsync('/output/models/' + name + '.glb')
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3()).toArray()
  let nodes = 0
  let panels = 0
  scene.traverse((o) => {
    const mesh = o as import('three').Mesh
    if (!mesh.isMesh) return
    nodes++
    const mat = mesh.material
    if (Array.isArray(mat) || ![shopPrint, streetPanel].includes(mat.name)) return
    const { uv, color } = mesh.geometry.attributes
    if (color || !uv || uv.count % 4) throw Error('贴图索引未转换为 UV ' + name)
    for (let k = 0; k < uv.count; k += 4) {
      const dx = Math.abs(uv.getX(k) - uv.getX(k + 3)),
        dy = Math.abs(uv.getY(k) - uv.getY(k + 3))
      if (!(dx > 0.11 && dx < 0.25 && dy > 0.05 && dy < 0.126))
        throw Error('窗格或招牌超出图块 ' + name)
      panels++
    }
  })
  if (['sedan', 'studio', 'department'].includes(name) && panels < 5)
    throw Error('缺少老城窗格 ' + name)
  if (!nodes || !size.every((x) => Number.isFinite(x) && x > 0)) throw Error('无法读取 ' + name)
  if (name === 'walker' || name === 'elder') {
    const mesh = scene.getObjectByProperty('isSkinnedMesh', true)
    if (!(mesh instanceof SkinnedMesh)) throw Error('缺少人物蒙皮 ' + name)
    const { skeleton, material, geometry } = mesh
    if (
      !(material instanceof MeshStandardMaterial) ||
      !material.vertexColors ||
      !geometry.attributes.color
    ) {
      throw Error('人物材质丢失 ' + name)
    }
    const head = skeleton.getBoneByName('head')
    if (
      !head ||
      skeleton.bones.length !== 15 ||
      head.getWorldPosition(new Vector3()).y < 1.25 ||
      size[1] < 1.46 ||
      size[1] > 1.95 ||
      Math.abs(bounds.min.y) > 0.04
    ) {
      throw Error('人物站姿异常 ' + name)
    }
    const vertex = new Vector3(),
      rest = new Vector3()
    for (let i = 0; i < geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, vertex)
      rest.fromBufferAttribute(geometry.attributes.position, i)
      if (!(vertex.distanceTo(rest) < 0.0001)) throw Error('骨骼绑定偏移 ' + name)
    }
  }
  if (name === 'bus') {
    const part = (key: string) => {
      const node = scene.getObjectByName(key)
      if (!node || !node.children.length) throw Error('公交部件缺失 ' + key)
      return node
    }
    const driver = part('driver').getObjectByProperty('isSkinnedMesh', true)
    if (!(driver instanceof SkinnedMesh) || driver.skeleton.bones.length !== 15)
      throw Error('公交司机骨架异常')
    const seated = new Box3().setFromObject(driver, true)
    if (!(
      seated.min.y > 0.68 &&
      seated.max.y > 1.95 &&
      seated.max.y < 2.64 &&
      seated.min.x > 2 &&
      seated.max.x < 3.74
    ))
      throw Error('公交司机未保持坐姿 ' + JSON.stringify(seated))
    const doors = ['前门前扇', '前门后扇', '后门前扇', '后门后扇'].map(part)
    const wheels = ['左前轮', '右前轮', '左后轮', '右后轮'].map(part)
    const closed = doors.map((d) => d.position.clone())
    const axle = wheels.map((w) => w.position.clone())
    const mixer = new AnimationMixer(scene)
    for (const name of ['双门开合', '车轮滚动']) {
      const clip = animations.find((a) => a.name === name)
      if (!clip || clip.tracks.length !== 4) throw Error('缺少独立公交动画 ' + name)
      mixer.clipAction(clip).play()
    }
    mixer.setTime(1.25)
    for (const [i, leaf] of doors.entries()) {
      const travel = leaf.position.clone().sub(closed[i])
      if (travel.x * (i % 2 ? -1 : 1) < 0.45 || travel.z < 0.1)
        throw Error('公交车门行程异常 ' + leaf.name)
    }
    for (const [i, wheel] of wheels.entries()) {
      if (wheel.position.distanceTo(axle[i]) > 1e-5 || Math.abs(wheel.rotation.z + Math.PI / 2) > 0.01)
        throw Error('公交车轮轴心异常 ' + wheel.name)
    }
    mixer.stopAllAction()
    scene.updateMatrixWorld(true)
  }
  const views: Record<string, number[]> = {
    bus: [8.6, 3.82, 10.8, 1.47, 23],
    walker: [0.86, 1.17, -3.16, 0.86, 35],
    elder: [0.86, 1.17, -3.03, 0.79, 35],
    station: [18, 18, 87, 9, 45],
    gym: [-31, 45, 37, 7, 40],
    mall: [33, 16, 92, 30, 46],
    huayan: [4, 22, 67, 4, 46],
    sedan: [-9, 7.15, 31, 3.3, 43],
    cheng: [9, 12, 41, 3.7, 42],
    wugu: [-6, 4, 16, 4, 43],
    academy: [-4, 3.1, 21, 3.3, 46],
    library: [0, 5, 45, 11, 49],
    youxiang: [0.1, 3.5, 29, 3.8, 52],
    eastBites: [-4.62, 2.27, 19.81, 4.03, 51],
    eastStay: [-4.62, 2.27, 19.81, 4.03, 51],
    ximen: [0.61, 1.81, 12.26, 2.15, 48],
    longmen: [-1.15, 2.15, 15.78, 2.89, 49],
    steam: [-1.83, 2.15, 16.72, 2.967, 49],
    riverPot: [1.818, 2.084, 17.093, 3.37, 52],
    laneSnack: [-1.171, 2.176, 15.972, 2.917, 53],
    dazhong: [-6, 4, 22, 4.78, 46],
    donglu: [5, 4, 22, 4.78, 46],
    aifei: [-11, 5, 53, 9.5, 37],
    citrus: [-4, 4, 43, 12, 49],
    huoran: [-4, 3.1, 13, 3.4, 48],
    tashanGate: [-4, 2.15, 17, 4.1, 47],
    dechuan: [7, 6, 42, 3.1, 44],
    tangxi: [-53, 11, 15, -3.6, 47],
    lize: [-5, 6, 40, 3.6, 51],
    expo: [26, 89, 163, 10, 42],
    wenfeng: [-9, 12, 37, 2, 53],
    studio: [3, 3, 17, 3.9, 45],
    department: [18, 3, 20, 6, 52],
    'tower-preview': [-18, 6, 40, 13, 48],
    wenchang: [-36, 21, 66, 19, 42],
    beimen: [-7, 4.5, 35, 7.3, 43],
    pagoda: [-9, 3.4, 27, 12.6, 58],
    heritage: [5, 3, 32, 3.4, 38],
  }
  let preview: string | undefined
  if (views[name]) {
    const [x, y, z, h, fov] = views[name]
    const world = new Scene(),
      cam = new PerspectiveCamera(fov, 1.6, 0.1, 250)
    cam.position.set(x, y, z)
    cam.lookAt(0, h, 0)
    world.background = new Color('#dce7e9')
    const sun = new DirectionalLight('#fff4d8', 2.8)
    if (name === 'walker' || name === 'elder') sun.position.set(-32, 36, -55)
    else sun.position.set(-45, 66, 49)
    world.add(scene, sun, new HemisphereLight('#daeaff', '#ded2b7', 1.69))
    const renderer = new WebGLRenderer({ antialias: true })
    renderer.setSize(960, 600)
    renderer.render(world, cam)
    preview = renderer.domElement.toDataURL('image/jpeg', 0.94)
    renderer.dispose()
  }
  return { name, size, nodes, panels, preview }
}
