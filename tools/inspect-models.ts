import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  Box3,
  Vector3,
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  HemisphereLight,
  DirectionalLight,
} from 'three'
export async function inspect(name: string) {
  const { scene } = await new GLTFLoader().loadAsync('/output/models/' + name + '.glb')
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3()).toArray()
  let nodes = 0
  scene.traverse((o) => {
    if ((o as any).isMesh) nodes++
  })
  if (!nodes || !size.every((x) => Number.isFinite(x) && x > 0)) throw Error('无法读取 ' + name)
  const views: Record<string, number[]> = {
    academy: [-4, 3.1, 21, 3.3, 46],
    library: [0, 5, 45, 11, 49],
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
    sun.position.set(-45, 66, 49)
    world.add(scene, sun, new HemisphereLight('#daeaff', '#ded2b7', 1.69))
    const renderer = new WebGLRenderer({ antialias: true })
    renderer.setSize(960, 600)
    renderer.render(world, cam)
    preview = renderer.domElement.toDataURL('image/jpeg', 0.94)
    renderer.dispose()
  }
  return { name, size, nodes, preview }
}
