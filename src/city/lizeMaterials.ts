import * as T from 'three'
import { canvas, rng, night } from '../world/materials'

const r = rng(144156)
function finish(map: T.CanvasTexture, bumpScale = 0.017) {
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale,
    roughness: 0.899,
    side: T.DoubleSide,
  })
}

function limewash(seed: number, streaks: number) {
  const r = rng(seed)
  return finish(
    canvas(1024, 768, (g) => {
      g.fillStyle = '#f6f6f6'
      g.fillRect(0, 0, 1024, 768)
      for (let i = 0; i < 7500; i++) {
        g.fillStyle = r() < 0.64 ? '#28291f09' : '#fffdfa28'
        g.fillRect(r() * 1024, r() * 768, r() * 27, r() * 46)
      }
      for (let i = 0; i < streaks; i++) {
        const x = r() * 1024,
          y = 65 + r() * 525,
          w = 1.6 + r() * 9,
          strength = 0.15 + 0.76 * r()
        for (let v = y; v < 765; v += 8) {
          const p = x + 3.7 * Math.sin(v * 0.05 + i) + 1.3 * Math.sin(v * 0.36)
          const spread = (1 + r() * 1.9) * w
          const col = g.createLinearGradient(p - spread, 0, p + spread, 0)
          col.addColorStop(0, '#31332a00')
          col.addColorStop(0.5, '#24251d67')
          col.addColorStop(1, '#35393400')
          g.globalAlpha = strength * (0.45 + 0.55 * Math.sin(v * 0.032 + i) ** 2)
          g.fillStyle = col
          g.fillRect(p - spread, v, 2 * spread, 8)
          for (let j = 0; j < 8; j++) {
            g.fillStyle = r() > 0.45 ? '#2422138a' : '#44503458'
            g.fillRect(p + (r() + r() - 1) * spread * 1.6, v + r() * 10, 1 + r() * 5, r() * 9)
          }
        }
      }
      g.globalAlpha = 1
      for (let j = 0; j < 11; j++)
        for (let i = -1; i < 20; i++) {
          const x = 56 * i + (j % 2) * 28,
            y = 768 - 23 * (j + 1)
          const wear = 2.4 + Math.sin((i + seed) * 0.68) * 2.52 + Math.cos(i * 2.5) * 1.4 + r() * 2.9
          if (j > wear) continue
          g.fillStyle = '#ab9e87'
          g.fillRect(x, y, 56, 23)
          g.fillStyle = ['#62605a', '#4c5354', '#615d52', '#767668', '#484944'][Math.floor(r() * 5)]
          g.fillRect(x + 1, y + 1, 54, 21)
          if (j > wear - 1.3) {
            g.fillStyle = '#e0ded9'
            g.beginPath()
            g.moveTo(x, y)
            g.lineTo(x + 56, y)
            for (let t = 56; t >= 0; t -= 4) g.lineTo(x + t, y + 4 + 14 * r())
            g.fill()
          }
        }
      const damp = g.createLinearGradient(0, 0, 0, 768)
      damp.addColorStop(0, '#28251e96')
      damp.addColorStop(0.108, '#2a2a2400')
      damp.addColorStop(0.72, '#34342900')
      damp.addColorStop(1, '#201f17cf')
      g.fillStyle = damp
      g.fillRect(0, 0, 1024, 768)
      const d = g.getImageData(0, 0, 1024, 768)
      for (let i = 0; i < d.data.length; i += 4) {
        const n = (r() + r() - 1) * 45
        for (let j = 0; j < 3; j++) d.data[i + j] += n
      }
      g.putImageData(d, 0, 0)
    }),
    0.045,
  )
}
export const plaster = limewash(144156, 25),
  westPlaster = limewash(2199, 21)

export const slate = finish(
  canvas(512, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 64,
        c = g.createLinearGradient(x, 0, x + 64, 0)
      ;['#24272b', '#4e5554', '#535756', '#262a30', '#191c20', '#27292a'].forEach((v, k) =>
        c.addColorStop(k / 5, v),
      )
      g.fillStyle = c
      g.fillRect(x, 0, 64, 512)
      for (let j = 0; j < 10; j++) {
        const y = j * 51.2
        g.fillStyle = r() < 0.5 ? '#fffbe813' : '#02040828'
        g.fillRect(x, y, 64, 51)
        g.fillStyle = '#868680'
        g.fillRect(x, y + 1, 64, 2)
        g.fillStyle = '#191e23'
        g.fillRect(x, y + 3, 64, 4)
      }
    }
  }),
  0.043,
)
slate.map!.wrapS = slate.map!.wrapT = T.RepeatWrapping

export const oak = finish(
  canvas(256, 512, (g) => {
    g.fillStyle = '#633f2b'
    g.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 2100; i++) {
      g.fillStyle = r() > 0.37 ? '#1f130f28' : '#fcba6726'
      g.fillRect(r() * 256, r() * 512, r() * 3, r() * 90)
    }
    const shade = g.createLinearGradient(0, 0, 0, 512)
    shade.addColorStop(0, '#140d09aa')
    shade.addColorStop(0.24, '#170f0c00')
    shade.addColorStop(0.83, '#150e0a00')
    shade.addColorStop(1, '#1c120fa3')
    g.fillStyle = shade
    g.fillRect(0, 0, 256, 512)
  }),
)
export function lizeBoard(txt: string, rows = 1) {
  const w = rows === 1 ? 1024 : 256,
    h = rows === 1 ? 376 : 1024
  const map = canvas(w, h, (g) => {
    g.fillStyle = rows === 1 ? '#241c17' : '#645f53'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = rows === 1 ? '#bd985e' : '#afa68d'
    g.lineWidth = 4
    for (const k of [9, 22]) g.strokeRect(k, k, w - 2 * k, h - 2 * k)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = rows === 1 ? '#efd597' : '#ded3ae'
    g.font = (rows === 1 ? 252 : 155) + 'px "KaiTi","STKaiti",serif'
    Array.from(txt).forEach((letter, i) => {
      const t = (i + 0.5) / txt.length
      g.fillText(
        letter,
        w * (rows === 1 ? 0.08 + 0.84 * t : 0.5),
        h * (rows === 1 ? 0.535 : 0.07 + t * 0.86),
      )
    })
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#df9852',
    emissiveIntensity: 0.065,
  })
  if (rows === 1) night.push(mat)
  return mat
}
