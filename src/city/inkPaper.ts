import * as T from 'three'
import { canvas, rng } from '../world/materials'

type Brush = CanvasRenderingContext2D
export const width = 1280,
  height = 512
export function paper(g: Brush, w = width, h = height) {
  const r = rng(710)
  g.fillStyle = '#f3ecd9'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 2 ? '#a8835410' : '#fff9de44'
    g.fillRect(r() * w, r() * h, r() * 13, 0.5 + r() * 1.7)
  }
}
export function seal(g: Brush, x: number, y: number, size: number) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.043)
  g.fillStyle = '#a43726'
  g.fillRect(0, 0, size, size)
  g.strokeStyle = '#ffedcd'
  g.lineWidth = 1.6
  g.strokeRect(3, 3, size - 6, size - 6)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold ' + size * 0.387 + 'px KaiTi,serif'
  ;[...'漫游常山'].forEach((c, i) =>
    g.fillText(c, (i < 2 ? 0.28 : 0.72) * size, (0.3 + (i % 2) * 0.43) * size),
  )
  g.restore()
}
// An original panorama. Successive washes break at the two banks, leaving the
// paper exposed for mist and the reflection of the white houses.
export function river(g: Brush) {
  paper(g)
  const r = rng(710),
    tau = Math.PI * 2
  const dot = (x: number, y: number, a: number, b: number) => {
    g.beginPath()
    g.ellipse(x, y, a, b, 0, 0, tau)
    g.fill()
  }
  g.fillStyle = '#bf5d41aa'
  dot(942, 121, 41, 41)
  for (let i = 0; i < 5; i++) {
    const ink = ['#93998c', '#747e74', '#49625d', '#39544b', '#2f433d'][i]
    const shore = 305 + i * 29
    const wash = g.createLinearGradient(0, 80 + i * 60, 0, shore + 5)
    wash.addColorStop(0, ink)
    wash.addColorStop(1, i < 3 ? '#eee6cb44' : ink + 'bd')
    const ridge = (x: number) =>
      shore -
      40 -
      (i > 2 ? 93 : 121) *
        (1 +
          0.37 * Math.sin(x * 0.027 + i) +
          0.51 * Math.sin(x * 0.013 - i * 5) +
          0.19 * Math.sin(0.045 * x + i) +
          0.047 * Math.sin(0.177 * x)) *
        (i > 2 ? Math.pow(Math.abs(x - 678) / 697, 2) : 1)
    g.fillStyle = wash
    g.beginPath()
    g.moveTo(0, shore)
    for (let x = 0; x <= width; x += 2) g.lineTo(x, ridge(x) + r() * 7)
    g.lineTo(width, shore)
    g.fill()
    g.fillStyle = ink + '77'
    for (let k = 0; k < 360; k++) {
      const x = r() * width
      if (i < 3 || x < 372 || x > 983) dot(x, ridge(x) + 4, r() * 8, r() * 10)
    }
  }
  g.fillStyle = '#526b6238'
  for (let i = 0; i < 424; i++) g.fillRect(r() * width, 431 + r() * 78, r() * 88, r() * 2)
  g.fillStyle = '#292e2c'
  g.fillRect(261, 142, 2, 85)
  for (let i = 0; i < 7; i++) {
    const y = 160 + i * 27,
      w = 19 + i * 3.3
    g.fillStyle = '#58564a'
    g.fillRect(262 - w * 0.59, y, w * 1.18, 29)
    g.fillStyle = '#242c2b'
    g.fillRect(258, y + 6, 6, 12)
    g.beginPath()
    g.moveTo(262 - w, y - 6)
    g.quadraticCurveTo(262, y, 262, y - 16)
    g.quadraticCurveTo(262, y, 262 + w, y - 6)
    g.lineTo(262 + w * 0.8, y + 2)
    g.lineTo(262 - w * 0.8, y + 2)
    g.fill()
  }
  for (let i = 0; i < 14; i++) {
    const x = 335 + i * 45 + r() * 12,
      y = 340 + r() * 38
    g.fillStyle = '#fff6db'
    g.fillRect(x, y, 53, 31)
    g.fillStyle = '#2b3b3a'
    g.fillRect(x + 15, y + 13, 7, 18)
    g.fillRect(x + 35, y + 8, 9, 12)
    g.beginPath()
    g.moveTo(x - 7, y + 1)
    g.lineTo(x + 3, y - 11)
    g.lineTo(x + 44, y - 11)
    g.lineTo(x + 59, y + 1)
    g.fill()
  }
  for (let i = 0; i < 350; i++) {
    const x = r() * width
    if (x < 336 || x > 1034) {
      g.fillStyle = i % 3 ? '#203a33b0' : '#8c683387'
      dot(x, 346 + Math.sin(0.02 * x) * 22 + r() * 65, r() * 21, r() * 15)
    }
  }
  g.font = 'bold 47px STXingkai,KaiTi,serif'
  g.fillStyle = '#26332b'
  ;[...'常山港'].forEach((c, i) => g.fillText(c, 1156, 76 + i * 55))
  seal(g, 1160, 212, 40)
}
let display: T.CanvasTexture | undefined
export function panorama() {
  display = canvas(width, height, river)
  return new T.MeshStandardMaterial({
    map: display,
    emissiveMap: display,
    emissive: '#fff8dc',
    emissiveIntensity: 0.136,
  })
}
export function hang(work: HTMLCanvasElement | null) {
  if (!display) return
  const g = (display.image as HTMLCanvasElement).getContext('2d')!
  if (work) g.drawImage(work, 0, 0, width, height)
  else river(g)
  display.needsUpdate = true
}
export function hanging(title: string) {
  const map = canvas(286, 1024, (g) => {
    paper(g, 286, 1024)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#302c28'
    g.font = 'bold 163px STXingkai,KaiTi,serif'
    ;[...title].forEach((c, i) => g.fillText(c, 142 + Math.sin(i * 4) * 8, 147 + i * 196))
    seal(g, 98, 859, 81)
  })
  return new T.MeshLambertMaterial({ map })
}
