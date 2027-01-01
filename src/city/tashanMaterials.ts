import * as T from 'three'
import { canvas, night, rng } from '../world/materials'

// High seams run in the same direction as the ribs in the sampled roof surfaces.
export const tile = (function () {
  const r = rng(4600)
  const map = canvas(512, 512, (g) => {
    for (let i = 0; i < 4; i++) {
      const x = i * 128
      const grad = g.createLinearGradient(x, 0, x + 128, 0)
      for (const [k, c] of [
        [0, '#505762'],
        [0.125, '#4c545b'],
        [0.23, '#292e35'],
        [0.35, '#565e66'],
        [0.44, '#797f86'],
        [0.52, '#73787b'],
        [0.7, '#292f36'],
        [0.83, '#545963'],
        [1, '#505762'],
      ] as const)
        grad.addColorStop(k, c)
      g.fillStyle = grad
      g.fillRect(x, 0, 128, 512)
      for (let j = -1; j < 9; j++) {
        const y = j * 64 + 3
        g.fillStyle = r() > 0.5 ? '#dadacb13' : '#0f151d0e'
        g.fillRect(x, y, 128, 64)
        g.fillStyle = '#1b232c'
        g.fillRect(x + 27, y + 5, 67, 4)
        g.fillStyle = '#989791'
        g.fillRect(x + 30, y + 3, 63, 2.1)
        g.fillStyle = '#1b232c'
        g.fillRect(x, y + 36, 27, 5)
        g.fillRect(x + 94, y + 36, 34, 5)
        g.fillStyle = '#83898f'
        g.fillRect(x, y + 34, 27, 2)
        g.fillRect(x + 94, y + 34, 34, 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.025,
    roughness: 0.61,
    side: T.DoubleSide,
  })
})()

function textured(wood: boolean) {
  const r = rng(7601 + Number(wood))
  const map = canvas(384, 512, (g) => {
    g.fillStyle = wood ? '#60382e' : '#e6dece'
    g.fillRect(0, 0, 384, 512)
    for (let i = 0; i < 1450; i++) {
      const x = r() * 384,
        y = r() * 512
      g.fillStyle = wood
        ? r() > 0.33
          ? '#2a14102a'
          : '#ffdec61a'
        : r() > 0.3
          ? '#321f1407'
          : '#ffffff16'
      g.fillRect(x, y, (wood ? 1.3 : 16) * r() + 0.2, (wood ? 130 : 33) * r())
    }
    const shade = g.createLinearGradient(0, 0, 0, 512)
    shade.addColorStop(0, '#2a221742')
    shade.addColorStop(0.052, '#2a221700')
    shade.addColorStop(0.86, '#2a221700')
    shade.addColorStop(1, wood ? '#150e1f55' : '#314b269a')
    g.fillStyle = shade
    g.fillRect(0, 0, 384, 512)
    for (let i = 0; i < 2000; i++) {
      g.fillStyle = r() < 0.5 ? '#372d1435' : '#ffddbf1c'
      const y = r() ** 3
      g.fillRect(r() * 384, 512 - y * 90, r() * 5, r() * 10)
    }
    const img = g.getImageData(0, 0, 384, 512)
    for (let i = 0; i < img.data.length; i += 4) {
      const value = (r() + r() - 1) * 29
      for (let j = 0; j < 3; j++) img.data[i + j] += value
    }
    g.putImageData(img, 0, 0)
  })
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.023,
    roughness: wood ? 0.63 : 0.835,
  })
}
export const limestone = textured(false),
  lacquer = textured(true)

export function nameBoard(text: string, park: boolean) {
  const w = park ? 1280 : 640,
    h = park ? 360 : 256
  const map = canvas(w, h, (g) => {
    const r = rng(6723 + w)
    g.fillStyle = park ? '#22211f' : '#2f211d'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 950; i++) {
      g.fillStyle = r() > 0.5 ? '#d6af900b' : '#11090214'
      g.fillRect(r() * w, r() * h, r() * 395, 0.35 + r() * 1.9)
    }
    g.strokeStyle = park ? '#644539' : '#9f7546'
    g.lineWidth = 3
    for (const k of [8, 17]) g.strokeRect(k, k, w - k * 2, h - k * 2)
    if (!park) {
      for (const x of [20, w - 60]) for (const y of [20, h - 60]) g.strokeRect(x, y, 40, 40)
    }
    const width = w * (park ? 0.866 : 0.83),
      fg = park ? '#d19961' : '#deb776'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '500 ' + Math.round(h * 0.727) + 'px "STXingkai","KaiTi","STKaiti","Microsoft YaHei",serif'
    for (const [i, s] of Array.from(text).entries()) {
      const x = (w - width) / 2 + ((i + 0.5) * width) / text.length
      g.save()
      g.translate(x, h * (0.537 + (r() - 0.5) * 0.045))
      g.rotate((r() - 0.5) * 0.095)
      g.fillStyle = '#090403'
      g.fillText(s, 4, 7)
      g.fillStyle = fg
      g.fillText(s, 0, 0)
      g.restore()
    }
    if (park) {
      // Small abstract red seals instead of inventing a signature for the inscribed stone.
      g.fillStyle = '#953d2a'
      g.fillRect(w - 78, h - 120, 30, 33)
      g.fillRect(w - 78, h - 78, 30, 30)
      g.strokeStyle = '#d2875b'
      g.strokeRect(w - 73, h - 115, 20, 22)
    }
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffb277',
    emissiveIntensity: 0.13,
    roughness: 0.695,
  })
  night.push(mat)
  return mat
}

export function paving() {
  const map = canvas(1024, 512, (g) => {
    const r = rng(60249)
    g.scale(1024 / 18, 512 / 6)
    g.fillStyle = '#696763'
    g.fillRect(0, 0, 18, 6)
    g.fillStyle = '#b4a697'
    for (const x of [0, 3, 6, 11.79, 14.79, 17.79]) g.fillRect(x, 0, 0.21, 6)
    for (const y of [0, 2.9, 5.79]) g.fillRect(0, y, 18, 0.21)
    g.beginPath()
    g.moveTo(6.19, 3)
    g.lineTo(9, 0.16)
    g.lineTo(11.81, 3)
    g.lineTo(9, 5.84)
    g.closePath()
    g.fill()
    g.strokeStyle = '#d4cec1'
    g.lineWidth = 0.028
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 0.75,
          y = j * 0.75
        g.fillStyle = r() > 0.55 ? '#16181112' : '#fff2d80e'
        g.fillRect(x, y, 0.75, 0.75)
        g.fillStyle = '#17181488'
        g.fillRect(x, y, 0.75, 0.008)
        g.fillRect(x, y, 0.008, 0.75)
        g.fillStyle = '#f2ebdb55'
        g.fillRect(x, y - 0.008, 0.75, 0.008)
        g.fillRect(x - 0.008, y, 0.008, 0.75)
      }
    g.resetTransform()
    for (let i = 0; i < 39000; i++) {
      g.fillStyle = r() > 0.46 ? '#36373227' : '#f2ede221'
      g.fillRect(r() * 1024, r() * 512, r() * 2.65, r() * 2.65)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.44, bumpMap: map, bumpScale: 0.01 })
}
