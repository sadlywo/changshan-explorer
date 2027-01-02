import * as T from 'three'
import { local, type Network } from './network'
import type { Pose } from '../save/game'
import { destinations } from './destinations'
import { faceX, faceZ } from './postalFloor'

type Souvenir = {
  site: string
  title: string
  subtitle: string
  area: [number, number, number]
  eye: [number, number, number]
  look: [number, number, number]
  fov: number
}

const captions: Record<string, string> = {
  huayan: '石崆古樟',
  wugu: '形制示意',
  cheng: '巷里双天井',
  sedan: '大街深处的红妆',
  gym: '紫港弧顶',
  station: '山城站台',
  mall: '东方街角',
  tangxi: '明川旧渡',
  dechuan: '商行与天井',
  expo: '胡柚花开',
  lize: '马车弄的天井',
  library: '人民路书香',
  aifei: '白马夜宿',
  eastBites: '东路小馆',
  eastStay: '临窗双床',
  ximen: '弄堂烟火',
  longmen: '瓦檐红窗',
  steam: '清早出笼',
  riverPot: '江鲜暖锅',
  laneSnack: '东口煎香',
  youxiang: '柚香街巷',
  dazhong: '白马家常',
  donglu: '定阳人家',
  citrus: '老城柚香',
  huoran: '亭下听风',
  academy: '竹篱墨香',
  tashanGate: '塔山拾景',
}
const places: Souvenir[] = [
  {
    site: 'station',
    title: '常山站',
    subtitle: '候车厅里的时光',
    area: [0, -2.93, 5.37],
    eye: [3.65, 3.234, 5.91],
    look: [-0.5, 4.22, -8.5],
    fov: 66,
  },
  {
    site: 'post',
    title: '邮政营业厅',
    subtitle: '寄一封常山来信',
    area: [3.87, 4.21, 2.37],
    eye: [3.92, 2.061, 8.31],
    look: [3.89, 1.73, 2.27],
    fov: 73,
  },
  {
    site: 'mall',
    title: '东方广场',
    subtitle: '楼上喝杯茶',
    area: [6.18, -1.12, 3.22],
    eye: [6.26, 6.216, -1.94],
    look: [8.119, 6.045, 1.459],
    fov: 66,
  },
  ...destinations.map(({ key: site, name: title, stamp: area, eye, look, fov }) => ({
    site,
    title,
    area,
    eye,
    look,
    fov,
    subtitle: captions[site],
  })),
  {
    site: 'park',
    title: '白马公园',
    subtitle: '树荫下的小憩',
    area: [0, 5.2, 2.78],
    eye: [7.2, 1.77, -0.87],
    look: [4.32, 1.42, -7.57],
    fov: 49,
  },
  {
    site: 'post',
    title: '邮政钟楼',
    subtitle: '街角的钟声',
    area: [faceX - 2.26, faceZ + 0.81, 2.7],
    eye: [-15, 5.7, 35.6],
    look: [1, 13.1, 6],
    fov: 56,
  },
  {
    site: 'oldtown',
    title: '红旗街',
    subtitle: '照相馆与十字街',
    area: [0, 1.95, 3.6],
    eye: [10, 2.67, 12.32],
    look: [-3, 3.9, 0],
    fov: 53,
  },
  {
    site: 'wenfeng',
    title: '文峰广场',
    subtitle: '天马与花形喷泉',
    area: [0, -9.45, 3.73],
    eye: [-6, 8.4, 20.5],
    look: [0, 3.7, -6.5],
    fov: 46,
  },
]

export function nearbyCard(net: Network | undefined, pos: Pose) {
  if (!net) return
  const shop = net.shopAt(pos.x, pos.z)
  if (shop?.id === 0) {
    const d = shop.lot[4]
    if (Math.hypot(shop.u, shop.v + d * 0.5 - 2.45) < 2.21)
      return {
        site: 'oldtown',
        title: '天马照相馆',
        subtitle: '红布下的老相机',
        area: [0, -d + 2.45, 2.21],
        eye: [0.45, 1.72, -2.24],
        look: [0, 1.37, -d + 0.94],
        fov: 58,
      } as Souvenir
  }
  for (const item of places) {
    const p = net.sites[item.site]
    if (!p) continue
    const [u, v, r] = item.area
    const q = local(p.x, p.z, p.a, u, v)
    if (Math.hypot(q.x - pos.x, q.z - pos.z) < r) return item
  }
}

// Render one clean frame from the landmark camera. Read the actual game canvas in
// the same frame, so WebGL can keep preserveDrawingBuffer disabled during play.
export function postcard(
  item: Souvenir,
  net: Network,
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  time: string,
  view?: T.PerspectiveCamera,
) {
  const p = net.sites[item.site]
  const point = ([x, y, z]: number[]) => {
    const q = local(p.x, p.z, p.a, x, z)
    return new T.Vector3(q.x, y + net.elevation(item.site), q.z)
  }
  const lens = new T.PerspectiveCamera(item.fov, 1.6, 0.105, 1840)
  if (view) {
    lens.position.copy(view.position)
    lens.quaternion.copy(view.quaternion)
  } else {
    lens.position.copy(point(item.eye))
    lens.lookAt(point(item.look))
  }
  renderer.render(scene, lens)
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 1120
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff9eb'
  g.fillRect(0, 0, 1536, 1120)
  g.drawImage(renderer.domElement, 48, 43, 1440, 900)
  g.fillStyle = '#173f37'
  g.font = 'bold 68px "KaiTi",serif'
  g.fillText(item.title, 55, 1047)
  const end = g.measureText(item.title).width + 89
  g.font = '32px "KaiTi",serif'
  g.fillText(item.subtitle, end, 1023)
  g.fillStyle = '#636957'
  g.font = '21px Georgia,serif'
  g.fillText('C H A N G S H A N   /   Z H E J I A N G', end, 1058)
  g.textAlign = 'right'
  g.font = '23px "Microsoft YaHei",sans-serif'
  g.fillText(item.site === 'post' ? '游戏街景 · 形制待核' : '游戏街景 · 常山漫游', 1170, 1043)
  g.translate(1350, 943)
  g.rotate(-0.16)
  g.strokeStyle = g.fillStyle = '#a83726'
  g.lineWidth = 4
  g.fillStyle = '#fff9ebdc'
  for (const radius of [116, 105]) {
    g.beginPath()
    g.arc(0, 0, radius, 0, Math.PI * 2)
    if (radius === 116) g.fill()
    g.stroke()
  }
  g.fillStyle = '#a83726'
  g.textAlign = 'center'
  for (const s of [-1, 1]) {
    g.beginPath()
    g.moveTo(-99, 33 * s)
    g.lineTo(99, 33 * s)
    g.stroke()
  }
  g.font = 'bold 35px KaiTi,serif'
  g.fillText('浙 江', 0, -50)
  g.fillText('常 山', 0, 79)
  g.font = 'bold 37px Georgia,serif'
  g.fillText('★  ' + time + '  ★', 0, 13, 183)
  canvas.setAttribute('aria-label', item.title + '纪念明信片')
  return canvas
}
