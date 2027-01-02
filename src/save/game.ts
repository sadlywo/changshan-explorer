export type Kind = 'bun' | 'pie'
export type Mode = 'walk' | 'car' | 'bike'
export type Pose = { x: number; z: number; a: number }
export type Food = { name: string; count: number }
let start: { person: Pose; bike: Pose; car: Pose } | undefined
let validPose: ((x: number, z: number) => boolean) | undefined
export function citySave(spawn: typeof start, inside: typeof validPose, demo = false) {
  start = spawn
  validPose = inside
  slot = demo ? 'cs-roam-illustration-v1' : 'cs-roam-urban-v1'
}
export const fresh = () => ({
  version: 2,
  hotelLevel: 0,
  mode: 'walk' as Mode,
  person: { x: -55, z: -7.02, a: -1.16 },
  bike: { x: -42, z: 4.27, a: -Math.PI / 2 },
  car: { x: -20, z: 4.02, a: -Math.PI / 2 },
  ...(start ? { person: { ...start.person }, bike: { ...start.bike }, car: { ...start.car } } : {}),
  hour: 7.25,
  day: 1,
  money: 36,
  served: 0,
  stock: { bun: 19, pie: 8 },
  bag: [] as Food[],
  quality: 'high',
  mute: false,
  volume: 0.6,
  smooth: false,
  rain: false,
  keys: {} as Record<string, string>,
})
export type State = ReturnType<typeof fresh>
export const choices = { bun: ['辣包子', '鲜肉包'], pie: ['不辣', '微辣', '加辣'] }
export const price = (kind: Kind, n: number) => (kind === 'bun' ? 2 : 6) * n
export const open = (kind: Kind, h: number) => (kind === 'bun' ? h >= 5 && h < 12 : h >= 7 && h < 21)
export function wait(s: State) {
  if (s.hour >= 12) {
    s.day++
    s.hour = 7.25
    s.stock = { bun: 19, pie: 8 }
  } else s.hour = 18.4
}
export type Order = { kind: Kind; choice: number; qty: number; ticket: number }
export function validate(s: State, o: Order) {
  if (
    !o ||
    (o.kind !== 'bun' && o.kind !== 'pie') ||
    !Number.isInteger(o.choice) ||
    o.ticket !== s.served ||
    !choices[o.kind][o.choice] ||
    !Number.isInteger(o.qty) ||
    o.qty < 1 ||
    o.qty > (o.kind === 'bun' ? 5 : 1)
  )
    return '订单已失效'
  if (!open(o.kind, s.hour)) return '已收摊，换个时段再来吧'
  if (s.stock[o.kind] < o.qty) return '余量不足，明早再来吧'
  if (s.money < price(o.kind, o.qty)) return '零钱不足'
  return ''
}
export function deliver(s: State, o: Order) {
  const error = validate(s, o)
  if (error) return error
  s.money -= price(o.kind, o.qty)
  s.stock[o.kind] -= o.qty
  const name = o.kind === 'bun' ? choices.bun[o.choice] : choices.pie[o.choice] + '夹饼'
  const item = s.bag.find((i) => i.name === name)
  if (item) item.count += o.qty
  else s.bag.push({ name, count: o.qty })
  s.served++
  return ''
}
// The display, receipt, and wallet all use the same whole-yuan price.
export const fruitGrams = 300
export function fruitQuote(qty: number) {
  const perKg = 10
  const kg = (qty * fruitGrams) / 1000
  return { kg, perKg, total: Math.round(kg * perKg) }
}
export function buyFruit(s: State, qty: number, ticket: number) {
  if (!Number.isInteger(qty) || qty < 1 || qty > 5 || s.served !== ticket) return '订单已失效'
  const { total } = fruitQuote(qty)
  if (s.money < total) return '零钱不足'
  s.money -= total
  const fruit = s.bag.find((item) => item.name === '常山胡柚')
  if (fruit) fruit.count += qty
  else s.bag.push({ name: '常山胡柚', count: qty })
  s.served++
  return ''
}
export const kitchen = {
  dazhong: [
    ['梅干菜扣肉', 14, '五花肉蒸透倒扣，梅干菜在底下吸足了肉汁。'],
    ['蒸臭豆腐', 8, '豆腐摊在浅盘里，上面是剁碎的蒜、辣椒和肉末。'],
  ],
  donglu: [
    ['辣椒炒肉', 10, '先给薄肉片勾芡，油热了再下青红椒。'],
    ['口水鸡', 12, '姜黄的鸡皮、红椒段和一勺咸鲜的凉汁。'],
  ],
  yaoji: [['黑鱼面', 8, '揭开一层葱花红椒，碗里是滑嫩的鱼片和宽面。']],
  tiantian: [
    ['炒脆肠', 10, '青红椒丝裹着脆肠，趁热吃最爽口。'],
    ['生炒鸡', 12, '鸡块带皮下锅，炒到表面焦黄，再和辣椒一起收汁。'],
  ],
  chungeng: [
    ['剁椒蒸海鲈鱼', 16, '整鱼上笼，红剁椒铺满鱼背，再淋一圈热油。'],
    ['啤酒鸭', 14, '山茶油煸香鸭块，再加啤酒和香料焖到入味。'],
  ],
  ximen: [['油炸粿夹饼', 6, '把萝卜丝粿和臭豆腐夹进烧饼，抹上红辣酱，咬下去又脆又辣。']],
  kiln: [['酱肉烤饼', 4, '现烤的小圆饼，一撮黑芝麻，焦黄的饼皮下裹着酱肉。']],
  longmen: [
    ['清汤馄饨', 7, '薄皮裹着鲜肉，碗里飘着葱花。'],
    ['麦香肉饼', 5, '肉馅摊进面糊，铁盘上煎出金黄的脆边。'],
  ],
  eastBites: [
    ['常山贡面', 8, '细细的面条浸在热汤里，捞起一筷子，带出几粒葱花。'],
    ['菜粿', 3, '薄皮裹着碎菜馅。半月形是游戏推演的做法。'],
  ],
  grill: [['烤肉双拼', 15, '黑椒牛肉和现烤香肠，烤盘两面翻烤后打包。']],
  steam: [
    ['咸味醅糕', 4, '大圆笼上铺满肉末和辣椒丝的米浆糕，沿直径对切，掰一小块趁热尝。'],
    ['香煎醅糕', 5, '同样的醅糕切片，平锅里放点山茶油，烙到表面结脆。'],
  ],
  riverPot: [['家常水煮鱼', 13, '橙红汤锅里铺着鱼片和白豆腐，底下有粉皮、金针菇和海带。']],
  laneSnack: [['加料臭豆腐夹饼', 7, '烤烧饼剖开，塞进煎粿、臭豆腐片，再淋一勺颗粒分明的红辣酱。']],
} as const
export type Restaurant = keyof typeof kitchen
export const mealNames = Object.values(kitchen)
  .flat()
  .map((d) => d[0])
export function buyMeal(s: State, key: Restaurant, choice: number, ticket: number) {
  if (!Object.hasOwn(kitchen, key) || !Number.isInteger(choice) || s.served !== ticket)
    return '订单已失效'
  const dish = kitchen[key][choice]
  if (!dish) return '订单已失效'
  const [name, cost] = dish
  if (s.money < cost) return '余额不足'
  s.money -= cost
  const found = s.bag.find((i) => i.name === name)
  if (found) found.count++
  else s.bag.push({ name, count: 1 })
  s.served++
  return ''
}
export function decode(raw: string | null) {
  try {
    const s = JSON.parse(raw || '{}'),
      d = fresh()
    if (![1, 2].includes(s.version) || !['walk', 'car', 'bike'].includes(s.mode)) throw Error()
    for (let p of [s.person, s.bike, s.car])
      if (
        ![p.x, p.z, p.a].every(Number.isFinite) ||
        (validPose ? !validPose(p.x, p.z) : Math.abs(p.x) >= 137 || p.z >= 96 || p.z <= -126)
      )
        throw Error()
    if (
      !Array.isArray(s.bag) ||
      s.bag.some(
        (i: Food) =>
          typeof i.name !== 'string' ||
          !Number.isInteger(i.count) ||
          i.count <= 0 ||
          !['辣包子', '鲜肉包', '微辣夹饼', '不辣夹饼', '加辣夹饼', '常山胡柚', ...mealNames].includes(
            i.name,
          ),
      )
    )
      throw Error()
    if (
      ![s.money, s.stock.bun, s.stock.pie, s.served].every((n) => Number.isInteger(n) && n >= 0) ||
      !Number.isFinite(s.hour) ||
      s.hour < 5 ||
      s.hour >= 22
    )
      throw Error()
    const out = { ...d, ...s, version: 2 } as State
    if (out.mode !== 'walk' || ![1, 18].includes(out.hotelLevel)) out.hotelLevel = 0
    if (
      !Number.isInteger(out.day) ||
      out.day < 1 ||
      !Number.isFinite(out.volume) ||
      out.volume < 0 ||
      out.volume > 1 ||
      !['low', 'high'].includes(out.quality)
    )
      throw Error()
    if (
      typeof out.mute !== 'boolean' ||
      typeof out.smooth !== 'boolean' ||
      typeof out.rain !== 'boolean' ||
      !out.keys ||
      typeof out.keys !== 'object' ||
      Array.isArray(out.keys) ||
      Object.entries(out.keys).some(
        ([k, v]) => !/^\w{1,25}$/.test(k) || typeof v !== 'string' || !/^\w{1,25}$/.test(v),
      )
    )
      throw Error()
    return out
  } catch {
    return fresh()
  }
}
export let slot = 'cs-roam-v2'
export function save(s: State) {
  try {
    localStorage.setItem(slot, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
export function load() {
  try {
    return decode(localStorage.getItem(slot))
  } catch {
    return fresh()
  }
}
