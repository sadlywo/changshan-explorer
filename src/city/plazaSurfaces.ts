import * as T from 'three'
import { canvas, rng } from '../world/materials'

type Finish = 'marble' | 'ash' | 'carpet' | 'brass' | 'jade' | 'ivory' | 'ink' | 'mist' | 'linen'
const mats = new Map<Finish, T.MeshStandardMaterial>()
const colors = {
  marble: '#f1e4ca',
  ash: '#ba8151',
  carpet: '#c4ad91',
  brass: '#b6996a',
  jade: '#526456',
  ivory: '#e4dfd7',
  ink: '#f0dfc6',
  mist: '#f7ebdf',
  linen: '#bfd1ce',
}
export function finish(key: Finish) {
  const known = mats.get(key)
  if (known) return known
  const rand = rng(349),
    art = key === 'ink' || key === 'mist',
    w = art ? 1024 : 512,
    h = 512
  const map = canvas(w, h, (g) => {
    g.fillStyle = colors[key]
    g.fillRect(0, 0, w, h)
    const amber = key === 'brass' || key === 'ash'
    const base = g.createLinearGradient(0, 0, w * (amber ? 1 : 0.25), amber ? 0 : h)
    ;['#fff3cc29', '#59392712', '#ffffff20', '#241c141b', '#fff6dd18', '#2514051c'].forEach((c, i) =>
      base.addColorStop(i / 5, c),
    )
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    if (art) {
      const land = key === 'ink'
      const layers = land
        ? ['#a7bbb5', '#79978f', '#62867a', '#376660', '#254c4e']
        : ['#e4d6c4', '#d5bfaa', '#c8a992']
      layers.forEach((color, j) => {
        const ridge = (x: number) => {
          const x0 = x / w
          return land
            ? 77 +
                j * 64 +
                58 * Math.sin(x0 * 6.3 + j * 0.41 + 1) +
                64 * (0.5 + Math.cos(x0 * 12.5 + j)) +
                17 * Math.sin(28 * x0 + j) +
                4 * Math.cos(126 * x0 + j)
            : 246 + j * 42 + 44 * Math.sin(x0 * 6 + j) + 8 * Math.cos(27 * x0 + j)
        }
        const fog = g.createLinearGradient(0, j * 65 + 118, 0, j * 65 + 248)
        fog.addColorStop(0, color)
        fog.addColorStop(1, color + '16')
        g.fillStyle = fog
        g.beginPath()
        g.moveTo(0, h)
        for (let x = 0; x <= w; x += 2) g.lineTo(x, ridge(x) + rand() * (land ? 8 : 2))
        g.lineTo(w, h)
        g.fill()
        if (!land) return
        for (let i = 0; i < 1350; i++) {
          const x = rand() * w,
            y = ridge(x) + rand() ** 3 * 60
          g.fillStyle = i % 4 ? color + '6d' : '#66512f61'
          g.fillRect(x, y - 4, 1 + rand() * 5, 1 + rand() * 8)
        }
      })
      if (land) {
        for (let j = 0; j < 4; j++) {
          const x = 105 + j * 225 + rand() * 62,
            y = 355 + rand() * 92
          for (let i = 0; i < 43; i++) {
            g.fillStyle = rand() < 0.5 ? '#24443e99' : '#6447358f'
            g.beginPath()
            g.ellipse(x + rand() * 127, y + rand() * 19, rand() * 16, 4 + rand() * 10, 0, 0, 7)
            g.fill()
          }
          for (let i = 0; i < 5; i++) {
            const u = x + 18 + i * 15,
              v = y + rand() * 12
            g.fillStyle = '#fff7e0'
            g.fillRect(u, v, 17, 11)
            g.fillStyle = '#2e4140'
            g.fillRect(u + 3, v + 6, 4, 5)
            g.beginPath()
            g.moveTo(u - 3, v + 2)
            g.lineTo(u + 5, v - 7)
            g.lineTo(u + 16, v - 6)
            g.lineTo(u + 20, v + 2)
            g.fill()
          }
        }
        g.fillStyle = '#a33c27'
        g.fillRect(951, 79, 18, 20)
        g.fillStyle = '#433b31'
        g.font = '26px KaiTi'
        ;['江', '山', '如', '画'].forEach((c, i) => g.fillText(c, 906, 77 + i * 28))
      }
    }
    if (key === 'carpet') {
      for (let j = 0; j < 16; j++) {
        const x = rand() * w,
          y = rand() * h
        for (const a of [-512, 0, 512])
          for (const b of [-512, 0, 512]) {
            g.beginPath()
            for (let i = 0; i <= 233; i++) {
              const k = (i / 233) * Math.PI * 2,
                r = 38 + 16 * Math.cos(k * 5 + j) + 8 * Math.sin(k * 8 + j)
              g.lineTo(x + a + r * Math.cos(k), y + b + r * Math.sin(k))
            }
            g.lineWidth = 1.7
            g.strokeStyle = j % 3 ? '#6a513970' : '#f3e4c899'
            g.stroke()
          }
      }
    }
    if (key === 'marble' || key === 'jade') {
      for (let j = 0; j < 125; j++) {
        let x = rand() * w,
          y = rand() * h
        g.beginPath()
        g.moveTo(x, y)
        for (let k = 0; k < 55; k++) {
          x += rand() * 10 - 1
          y += rand() * 10 - 3
          g.lineTo(x, y)
        }
        g.strokeStyle = j % 3 ? '#6a463513' : '#fffbe430'
        g.lineWidth = rand() * 2.7
        g.stroke()
      }
    }
    for (let i = 0; i < 14500; i++) {
      g.fillStyle = i % 2 ? '#261e130f' : '#fffefa17'
      g.fillRect(w * rand(), h * rand(), rand() * 2, amber ? rand() * 85 : 1 + rand() * 1.9)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: key === 'marble' || key === 'brass' ? 0.27 : 0.72,
    metalness: key === 'brass' ? 0.34 : 0,
    emissive: art ? 0x605951 : 0x231e18,
    emissiveMap: map,
  })
  mats.set(key, mat)
  return mat
}
