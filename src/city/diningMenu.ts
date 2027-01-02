import type { WebGLRenderer } from 'three'
import { buyMeal, kitchen, type Restaurant, type State } from '../save/game'
import { diningRecords } from './diningFloor'
import { dishView } from './diningFood'
import './dining.css'

export function dine(
  key: Restaurant,
  renderer: WebGLRenderer,
  s: State,
  panel: (key: string, body: string) => void,
  close: () => void,
  toast: (t: string) => void,
  persist: () => void,
) {
  const dishes = kitchen[key],
    ticket = s.served
  const name = diningRecords[key].name.split(' · ').pop()
  panel(
    'dining',
    `<header><h2>${name}</h2><span>余额 ¥${s.money}</span></header><div>
 ${dishes.map(([name, price], i) => `<button id="dish${i}">${name}　¥${price}</button>`).join('')}
 </div><button id="turnPlate" aria-label="转动菜盘"><canvas></canvas><small>点一下转盘</small></button>
 <p id="taste" aria-live="polite"></p><small>虚构小馆 · 游戏币定价</small><div><button id="close">先不点</button>
 <button id="payMeal" class="primary"></button></div>`,
  )
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  const canvas = button('turnPlate').querySelector('canvas')!
  const pay = button('payMeal')
  let choice = 0,
    angle = 0
  const draw = () => dishView(renderer, canvas, dishes[choice][0], angle)
  const select = (i: number) => {
    choice = i
    angle = -0.28
    const [name, cost, taste] = dishes[choice]
    dishes.forEach((_, j) => button('dish' + j).setAttribute('aria-pressed', String(i === j)))
    document.getElementById('taste')!.textContent = taste
    pay.disabled = s.money < cost
    pay.textContent = pay.disabled ? '余额不足' : '打包' + name + ' · ¥' + cost
    draw()
  }
  dishes.forEach((_, j) => (button('dish' + j).onclick = () => select(j)))
  button('turnPlate').onclick = () => {
    angle += Math.PI / 3
    draw()
  }
  pay.onclick = () => {
    const err = buyMeal(s, key, choice, ticket)
    if (err) {
      toast(err)
      return
    }
    pay.disabled = true
    close()
    toast(dishes[choice][0] + '已装进背包')
    persist()
  }
  select(0)
}
