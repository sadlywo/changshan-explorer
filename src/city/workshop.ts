import { buyFruit, fruitGrams, fruitQuote, type State } from '../save/game'
import { width, height, paper, seal, river, hang } from './inkPaper'
import { scaleFace } from './fruitHall'
import './workshop.css'

const byId = (id: string) => document.getElementById(id)!
const on = (id: string, run: () => void) => (byId(id).onclick = run)
// A quick tap immediately after a pen drag may have pointerup but no synthetic
// click. Commit once on lift, and still accept keyboard and mouse activation.
function brushButton(id: string, run: () => void) {
  const button = byId(id) as HTMLButtonElement
  let pressed = -1,
    handled = false
  button.onpointerdown = (e) => {
    handled = false
    pressed = e.isPrimary && e.pointerType === 'touch' && !button.disabled ? e.pointerId : -1
  }
  button.onpointercancel = () => {
    pressed = -1
  }
  button.onpointerup = (e) => {
    if (e.pointerId !== pressed) return
    pressed = -1
    if (button.disabled || document.elementFromPoint(e.clientX, e.clientY) !== button) return
    handled = true
    run()
  }
  button.onclick = (e) => {
    if (!handled || e.detail === 0) run()
  }
}
type Panel = (key: string, html: string) => void
type Notice = (msg: string) => void
type Point = { x: number; y: number; radius: number }
type Mark = { ink: string; points: Point[] }
const colors = ['#253431', '#7a897e99', '#a24530']
const labels = ['浓墨', '淡墨', '朱砂']
const marks: Mark[] = []
let lastHang = false
let draft: HTMLCanvasElement | undefined

function paint(g: CanvasRenderingContext2D, mark: Mark, i: number) {
  const { ink, points } = mark,
    p = points[i],
    prev = points[i - 1] ?? p
  if (ink === 'seal') {
    seal(g, p.x - 33, p.y - 33, 66)
    return
  }
  g.save()
  g.strokeStyle = g.fillStyle = ink
  g.lineCap = 'round'
  g.lineWidth = prev.radius + p.radius
  g.beginPath()
  g.moveTo(prev.x, prev.y)
  g.lineTo(p.x, p.y)
  g.stroke()
  if (i === 0) {
    g.beginPath()
    g.ellipse(p.x, p.y, p.radius, p.radius * 1.23, -0.56, 0, Math.PI * 2)
    g.fill()
  }
  // Two dry bristles break away from the wet edge on faster movements.
  g.globalAlpha = 0.36
  g.lineWidth = 1.23
  for (const e of [-1, 1]) {
    g.beginPath()
    g.moveTo(prev.x + e * prev.radius * 1.3, prev.y - 1)
    g.lineTo(p.x + e * p.radius * 1.3, p.y - 1)
    g.stroke()
  }
  g.restore()
}
export function desk(panel: Panel, close: () => void, toast: Notice) {
  panel(
    'inkDesk',
    `<header><h2>塔山试笔</h2><small>拖动落笔，慢行墨浓。选「钤印」后轻点落款处。</small></header>
 <canvas id="sheet" width="${width}" height="${height}" aria-label="横幅宣纸"></canvas>
 <div>${labels.map((label, i) => '<button id="ink' + i + '">' + label + '</button>').join('')}<button id="seal">钤印</button><button id="undo">撤一笔</button><button id="blank">换纸</button></div>
 <div><button id="original">挂回原画</button><button id="png">存为图片</button><button id="close">收笔</button><button id="hang" class="primary">挂到墙上</button></div>
 <small>画稿和墙面只在本次游玩中保留。下载图片可留作纪念。</small>`,
  )
  if (draft) byId('sheet').replaceWith(draft)
  const sheet = byId('sheet') as HTMLCanvasElement,
    g = sheet.getContext('2d', { willReadFrequently: true })!
  const tools = ['ink0', 'ink1', 'ink2', 'seal']
  let active = -1,
    stroke: Mark | undefined,
    ink = colors[0],
    lastTime = 0
  const select = (k: number) => {
    tools.forEach((id, i) => byId(id).setAttribute('aria-pressed', String(i === k)))
    ink = colors[k] ?? 'seal'
  }
  tools.forEach((id, i) => brushButton(id, () => select(i)))
  brushButton('close', close)
  select(0)
  function redraw() {
    paper(g)
    for (const mark of marks) mark.points.forEach((_, i) => paint(g, mark, i))
  }
  function update() {
    for (const id of ['undo', 'blank', 'hang', 'png'])
      (byId(id) as HTMLButtonElement).disabled = !marks.length
    ;(byId('original') as HTMLButtonElement).disabled = !lastHang
  }
  const draw = (e: PointerEvent) => {
    if (!stroke || e.pointerId !== active) return
    const rect = sheet.getBoundingClientRect()
    let x = ((e.clientX - rect.x) * width) / rect.width,
      y = ((e.clientY - rect.y) * height) / rect.height
    const prev = stroke.points.at(-1)
    if (stroke.ink === 'seal') {
      if (prev) return
      x = Math.min(width - 37, Math.max(37, x))
      y = Math.min(height - 37, Math.max(37, y))
    }
    const v = prev ? Math.hypot(prev.x - x, prev.y - y) / Math.max(1, e.timeStamp - lastTime) : 0.82
    const radius = e.pointerType === 'pen' ? 2 + e.pressure * 16 : 2.8 + 10 / (1 + v)
    stroke.points.push({ x, y, radius: prev?.radius ? prev.radius * 0.52 + radius * 0.48 : radius })
    lastTime = e.timeStamp
    paint(g, stroke, stroke.points.length - 1)
  }
  sheet.onpointerdown = (e) => {
    if (active !== -1 || e.button !== 0) return
    active = e.pointerId
    sheet.setPointerCapture(active)
    stroke = { ink, points: [] }
    marks.push(stroke)
    draw(e)
    update()
  }
  sheet.onpointermove = draw
  sheet.onpointercancel =
    sheet.onlostpointercapture =
    sheet.onpointerup =
      (e) => {
        if (e.pointerId === active) {
          active = -1
          stroke = undefined
        }
      }
  brushButton('undo', () => {
    marks.pop()
    redraw()
    update()
  })
  brushButton('blank', () => {
    marks.length = 0
    redraw()
    update()
  })
  brushButton('original', () => {
    hang(null)
    lastHang = false
    close()
    toast('已挂回《常山港》')
  })
  brushButton('hang', () => {
    hang(sheet)
    lastHang = true
    close()
    toast('画已挂好，抬头看长案后方')
  })
  brushButton('png', () => {
    const a = document.createElement('a')
    a.href = sheet.toDataURL('image/png')
    a.download = '常山漫游_塔山试笔.png'
    a.click()
  })
  if (!draft) redraw()
  draft = sheet
  update()
}

export function weigh(panel: Panel, close: () => void, toast: Notice, s: State, persist: () => void) {
  const ticket = s.served
  let qty = 1
  panel(
    'weigh',
    `<header><h2>常山胡柚</h2><span>余额 ¥ ${s.money}</span></header>
 <p>鲜果过秤　·　游戏中每个约 ${fruitGrams} 克</p>
 <section id="weight" aria-live="polite"></section>
 <div class="choice"><button id="less" aria-label="拿掉一个">−</button><b id="howMany"></b><button id="more" aria-label="多拿一个">＋</button></div>
 <div><button id="close">不买了</button><button class="primary" id="pay"></button></div>`,
  )
  const refresh = () => {
    const { kg, perKg, total } = fruitQuote(qty)
    byId('weight').innerHTML =
      '<span>重量 / kg<strong>' +
      kg.toFixed(3) +
      '</strong></span><span>单价（元/kg）<strong>' +
      perKg.toFixed(2) +
      '</strong></span><span>合计 / 元<strong>' +
      total.toFixed(2) +
      '</strong></span>'
    byId('howMany').textContent = qty + ' 个'
    byId('pay').textContent = s.money < total ? '零钱不足' : '装袋　¥ ' + total
    for (const [id, disabled] of [
      ['less', qty <= 1],
      ['more', qty >= 5],
      ['pay', s.money < total],
    ] as const)
      (byId(id) as HTMLButtonElement).disabled = disabled
    scaleFace(qty)
  }
  on('more', () => {
    qty++
    refresh()
  })
  on('less', () => {
    qty--
    refresh()
  })
  on('pay', () => {
    const msg = buyFruit(s, qty, ticket)
    close()
    if (msg) {
      toast(msg)
      return
    }
    toast('已装袋 ' + qty + ' 个常山胡柚　−¥ ' + fruitQuote(qty).total + '　B 查看背包')
    persist()
  })
  refresh()
}

const chapters = [
  [
    '竹篱里的院门',
    '从塔山的步道拐进竹影，先看篱笆。横枝从一根根竖桩间交错穿过，下面又密密竖了一圈细条。再往上看，黑匾两旁各有一块白色的托石。',
    '画面取意塔山和常山港。书画院的院门参照 2015 年旧照。',
  ],
  [
    '街角的弧线',
    '站在交易中心门外，沿红色灯带从左看到右。它顺着楼角拐弯，高处的窗也跟着弯。左手边是深色雨篷，右手边是西饼店。',
    '按 2015 年县城街景绘制的店面示意。',
  ],
  [
    '窗边的一席',
    '老照片里的两栋楼向街口张开。站在楼下，抬头能看到两组红字。走进人民路的老图书馆，顺左翼的窗子往里走，书架和座位之间留着一条看得见街景的过道。',
    '2017 年的介绍记载一楼设外借区，二楼有阅览室。窗边试读席为游戏陈设。',
  ],
]
function illustrate(g: CanvasRenderingContext2D, index: number) {
  if (!index) {
    river(g)
    return
  }
  paper(g)
  const ink = '#354844',
    cinnabar = '#973e2b'
  const block = (x: number, y: number, w: number, h: number, color = ink) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  if (index === 1) {
    block(166, 172, 945, 245, '#ceae7f')
    block(166, 251, 945, 9, cinnabar)
    for (let i = -5; i <= 5; i++) if (i) block(603 + i * 85, 275, 74, 97)
    block(282, 327, 236, 29, '#322d30')
    block(744, 301, 271, 44, cinnabar)
    block(586, 342, 108, 76)
    for (let i = 0; i < 3; i++) {
      block(382, 17 + i * 51, 484, 50, '#cfbc9f')
      for (let j = 0; j < 7; j++) block(416 + j * 63, 24 + i * 51, 52, 33)
    }
    g.font = 'bold 47px KaiTi,serif'
    g.textAlign = 'center'
    g.fillStyle = ink
    g.fillText('中国常山胡柚交易中心', 640, 225)
  } else {
    for (const s of [-1, 1]) {
      g.save()
      g.translate(640, 438)
      g.transform(s, -0.173, 0, 1, 0, 0)
      const count = s < 0 ? 6 : 5
      block(0, -count * 57, 434, count * 57, '#bcae93')
      for (let i = 0; i < count; i++)
        for (let j = 0; j < 6; j++) block(12 + j * 69, -53 - i * 57, 48, 38)
      block(18, -67, 138, 79, ink)
      block(0, -83, 162, 16, cinnabar)
      if (s > 0) block(306, -289, 64, 258, '#698882')
      g.restore()
    }
    g.fillStyle = cinnabar
    g.font = 'bold 38px KaiTi,serif'
    g.fillText('常 山 县 图 书 馆', 236, 50)
  }
  seal(g, 1155, 373, 76)
}
export function booklet(panel: Panel, index = 0) {
  const [title, text, note] = chapters[index]
  panel(
    'booklet',
    `<header><h2>${title}</h2><small>常山街角手记　${index + 1} / 3</small></header>
 <canvas id="leaf" width="${width}" height="${height}" aria-label="${title}插图"></canvas>
 <p>${text}</p><small>${note}</small>
 <div><button id="prev" ${index ? '' : 'disabled'}>上一页</button><button id="next" ${index < 2 ? '' : 'disabled'}>下一页</button><button class="primary" id="close">合上书</button></div>`,
  )
  illustrate((byId('leaf') as HTMLCanvasElement).getContext('2d')!, index)
  on('prev', () => booklet(panel, index - 1))
  on('next', () => booklet(panel, index + 1))
}
