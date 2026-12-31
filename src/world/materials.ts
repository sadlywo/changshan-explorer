import * as T from 'three'
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const rand = rng(9653)
export function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const mats = new Map<string, T.MeshStandardMaterial>()
export function paint(color: string) {
  if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }))
  return mats.get(color)!
}
export function surface(color: string, kind: string, tiles = 0) {
  const n = 512,
    r = rng(807)
  const map = canvas(n, n, (g) => {
    g.fillStyle = color
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 3000; i++) {
      const a = r() * 60
      g.fillStyle = r() > 0.53 ? '#fff1' : '#130e0910'
      g.globalAlpha = 0.32
      g.fillRect(n * r(), n * r(), a, kind === 'wall' ? a * 4 : a * 0.5)
    }
    g.globalAlpha = 1
    if (tiles) {
      let k = n / tiles
      for (let i = 0; i < tiles; i++)
        for (let j = 0; j < tiles; j++) {
          g.fillStyle = r() < 0.5 ? '#321a0b0c' : '#fff1'
          g.fillRect(k * i, k * j, k, k)
          g.strokeStyle = '#f1ede64d'
          g.strokeRect(k * i + 1, k * j + 1, k, k)
          g.strokeStyle = '#37363373'
          g.strokeRect(k * i, k * j, k, k)
        }
    }
    const img = g.getImageData(0, 0, n, n),
      d = img.data
    for (let i = 0; i < d.length; i += 4) {
      const v = (r() + r() - 1) * (kind === 'road' ? 52 : kind === 'grass' ? 65 : 20)
      for (let k = i; k < i + 3; k++) d[k] += v
    }
    g.putImageData(img, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.96,
    bumpMap: map,
    bumpScale: kind === 'road' ? 0.025 : 0.012,
  })
}
export const road = surface('#696b6c', 'road'),
  tile = surface('#bfb5a4', 'tile', 12),
  grass = surface('#75804b', 'grass'),
  wall = surface('#eeece4', 'wall'),
  parkTile = surface('#d6c6ac', 'tile', 28)
export const night: T.MeshStandardMaterial[] = []
export function bulb(color: string, power: number = 0.1) {
  const m = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power })
  night.push(m)
  return m
}
export const light = bulb('#ffda96', 0.4),
  winLight = bulb('#f3bf82', 0),
  glazing = paint('#394953')
export const glass = ['#47555c', '#61747a', '#78898b', '#344148', '#4d6167'].map((color, i) => {
  const map = canvas(128, 128, (g) => {
    let sky = g.createLinearGradient(0, 0, 20, 128)
    sky.addColorStop(0, color)
    sky.addColorStop(0.68, '#425157')
    sky.addColorStop(1, '#26393c')
    g.fillStyle = sky
    g.fillRect(0, 0, 128, 128)
    g.fillStyle = '#1e2c32a0'
    for (let j = 0; j < 8; j++) g.fillRect(j * 18, 76 + Math.cos(j * 13 + i) * 21, 19, 85)
    if (i !== 3)
      for (let j = 0; j < 6 + i * 2; j++) {
        g.fillStyle = j % 2 ? '#ede1cb52' : '#cdbdae50'
        g.fillRect(i % 2 ? 128 - j * 4 : j * 4, 0, 4, 124)
      }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.33 })
})
const labels = new Map<string, T.Material>()
export function sign(txt: string, bg: string, fg = '#fff6df', aspect = 5, font = 'bold', sub = '') {
  const key = txt + bg + fg + aspect + sub
  if (labels.has(key)) return labels.get(key)!
  const w = 1024,
    h = Math.round(w / aspect)
  const map = canvas(w, h, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.lineWidth = 2
    g.strokeStyle = fg + '66'
    g.strokeRect(10, 9, w - 20, h - 18)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font =
      font +
      ' ' +
      Math.min(h * (sub ? 0.55 : 0.69), (w * 0.89) / txt.length) +
      'px "STKaiti","KaiTi","Microsoft YaHei",sans-serif'
    g.shadowBlur = 5
    g.shadowColor = '#25140077'
    g.shadowOffsetY = 5
    g.fillStyle = fg
    g.fillText(txt, w * 0.5, h * (sub ? 0.39 : 0.53), w * 0.92)
    if (sub) {
      g.font = '500 ' + h * 0.145 + 'px "Microsoft YaHei"'
      g.fillText(sub, w * 0.5, h * 0.79)
    }
  })
  const m = new T.MeshStandardMaterial({
    map,
    roughness: 0.65,
    emissiveMap: map,
    emissive: 'white',
    emissiveIntensity: 0.23,
  })
  labels.set(key, m)
  return m
}
export const shade = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: canvas(128, 128, (g) => {
    let a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    a.addColorStop(0, '#1e140bb5')
    a.addColorStop(0.45, '#20160669')
    a.addColorStop(1, '#1e140b00')
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  }),
})
export const leaves = new T.MeshStandardMaterial({
  alphaTest: 0.48,
  side: T.DoubleSide,
  roughness: 1,
  map: canvas(256, 256, (g) => {
    let r = rng(22)
    for (let i = 0; i < 890; i++) {
      let a = r() * 6.283,
        b = Math.sqrt(r()) * 116,
        x = 128 + Math.sin(a) * b,
        y = 128 + Math.cos(a) * b
      const value = 140 + r() * 115
      g.fillStyle = 'rgb(' + value + ',' + value + ',' + value * 0.88 + ')'
      g.beginPath()
      g.ellipse(x, y, 3 + r() * 8, 2 + r() * 3.35, a + 2 * r(), 0, 7)
      g.fill()
    }
  }),
})
