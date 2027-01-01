import type { CityData, Point, Stop } from './types'
import './atlas.css'

type Position = { x: number; z: number }
type Mode = 'walk' | 'bike' | 'car'
type Edge = { u: number; v: number; len: number }
type Pin = { point: Point; edge: Edge; t: number; d: number }
type Camera = { x: number; z: number; k: number }
type Ctx = CanvasRenderingContext2D
const clamp = (x: number, l: number, h: number) => Math.min(h, Math.max(l, x))
const metres = (n: number) =>
  n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 1 : 2) + ' km' : Math.round(n) + ' m'
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const xy = (p: Position): Point => [p.x, p.z]
function foot(p: Position, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const t = clamp(((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  const point: Point = [a[0] + dx * t, a[1] + dz * t]
  return { point, t, d: Math.hypot(point[0] - p.x, point[1] - p.z) }
}
// Only nodes shared by the data connect roads, so a crossing below a bridge stays separate.
function buildGraph(data: CityData, car: boolean) {
  const vertices: Point[] = [],
    edges: Edge[] = [],
    adj: [number, number][][] = []
  const ids = new Map<string, number>()
  function id(p: Point) {
    const key = p.join(',')
    if (ids.has(key)) return ids.get(key)!
    ids.set(key, vertices.length)
    adj.push([])
    return vertices.push(p) - 1
  }
  for (const r of data.roads) {
    if (car && r.s === 0) continue
    let u = -1
    for (const p of r.p) {
      const v = id(p)
      if (u >= 0 && u !== v) {
        const len = gap(vertices[u], p)
        edges.push({ u, v, len })
        adj[u].push([v, len])
        adj[v].push([u, len])
      }
      u = v
    }
  }
  const component = new Int32Array(vertices.length).fill(-1)
  let nc = 0
  for (let i = 0; i < vertices.length; i++) {
    if (component[i] >= 0) continue
    const q = [i]
    component[i] = nc
    while (q.length) {
      const n = q.pop()!
      for (const [m] of adj[n])
        if (component[m] < 0) {
          component[m] = nc
          q.push(m)
        }
    }
    nc++
  }
  function anchors(p: Position) {
    const best: Pin[] = []
    for (const edge of edges) {
      const { u, v } = edge,
        c = component[u],
        a = vertices[u],
        b = vertices[v]
      const lim = best[c]?.d ?? 120
      if (
        p.x < Math.min(a[0], b[0]) - lim ||
        p.x > Math.max(a[0], b[0]) + lim ||
        p.z < Math.min(a[1], b[1]) - lim ||
        p.z > Math.max(a[1], b[1]) + lim
      )
        continue
      const f = foot(p, a, b)
      if (f.d < lim) best[c] = { ...f, edge }
    }
    return best
  }
  return function find(from: Position, to: Position): Point[] {
    const a = anchors(from),
      b = anchors(to)
    let best = Infinity,
      c = -1
    for (let i = 0; i < nc; i++)
      if (a[i] && b[i] && a[i].d + b[i].d < best) {
        best = a[i].d + b[i].d
        c = i
      }
    if (c < 0) return []
    const start = a[c],
      end = b[c]
    if (start.edge === end.edge) return [start.point, end.point]
    const cost = new Float64Array(vertices.length).fill(Infinity)
    const prev = new Int32Array(vertices.length).fill(-1)
    const heap: [number, number][] = []
    function add(n: number, d: number, from: number) {
      if (cost[n] <= d) return
      cost[n] = d
      prev[n] = from
      let i = heap.length
      while (i > 0 && heap[(i - 1) >> 1][0] > d) {
        heap[i] = heap[(i - 1) >> 1]
        i = (i - 1) >> 1
      }
      heap[i] = [d, n]
    }
    for (const n of [start.edge.u, start.edge.v]) add(n, gap(start.point, vertices[n]), -1)
    let goal = -1,
      shortest = Infinity
    while (heap.length) {
      const [d, n] = heap[0],
        last = heap.pop()!
      if (d >= shortest) break
      if (heap.length) {
        let i = 0
        while (2 * i + 1 < heap.length) {
          let j = 2 * i + 1
          if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++
          if (last[0] <= heap[j][0]) break
          heap[i] = heap[j]
          i = j
        }
        heap[i] = last
      }
      if (d > cost[n]) continue
      if (n === end.edge.u || n === end.edge.v) {
        const total = d + gap(end.point, vertices[n])
        if (total < shortest) {
          goal = n
          shortest = total
        }
      }
      for (const [i, len] of adj[n]) add(i, d + len, n)
    }
    if (goal < 0) return []
    const points = [end.point]
    for (let n = goal; n >= 0; n = prev[n]) points.push(vertices[n])
    points.push(start.point)
    points.reverse()
    return points.filter((p, i) => !i || gap(p, points[i - 1]) > 0.015)
  }
}

function vector(d: string) {
  return (
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    d +
    '"/></svg>'
  )
}
const icon = {
  close: vector('M6 6l12 12m0-12L6 18'),
  plus: vector('M5 12h14m-7-7v14'),
  minus: vector('M5 12h14'),
  fit: vector('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'),
  self: vector('M12 2v4m0 12v4M2 12h4m12 0h4M12 5a7 7 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0'),
  route: vector('M5 19a2 2 0 1 0 0-.01M19 5a2 2 0 1 0 0-.01M7 17h9a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7'),
  walk: vector('M14 2a1.7 1.7 0 1 0 .1 0M5 12l2-3 5-2 3 5 4 1M12 8l-2 6 5 3 1 5m-6-8-2 5-4 2'),
  bike: vector(
    'M5 12a4 4 0 1 0 .01 0M19 12a4 4 0 1 0 .01 0M5 16l4-7h7l-5 7H5m6 0L8 7m-2 0h4m9 9L15 4h-3',
  ),
  car: vector('M3 12l2-6h14l2 6v6H3zM3 12h18M7 15h1m8 0h1M5 18v2m14-2v2'),
  go: vector('M4 12h16m-6-6 6 6-6 6'),
  arrow: vector('M12 21V3m-7 7 7-7 7 7'),
}
const cssFont = '"Microsoft YaHei","PingFang SC",sans-serif'
function paintTerrain(data: CityData) {
  const h = data.hills
  if (!h) return
  const img = document.createElement('canvas')
  img.width = h.nx
  img.height = h.nz
  const ctx = img.getContext('2d')!,
    r = ctx.createImageData(h.nx, h.nz)
  for (let i = 0; i < h.heights.length; i++) {
    const value = h.heights[i]
    const slope = clamp(
      ((h.heights[i - 1] || 0) + (h.heights[i - h.nx] || 0) - value * 2) * 0.82,
      -33,
      27,
    )
    const tint = clamp(Math.sqrt(value / 150), 0, 1)
    r.data.set(
      [
        207 - 72 * tint + slope,
        213 - 47 * tint + slope,
        177 - 43 * tint + slope,
        240 * clamp(value / 18, 0, 1),
      ],
      4 * i,
    )
  }
  ctx.putImageData(r, 0, 0)
  return img
}
function canvasSize(el: HTMLCanvasElement, dpr: number) {
  const w = el.clientWidth,
    h = el.clientHeight
  const dw = Math.round(w * dpr),
    dh = Math.round(h * dpr)
  if (el.width !== dw || el.height !== dh) {
    el.width = dw
    el.height = dh
  }
  const ctx = el.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { w, h, ctx }
}
function routeLength(route: Point[]) {
  let n = 0
  for (let i = 1; i < route.length; i++) n += gap(route[i], route[i - 1])
  return n
}
function formatNumber(i: number) {
  return String(i + 1).padStart(2, '0')
}

export function atlas(
  data: CityData,
  stops: Stop[],
  jump: (index: number, mode: Mode) => void,
  close: () => void,
) {
  const graphs = new Map<boolean, ReturnType<typeof buildGraph>>()
  function path(from: Position, to: Position, car: boolean) {
    if (!graphs.has(car)) graphs.set(car, buildGraph(data, car))
    return graphs.get(car)!(from, to)
  }
  const host = document.createElement('div')
  host.className = 'cs-guide'
  host.innerHTML = `
   <button class="cs-mini" aria-label="打开城区地图" title="城区地图 M" hidden>
    <canvas></canvas><span>城区导览 <kbd>M</kbd></span>
   </button>
   <button class="cs-way" hidden><b>${icon.arrow}</b><span></span><em></em></button>
   <section class="cs-atlas" role="dialog" aria-modal="true" aria-label="常山城区漫游图" hidden>
     <aside>
       <header><div><h2>常山漫游图</h2><i>城<br>区</i></div><small></small></header>
       <div class="cs-stop-list"></div>
       <div class="cs-plan">
        <div><strong></strong><span class="cs-km"></span></div>
        <p></p>
        <div class="cs-modes" role="group" aria-label="直达方式">
          <button data-mode="walk">${icon.walk}步行</button><button data-mode="bike">${icon.bike}骑车</button><button data-mode="car">${icon.car}驾车</button>
        </div>
        <div class="cs-actions"><button class="cs-navigate">${icon.route}<span>沿路导航</span></button><button class="cs-jump">直接前往 ${icon.go}</button></div>
       </div>
     </aside>
     <div class="cs-sheet">
      <canvas aria-label="拖动平移，滚轮或双指缩放，点击编号选择目的地"></canvas>
      <div class="cs-map-title">浙江 · 衢州 <i></i> 常山</div>
      <button class="cs-close" aria-label="关闭地图" title="关闭地图 Esc">${icon.close}</button>
      <div class="cs-tools">
       <button class="cs-self" title="回到我的位置" aria-label="回到我的位置">${icon.self}</button>
       <button class="cs-fit" title="全城概览" aria-label="全城概览">${icon.fit}</button>
       <button class="cs-plus" title="放大" aria-label="放大">${icon.plus}</button>
       <button class="cs-minus" title="缩小" aria-label="缩小">${icon.minus}</button>
      </div>
      <div class="cs-credit">${data.edition === 'illustration' ? '原创示意城区 · 仅供游戏导览' : '游戏导览 · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>'}</div>
     </div>
   </section>`
  document.body.append(host)
  const get = <T extends HTMLElement = HTMLElement>(sel: string) => host.querySelector<T>(sel)!
  const sheet = get('.cs-atlas'),
    canvas = get<HTMLCanvasElement>('.cs-sheet canvas')
  const mini = get('.cs-mini'),
    small = get<HTMLCanvasElement>('.cs-mini canvas'),
    message = get('.cs-way')
  const list = get('.cs-stop-list'),
    nav = get<HTMLButtonElement>('.cs-navigate')
  const modeButtons = [...host.querySelectorAll<HTMLButtonElement>('.cs-modes button')]
  const pinButtons = stops.map((s, i) => {
    const btn = document.createElement('button')
    btn.innerHTML = '<i>' + formatNumber(i) + '</i><span></span><em></em>'
    btn.querySelector('span')!.textContent = s.name
    btn.onclick = () => choose(i, true)
    list.append(btn)
    return btn
  })
  get('header small').textContent = '沿江 · 老城 · 新区　 /　' + stops.length + ' 处停靠点'
  const [x0, z0, x1, z1] = data.bounds
  let player = { x: 0, z: 0, a: 0 },
    mode = 'walk',
    pick: Mode = 'walk',
    selected = 0,
    destination = -1
  let preview: Point[] = [],
    route: Point[] = [],
    routeCar = false,
    lastPlan = 0,
    arrivedUntil = 0
  const cam: Camera = { x: 0, z: 0, k: 0.1 }
  const layers = Array.from({ length: 5 }, () => new Path2D()),
    water = new Path2D(),
    vegetation = new Path2D()
  const blocks = new Map<number, Path2D>()
  const sites = new Path2D()
  let inkReady = false
  let terrain: HTMLCanvasElement | undefined
  function trace(path: Path2D | Ctx, points: Point[]) {
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i]
      if (i) path.lineTo(x, z)
      else path.moveTo(x, z)
    }
  }
  const labels: { text: string; weight: number; points: Point[] }[] = []
  for (const road of data.roads) {
    const weight = road.b && road.s ? 4 : road.s === 0 ? 0 : road.w >= 6 ? 3 : road.w >= 4 ? 2 : 1
    trace(layers[weight], road.p)
    if (road.n && road.p.length > 1) labels.push({ text: road.n, weight, points: road.p })
  }
  labels.sort((a, b) => b.weight - a.weight || b.points.length - a.points.length)
  for (const ring of data.banks) {
    trace(water, ring)
    water.closePath()
  }
  function addBlock(p: Path2D, x: number, z: number, a: number, w: number, d: number) {
    const u = Math.cos(a),
      v = Math.sin(a)
    p.moveTo(x - (u * w) / 2 - (v * d) / 2, z + (v * w) / 2 - (u * d) / 2)
    p.lineTo(x + (u * w) / 2 - (v * d) / 2, z - (v * w) / 2 - (u * d) / 2)
    p.lineTo(x + (u * w) / 2 + (v * d) / 2, z - (v * w) / 2 + (u * d) / 2)
    p.lineTo(x - (u * w) / 2 + (v * d) / 2, z + (v * w) / 2 + (u * d) / 2)
    p.closePath()
  }
  function ink() {
    if (inkReady) return
    for (const tile of data.areas?.green || [])
      for (const poly of tile)
        for (const ring of poly) {
          trace(vegetation, ring)
          vegetation.closePath()
        }
    for (const [x, z, a, w, d] of data.buildings || []) {
      const key = Math.floor(x / 360) * 1000 + Math.floor(z / 360)
      if (!blocks.has(key)) blocks.set(key, new Path2D())
      addBlock(blocks.get(key)!, x, z, a, w, d)
    }
    for (const [, x, z, a, w, d] of data.places || []) addBlock(sites, x, z, a, w, d)
    inkReady = true
  }
  const hits: { x: number; y: number; w: number; h: number; i: number }[] = []
  let frame = 0
  function redraw() {
    if (!frame && !sheet.hidden)
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!sheet.hidden) draw(canvas, cam, false)
      })
  }

  function world(ctx: Ctx, c: Camera, w: number, h: number, tiny: boolean) {
    const k = c.k
    ctx.fillStyle = '#ebe5d2'
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.scale(k, k)
    ctx.translate(-c.x, -c.z)
    ink()
    ctx.fillStyle = '#cdd6ad'
    ctx.fill(vegetation, 'evenodd')
    const hill = data.hills
    if (hill) {
      terrain ??= paintTerrain(data)
      if (terrain)
        ctx.drawImage(
          terrain,
          hill.x - hill.step / 2,
          hill.z - hill.step / 2,
          hill.step * hill.nx,
          hill.step * hill.nz,
        )
    }
    ctx.fillStyle = k > 0.4 ? '#cbbda6' : '#cfc4ae'
    for (
      let i = Math.floor((c.x - w / 2 / k - 48) / 360);
      i <= Math.floor((c.x + w / 2 / k + 48) / 360);
      i++
    )
      for (
        let j = Math.floor((c.z - h / 2 / k - 48) / 360);
        j <= Math.floor((c.z + h / 2 / k + 48) / 360);
        j++
      ) {
        const block = blocks.get(i * 1000 + j)
        if (block) ctx.fill(block)
      }
    ctx.fillStyle = '#bd8367'
    ctx.fill(sites)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#92c6c8'
    ctx.strokeStyle = '#79aeb3'
    ctx.lineWidth = 1.1 / k
    ctx.stroke(water)
    ctx.fill(water)
    if (!tiny) {
      ctx.save()
      ctx.clip(water)
      ctx.strokeStyle = '#daeee753'
      ctx.lineWidth = 0.8 / k
      for (let z = (Math.floor(((c.z - h / k / 2) * k) / 6) * 6) / k; z < c.z + h / k / 2; z += 6 / k) {
        ctx.beginPath()
        ctx.moveTo(c.x - w / k / 2, z)
        ctx.lineTo(c.x + w / k / 2, z - 8 / k)
        ctx.stroke()
      }
      ctx.restore()
    }
    const minLayer = k < 0.095 ? 1 : 0
    for (let casing = 1; casing >= 0; casing--) {
      for (let i = minLayer; i < layers.length; i++) {
        const width = Math.max([0.6, 1, 1.8, 2.6, 2.9][i] / k, [2, 5.8, 9, 13, 11][i])
        ctx.lineWidth = width + (casing ? 1.45 : 0) / k
        ctx.strokeStyle = casing
          ? ['#d0cbb8', '#d0c8af', '#c4b798', '#b8ab8a', '#729795'][i]
          : ['#f9f3df', '#fdf9ed', '#fffcf1', '#ffefc4', '#fff7d7'][i]
        ctx.stroke(layers[i])
      }
    }
    ctx.restore()
    if (!tiny) {
      for (const [sx, sy, ex, ey] of [
        [x0, 0, x0 + 300, 0],
        [x1, 0, x1 - 300, 0],
        [0, z0, 0, z0 + 300],
        [0, z1, 0, z1 - 300],
      ]) {
        const a = (sx - c.x) * k + w / 2,
          b = (sy - c.z) * k + h / 2,
          u = (ex - c.x) * k + w / 2,
          v = (ey - c.z) * k + h / 2
        const edge = ctx.createLinearGradient(a, b, u, v)
        edge.addColorStop(0, '#ebe5d2')
        edge.addColorStop(1, '#ebe5d200')
        ctx.fillStyle = edge
        ctx.fillRect(0, 0, w, h)
      }
    }
  }
  const miniTile = document.createElement('canvas')
  const tileCam: Camera = { x: Infinity, z: Infinity, k: 0 }
  function draw(el: HTMLCanvasElement, c: Camera, tiny: boolean) {
    const { ctx, w, h } = canvasSize(el, Math.min(devicePixelRatio || 1, 2))
    if (!w || !h) return
    const k = c.k
    const screen = (x: number, z: number): Point => [(x - c.x) * k + w / 2, (z - c.z) * k + h / 2]
    if (tiny) {
      const size = 400,
        dpr = 1.5
      if (
        tileCam.k !== k ||
        Math.max(Math.abs(tileCam.x - c.x), Math.abs(tileCam.z - c.z)) * k >
          (size - Math.max(w, h)) * 0.48
      ) {
        miniTile.width = miniTile.height = size * dpr
        const buffer = miniTile.getContext('2d')!
        buffer.scale(dpr, dpr)
        Object.assign(tileCam, c)
        world(buffer, c, size, size, true)
      }
      const [x, y] = screen(tileCam.x, tileCam.z)
      ctx.drawImage(miniTile, x - size / 2, y - size / 2, size, size)
    } else {
      hits.length = 0
      world(ctx, c, w, h, false)
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const blocked: [number, number, number, number][] = []
    const reserve = (x: number, y: number, width: number, height: number) => {
      const x1 = x - width / 2,
        y1 = y - height / 2,
        x2 = x + width / 2,
        y2 = y + height / 2
      if (
        x1 < 4 ||
        y1 < 4 ||
        x2 > w - 4 ||
        y2 > h - 4 ||
        blocked.some(([a, b, u, v]) => a < x2 && u > x1 && b < y2 && v > y1)
      )
        return false
      blocked.push([x1, y1, x2, y2])
      return true
    }
    const trail = tiny ? route : preview
    const chosen = tiny ? destination : selected
    const [px, py] = screen(player.x, player.z)
    if (!tiny) {
      blocked.push(
        [0, 0, 169, 55],
        [w - 68, 0, w, 103],
        [w - 66, h - 225, w, h],
        [0, h - 33, w, h],
        [0, h - 68, 122, h],
      )
      reserve(px, py, 22, 22)
      for (const s of stops) {
        const [x, y] = screen(s.x, s.z)
        blocked.push([x - 12, y - 12, x + 12, y + 12])
      }
    }
    if (trail.length > 1) {
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(k, k)
      ctx.translate(-c.x, -c.z)
      ctx.beginPath()
      trace(ctx, trail)
      ctx.strokeStyle = '#fff9e8'
      ctx.lineWidth = (tiny ? 6 : 7.5) / k
      ctx.stroke()
      ctx.strokeStyle = '#176454'
      ctx.lineWidth = (tiny ? 3.1 : 4.5) / k
      ctx.stroke()
      ctx.strokeStyle = '#70c2a1'
      ctx.lineWidth = 1.4 / k
      ctx.stroke()
      if (chosen >= 0) {
        ctx.setLineDash([3 / k, 5 / k])
        ctx.strokeStyle = '#97462d'
        ctx.lineWidth = 2 / k
        const last = trail[trail.length - 1]
        ctx.beginPath()
        ctx.moveTo(last[0], last[1])
        ctx.lineTo(stops[chosen].x, stops[chosen].z)
        ctx.stroke()
      }
      ctx.restore()
    }
    const written = new Set<string>()
    const halo = (s: string, x: number, y: number, color: string) => {
      ctx.lineWidth = 3
      ctx.strokeStyle = '#faf5e8ec'
      ctx.strokeText(s, x, y)
      ctx.fillStyle = color
      ctx.fillText(s, x, y)
    }
    const pinPositions = new Map<number, Point>()
    const used: Point[] = [[px, py]]
    const order = [chosen, ...stops.map((_, i) => i).filter((i) => i !== chosen)]
    if (!tiny)
      for (const i of order) {
        const s = stops[i]
        if (!s) continue
        const p = screen(s.x, s.z)
        if (p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue
        const options: Point[] = [p]
        for (const dist of [14, 26, 35])
          for (const angle of [0, 1, 2, 3, 4, 5, 6, 7]) {
            const a = ((angle + i * 3) * Math.PI) / 4
            options.push([p[0] + Math.cos(a) * dist, p[1] + Math.sin(a) * dist])
          }
        const q = options.find(
          (q) =>
            q[0] > 12 &&
            q[0] < w - 12 &&
            q[1] > 12 &&
            q[1] < h - 12 &&
            used.every((a, j) => gap(a, q) > (j < 2 ? 25 : 20)),
        )
        if (!q) continue
        pinPositions.set(i, q)
        used.push(q)
        blocked.push([q[0] - 11, q[1] - 11, q[0] + 11, q[1] + 11])
        if (q !== p) {
          ctx.beginPath()
          ctx.moveTo(...p)
          ctx.lineTo(...q)
          ctx.lineWidth = 1.25
          ctx.strokeStyle = '#526d59'
          ctx.stroke()
        }
      }
    function roadText() {
      if (tiny || k <= 0.19) return
      ctx.font = '500 12px ' + cssFont
      for (const { text, weight, points } of labels) {
        if (written.has(text) || (k < 0.38 && weight < 2)) continue
        const tw = ctx.measureText(text).width + 12
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i]
          const [x, y] = screen((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
          if (x < 0 || y < 0 || x > w || y > h || gap(a, b) * k < tw * 0.72) continue
          const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
          if (!reserve(x, y, Math.abs(Math.cos(ang)) * tw + 17, Math.abs(Math.sin(ang)) * tw + 16))
            continue
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(Math.cos(ang) < 0 ? ang + Math.PI : ang)
          halo(text, 0, 0, '#68674e')
          ctx.restore()
          written.add(text)
          break
        }
      }
    }
    function pin(i: number) {
      if (i < 0 || !stops[i]) return
      const stop = stops[i]
      const q = tiny ? screen(stop.x, stop.z) : pinPositions.get(i)
      if (!q) return
      const [x, y] = q
      if (x < -15 || x > w + 15 || y < -15 || y > h + 15) return
      const active = chosen === i
      if (tiny && !active && Math.hypot(px - x, py - y) < 16) return
      const r = tiny ? (active ? 6 : 3) : active ? 14 : 10
      if (!tiny) {
        hits.push({ x, y, w: 30, h: 30, i })
        ctx.font = (active ? '700 14px ' : '600 12px ') + cssFont
        const width = ctx.measureText(stop.name).width + 16,
          height = active ? 27 : 21
        const off = r + width / 2 + 6
        const positions: Point[] = [
          [0, -r - 16],
          [0, r + 16],
          [off, 0],
          [-off, 0],
          [off, -19],
          [-off, -19],
          [off, 19],
          [-off, 19],
        ]
        for (const [dx, dy] of positions) {
          const tx = x + dx,
            ty = y + dy
          if (!reserve(tx, ty, width + 2, height)) continue
          if (active) {
            ctx.fillStyle = '#a44229'
            ctx.beginPath()
            ctx.roundRect(tx - width / 2, ty - height / 2, width, height, 7)
            ctx.fill()
            ctx.fillStyle = '#fff8e5'
            ctx.fillText(stop.name, tx, ty + 1)
          } else halo(stop.name, tx, ty + 1, '#244a40')
          hits.push({ x: tx, y: ty, w: width, h: height, i })
          break
        }
      }
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = active ? '#b54831' : '#244f43'
      ctx.fill()
      ctx.strokeStyle = '#fff7de'
      ctx.lineWidth = tiny ? 1 : 2
      ctx.stroke()
      if (!tiny) {
        ctx.fillStyle = '#fff7de'
        ctx.font = active ? 'bold 13px Arial' : 'bold 11px Arial'
        ctx.fillText(formatNumber(i), x, y + 0.4)
      }
    }
    for (const i of order) pin(i)
    roadText()
    if (px >= 0 && py >= 0 && px < w && py < h) {
      ctx.save()
      ctx.translate(px, py)
      ctx.fillStyle = '#2f78a83a'
      ctx.beginPath()
      ctx.arc(0, 0, 17, 0, Math.PI * 2)
      ctx.fill()
      ctx.rotate(-player.a)
      ctx.beginPath()
      ctx.moveTo(0, -12)
      ctx.lineTo(8, 9)
      ctx.lineTo(0, 6)
      ctx.lineTo(-8, 9)
      ctx.closePath()
      ctx.fillStyle = '#216890'
      ctx.strokeStyle = '#fffefa'
      ctx.lineWidth = 2
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = '#224637'
    ctx.font = 'bold 11px Arial'
    if (tiny) {
      halo('N', w / 2, 10, '#224637')
    } else {
      ctx.save()
      ctx.translate(w - 36, 85)
      halo('N', 0, -12, '#204738')
      ctx.beginPath()
      ctx.moveTo(0, -3)
      ctx.lineTo(6, 15)
      ctx.lineTo(0, 11)
      ctx.lineTo(-6, 15)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      const metresPerScale =
        [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000]
          .filter((n) => n * k < Math.min(w * 0.3, 112))
          .at(-1) ?? 1
      const length = metresPerScale * k
      ctx.strokeStyle = '#375443'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(20, h - 47)
      ctx.lineTo(20, h - 42)
      ctx.lineTo(20 + length, h - 42)
      ctx.lineTo(20 + length, h - 47)
      ctx.stroke()
      halo(metresPerScale + ' m', 20 + length / 2, h - 56, '#375443')
    }
  }

  function minZoom() {
    return Math.max(
      0.01,
      Math.min(canvas.clientWidth / (x1 - x0), canvas.clientHeight / (z1 - z0)) * 0.91,
    )
  }
  function focus(x: number, z: number, k: number) {
    cam.k = clamp(k, minZoom(), 4)
    cam.x = clamp(x, x0, x1)
    cam.z = clamp(z, z0, z1)
    redraw()
  }
  function zoom(factor: number, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) {
    const next = clamp(cam.k * factor, minZoom(), 4)
    const d = 1 / cam.k - 1 / next
    focus(cam.x + (x - canvas.clientWidth / 2) * d, cam.z + (y - canvas.clientHeight / 2) * d, next)
  }
  function fit() {
    focus((x0 + x1) / 2, (z0 + z1) / 2, minZoom())
  }
  function frameTour() {
    if (!stops.length) return fit()
    const xs = stops.map((p) => p.x).concat(player.x),
      zs = stops.map((p) => p.z).concat(player.z)
    const a = Math.min(...xs),
      b = Math.max(...xs),
      u = Math.min(...zs),
      v = Math.max(...zs)
    focus(
      (a + b) / 2,
      (u + v) / 2,
      Math.min(
        (canvas.clientWidth - 155) / (b - a + 100),
        (canvas.clientHeight - 125) / (v - u + 100),
        0.5,
      ),
    )
  }
  function selectMode(value: Mode) {
    pick = value
    for (const b of modeButtons) b.setAttribute('aria-pressed', String(b.dataset.mode === pick))
  }
  function choose(i: number, pan: boolean) {
    if (!stops[i]) return
    selected = i
    const s = stops[i]
    for (let j = 0; j < pinButtons.length; j++)
      pinButtons[j].setAttribute('aria-current', String(j === i))
    if (!pan) {
      const row = pinButtons[i]
      list.scrollTop = row.offsetTop - list.offsetTop - list.clientHeight / 2 + row.clientHeight / 2
    }
    get('.cs-plan strong').textContent = s.name
    get('.cs-plan p').textContent = s.note
    preview = path(player, s, mode === 'car')
    const distance = routeLength(preview)
    const cancel = destination === selected
    const approach = preview.length ? gap(xy(player), preview[0]) + gap(xy(s), preview.at(-1)!) : 0
    const nearby = gap(xy(player), xy(s)) < 8
    get('.cs-km').textContent = nearby
      ? '已在附近'
      : preview.length > 1
        ? '沿路 ' + metres(distance + approach)
        : '路线待接通'
    get('.cs-navigate span').textContent = cancel ? '结束导航' : '沿路导航'
    nav.disabled = !cancel && (preview.length < 2 || nearby)
    nav.title = cancel ? '结束当前路线' : '按当前出行方式导航，换乘后更新路线'
    if (pan) {
      const [x, z] = xy(s)
      const zoom = Math.min(
        (canvas.clientWidth - 139) / (Math.abs(x - player.x) + 35),
        (canvas.clientHeight - 121) / (Math.abs(z - player.z) + 35),
        1.5,
      )
      focus((x + player.x) / 2, (z + player.z) / 2, zoom)
    }
    redraw()
  }
  for (const b of modeButtons) b.onclick = () => selectMode(b.dataset.mode as Mode)
  function clearRoute() {
    destination = -1
    route = []
    message.hidden = true
    arrivedUntil = 0
  }
  get('.cs-jump').onclick = () => {
    clearRoute()
    jump(selected, pick)
  }
  nav.onclick = () => {
    if (destination === selected) {
      clearRoute()
      close()
      return
    }
    route = preview.slice()
    destination = selected
    routeCar = mode === 'car'
    lastPlan = performance.now()
    arrivedUntil = 0
    close()
    document.dispatchEvent(new Event('cityguide'))
  }
  get('.cs-close').onclick = close
  get('.cs-plus').onclick = () => zoom(1.65)
  get('.cs-minus').onclick = () => zoom(1 / 1.65)
  get('.cs-fit').onclick = fit
  get('.cs-self').onclick = () => focus(player.x, player.z, Math.max(cam.k, 0.9))
  mini.onclick = message.onclick = () => document.dispatchEvent(new Event('citymap'))
  const fingers = new Map<number, Point>()
  let start: Point = [0, 0],
    drag = false
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY, -140, 140) * 0.0038), e.offsetX, e.offsetY)
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    start = [e.offsetX, e.offsetY]
    fingers.set(e.pointerId, start)
    drag = fingers.size > 1
  }
  canvas.onpointermove = (e) => {
    const prev = fingers.get(e.pointerId)
    if (!prev) return
    const now: Point = [e.offsetX, e.offsetY]
    if (gap(start, now) > 5) drag = true
    fingers.set(e.pointerId, now)
    if (!drag) return
    if (fingers.size === 1)
      focus(cam.x + (prev[0] - now[0]) / cam.k, cam.z + (prev[1] - now[1]) / cam.k, cam.k)
    if (fingers.size === 2) {
      const other = [...fingers.entries()].find(([id]) => id !== e.pointerId)![1]
      zoom(
        gap(now, other) / Math.max(1, gap(prev, other)),
        (now[0] + other[0]) / 2,
        (now[1] + other[1]) / 2,
      )
    }
  }
  canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
  canvas.onpointerup = (e) => {
    fingers.delete(e.pointerId)
    if (drag || fingers.size) return
    const x = e.offsetX,
      y = e.offsetY
    const target = hits
      .slice()
      .reverse()
      .find((v) => Math.abs(v.x - x) < v.w / 2 && Math.abs(v.y - y) < v.h / 2)
    if (target) choose(target.i, false)
  }
  canvas.ondblclick = (e) => zoom(1.8, e.offsetX, e.offsetY)
  new ResizeObserver(() => {
    if (!sheet.hidden) {
      if (cam.k < minZoom()) fit()
      redraw()
    }
  }).observe(canvas)
  function open() {
    sheet.hidden = false
    mini.hidden = message.hidden = true
    selectMode(mode === 'car' || mode === 'bike' ? mode : 'walk')
    for (let i = 0; i < stops.length; i++) {
      const el = pinButtons[i].querySelector('em')!
      el.textContent = metres(gap(xy(player), xy(stops[i])))
      el.title = '直线距离'
    }
    frameTour()
    choose(destination >= 0 ? destination : selected, false)
    get('.cs-close').focus({ preventScroll: true })
  }
  function hide() {
    sheet.hidden = true
    fingers.clear()
  }
  function nearest() {
    let best = Infinity,
      index = 0,
      point = route[0]
    for (let i = 1; i < route.length; i++) {
      const f = foot(player, route[i - 1], route[i])
      if (f.d < best) {
        best = f.d
        point = f.point
        index = i
      }
    }
    return { best, index, point }
  }
  function guide() {
    const now = performance.now()
    if (destination < 0) {
      message.hidden = now > arrivedUntil
      return
    }
    const s = stops[destination],
      car = mode === 'car'
    let n = nearest()
    if (routeCar !== car || (n.best > 18 && now - lastPlan > 1500)) {
      route = path(player, s, car)
      routeCar = car
      lastPlan = now
      n = nearest()
    }
    const arrow = get('.cs-way b'),
      em = get('.cs-way em')
    message.hidden = false
    if (route.length < 2 || n.best > 95) {
      get('.cs-way span').textContent = '返回附近道路'
      em.textContent = s.name
      arrow.hidden = true
      return
    }
    // Progress follows projected arc length. Keep the unconsumed path rather than routing every frame.
    const rest = [n.point, ...route.slice(n.index)]
    if (n.index > 1) route = route.slice(n.index - 1)
    const remain = routeLength(rest),
      finalWalk = gap(rest.at(-1)!, xy(s))
    const nearRoadEnd = remain < (car ? 15 : 9)
    const direct = gap(xy(s), xy(player))
    get('.cs-way span').textContent = s.name
    em.textContent = nearRoadEnd
      ? (car ? '停车步行 ' : '') + metres(direct)
      : metres(remain + finalWalk)
    if (direct < (car ? 12 : 8)) {
      em.textContent = '已到达附近'
      arrow.hidden = true
      destination = -1
      route = []
      arrivedUntil = now + 4200
      return
    }
    let ahead = car ? 23 : mode === 'bike' ? 13 : 8
    let target = rest[0]
    if (n.best < 14)
      for (let i = 1; i < rest.length; i++) {
        const p = rest[i - 1],
          q = rest[i],
          len = gap(p, q)
        const t = Math.min(1, ahead / (len || 1))
        target = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        if (len >= ahead) break
        ahead -= len
      }
    if (nearRoadEnd) target = xy(s)
    const turn = Math.atan2(target[0] - player.x, player.z - target[1]) + player.a
    arrow.hidden = false
    arrow.style.transform = 'rotate(' + turn + 'rad)'
  }
  function update(p: { x: number; z: number; a: number }, current: string, visible: boolean) {
    player = { ...p }
    mode = current
    if (!visible || !sheet.hidden) {
      mini.hidden = true
      message.hidden = true
      return
    }
    guide()
    mini.hidden = false
    if (small.clientWidth)
      draw(small, { x: p.x, z: p.z, k: mode === 'car' ? 0.47 : mode === 'bike' ? 0.68 : 0.85 }, true)
  }
  return { open, hide, update, path }
}
