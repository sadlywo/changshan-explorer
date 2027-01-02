import * as T from 'three'
import { canvas, rng, night } from '../world/materials'

// No image files or remote fonts. All lettering and surface textures are drawn locally.
const font = '"Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
function lit(map: T.CanvasTexture, intensity = 0.26) {
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 'white',
    emissiveIntensity: intensity,
    roughness: 0.64,
  })
  night.push(mat)
  return mat
}

function direction(main: string, subtitle: string, center = false) {
  const width = center ? 1536 : 768
  return lit(
    canvas(width, 192, (g) => {
      const gradient = g.createLinearGradient(0, 0, 0, 192)
      gradient.addColorStop(0, '#284576')
      gradient.addColorStop(1, '#142b53')
      g.fillStyle = gradient
      g.fillRect(0, 0, width, 192)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineJoin = 'round'
      g.lineCap = 'round'
      g.fillStyle = g.strokeStyle = '#f5f5ee'
      function gate(x: number, y: number, size: number, down = false) {
        g.save()
        g.translate(x, y)
        g.scale(size, size)
        g.lineWidth = 6
        g.beginPath()
        g.moveTo(-48, 32)
        g.lineTo(-48, -46)
        g.lineTo(48, -46)
        g.lineTo(48, 32)
        g.stroke()
        if (down) g.rotate(Math.PI)
        g.beginPath()
        g.moveTo(0, 49)
        g.lineTo(0, -19)
        g.moveTo(-22, 6)
        g.lineTo(0, -19)
        g.lineTo(22, 6)
        g.stroke()
        g.restore()
      }
      gate(width * 0.5 - 157, 91, 1.06, main === '出站口')
      g.font = 'bold 73px ' + font
      g.fillText(main, width * 0.5 + 55, 76)
      g.font = '500 31px ' + font
      g.fillText(subtitle, width * 0.5 + 55, 139)
      if (center) {
        for (const s of [-1, 1]) {
          const x = width * 0.5 + 590 * s
          g.font = 'bold 40px ' + font
          g.fillText(s < 0 ? '出站口' : '售票处', x, 88)
          g.font = '24px ' + font
          g.fillText(s < 0 ? 'Exit' : 'Tickets', x, 133)
          g.font = 'bold 65px ' + font
          g.fillText(s < 0 ? '←' : '→', x + 109 * s, 94)
        }
      }
    }),
  )
}

function board() {
  // Wayfinding only, never a fictional live departure board.
  return lit(
    canvas(1024, 224, (g) => {
      g.fillStyle = '#131d21'
      g.fillRect(0, 0, 1024, 224)
      g.textAlign = 'center'
      g.font = 'bold 54px ' + font
      g.fillStyle = '#ff8637'
      g.fillText('请提前准备好有效身份证件', 512, 82)
      g.fillStyle = '#f3d778'
      g.font = 'bold 39px ' + font
      g.fillText('实名验票　　有序候车　　注意安全', 512, 166)
      g.fillStyle = '#070c113e'
      for (let y = 0; y < 224; y += 4) g.fillRect(0, y, 1024, 1)
    }),
    0.51,
  )
}

function materials() {
  const touchscreen = lit(
    canvas(512, 320, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 320)
      grad.addColorStop(0, '#0d5e94')
      grad.addColorStop(1, '#052848')
      g.fillStyle = grad
      g.fillRect(0, 0, 512, 320)
      g.fillStyle = '#e8eeee'
      g.textAlign = 'center'
      g.font = 'bold 36px ' + font
      g.fillText('常山站　自助服务', 256, 62)
      g.font = '21px ' + font
      g.fillText('CHANGSHAN  STATION', 256, 95)
      for (const [i, text] of ['购票', '取票', '查询'].entries()) {
        g.fillStyle = ['#288fc1', '#23998f', '#b87a46'][i]
        g.fillRect(32 + 154 * i, 132, 138, 94)
        g.fillStyle = '#fffdf3'
        g.font = 'bold 36px ' + font
        g.fillText(text, 101 + 154 * i, 192)
      }
      g.font = '23px ' + font
      g.fillText('请随身携带好个人物品', 256, 286)
    }),
    0.84,
  )
  const r = rng(2007)
  const facade = canvas(512, 512, (g) => {
    g.fillStyle = '#b6ab97'
    g.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++) {
        const x = i * 128,
          y = (j * 512) / 6
        const c = 210 + Math.round(12 * r())
        g.fillStyle = 'rgb(' + c + ',' + (c - 8) + ',' + (c - 23) + ')'
        g.fillRect(x, y, 126.5, 83.8)
        g.fillStyle = '#fff8ed67'
        g.fillRect(x, y, 126, 1.7)
      }
    for (let i = 0; i < 17500; i++) {
      g.fillStyle = i % 2 ? '#483b260c' : '#fcf4ea17'
      g.fillRect(512 * r(), 512 * r(), r() * 6, r() * 2)
    }
  })
  const ashlar = new T.MeshStandardMaterial({
    map: facade,
    bumpMap: facade,
    bumpScale: 0.031,
    roughness: 0.75,
  })
  const glassMap = canvas(512, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#6694b6')
    sky.addColorStop(0.47, '#afc5cd')
    sky.addColorStop(0.83, '#9faca9')
    sky.addColorStop(1, '#9b9788')
    g.fillStyle = sky
    g.fillRect(0, 0, 512, 512)
    g.fillStyle = '#44596074'
    for (let i = 0; i < 512; i++) {
      g.fillRect(i, 385 - 26 * Math.cos(i / 81.48) + 6 * Math.sin(i / 28) + 6 * r(), 1, 184)
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#f9f8f616' : '#415f6619'
      g.fillRect(512 * r(), 0, 4 + r() * 29, 512)
    }
  })
  const glass = new T.MeshStandardMaterial({
    map: glassMap,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
    roughness: 0.16,
  })
  const upper = new T.MeshStandardMaterial({
    map: glassMap,
    color: '#b6cee1',
    transparent: true,
    opacity: 0.63,
    depthWrite: false,
    roughness: 0.23,
  })
  const canopy = new T.MeshStandardMaterial({
    color: '#67908a',
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 0.22,
  })
  const roofmap = canvas(768, 256, (g) => {
    g.fillStyle = '#343944'
    g.fillRect(0, 0, 768, 256)
    for (let j = 0; j < 16; j++) {
      const grad = g.createLinearGradient(0, j * 16, 0, j * 16 + 16)
      grad.addColorStop(0, '#252931')
      grad.addColorStop(0.15, '#4b515c')
      grad.addColorStop(1, '#343743')
      g.fillStyle = grad
      g.fillRect(0, j * 16, 768, 16)
    }
    for (let i = 0; i < 768; i += 16) {
      g.fillStyle = '#161b2159'
      g.fillRect(i, 0, 3, 256)
      g.fillStyle = '#666a767f'
      g.fillRect(i + 3, 0, 2, 256)
    }
  })
  roofmap.wrapS = roofmap.wrapT = T.RepeatWrapping
  const tiles = new T.MeshStandardMaterial({
    map: roofmap,
    bumpMap: roofmap,
    bumpScale: 0.036,
    roughness: 0.7,
    side: T.DoubleSide,
  })
  const name = lit(
    canvas(1536, 352, (g) => {
      g.fillStyle = '#c82a20'
      g.font = 'bold 320px "SimSun", "Songti SC", ' + font
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      for (let j = -1; j <= 1; j++) g.fillText('常山站'[j + 1], 768 + j * 539, 184, 334)
    }),
    0.315,
  )
  name.alphaTest = 0.35
  name.side = T.DoubleSide
  return {
    touchscreen,
    ashlar,
    glass,
    upper,
    canopy,
    tiles,
    name,
    entry: direction('进站口', 'Entrance', true),
    exit: direction('出站口', 'Exit'),
    tickets: direction('售票处', 'Tickets'),
    message: board(),
  }
}
let cached: ReturnType<typeof materials> | undefined
export function stationMaterials() {
  return (cached ??= materials())
}
