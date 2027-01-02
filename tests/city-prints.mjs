import { boot, dir, issues } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const mobile = !!process.env.MOBILE
const { page, browser, snap } = await boot(mobile)
const read = () =>
  page.evaluate(() => {
    const { s, v } = qa,
      { width, height } = qa.stats()
    return { p: s.person, mode: s.mode, money: s.money, bag: s.bag, first: v.first, width, height }
  })
const click = (s) => (mobile ? page.tap(s) : page.click(s))
const interact = () => (mobile ? click('#prompt') : page.keyboard.press('e'))
async function print(name) {
  const r = await page.evaluate(() => {
    const canvas = document.querySelector('#paper canvas')
    const g = canvas.getContext('2d')
    const { data } = g.getImageData(80, 80, 896, 1100)
    let color = 0,
      sum = 0,
      count = 0,
      sq = 0
    for (let i = 0; i < data.length; i += 44) {
      color += Math.abs(data[i] - data[i + 2])
      sum += data[i + 1]
      sq += data[i + 1] ** 2
      count++
    }
    return {
      color: color / count,
      contrast: Math.sqrt(sq / count - (sum / count) ** 2),
      w: canvas.width,
      h: canvas.height,
      label: canvas.getAttribute('aria-label'),
    }
  })
  const [file] = await Promise.all([page.waitForEvent('download'), click('#saveCard')])
  await file.saveAs(dir + name + '.jpg')
  assert.equal(r.w, 1056)
  assert.equal(r.h, 1400)
  assert(r.contrast > 14)
  const mono = name === 'negative'
  assert(file.suggestedFilename().includes(mono ? '黑白' : '彩色'))
  assert(mono ? r.color < 8 : r.color > 10)
  return r
}
try {
  await click('#start')
  const route = await page.evaluate(() => {
    const { net, drive, s } = qa
    qa.jump(
      net.stops.findIndex((t) => t.name === '红旗街'),
      'walk',
    )
    const [[x, z, a, , d]] = [...net.fronts].find(([, id]) => id === 0)
    drive.stop()
    const start = d * 0.5 + 0.852
    Object.assign(s.person, { x: x + start * Math.sin(a), z: z + start * Math.cos(a), a })
    for (let j = 0; j < Math.round(((start - 1.57) * 60) / 1.58); j++)
      drive.tick(1 / 60, 1, 0, false, false)
    drive.stop()
    return { d, edition: net.data.edition, near: qa.stats().near }
  })
  console.log(route)
  assert.equal(route.near, 'record')
  await snap('shop')
  const before = await read()
  await interact()
  await click('#studioPrint')
  await snap('mono')
  const report = [await print('negative')]
  await click('#film')
  await snap('positive')
  for (const name of ['colour', 'turn1', 'turn2']) {
    if (name !== 'colour') await click('#retake')
    report.push(await print(name))
  }
  console.log(report)
  assert.equal(new Set(report.slice(1).map((r) => r.contrast)).size, 3)
  await click('#retake')
  const repeat = await print('again')
  assert.ok(
    Math.abs(repeat.contrast - report[1].contrast) < 0.015,
    'the same pose should retain facial expression',
  )
  await click('#close')
  await snap('back')
  assert.deepEqual(await read(), before)
  const zone = await page.evaluate(() => {
    const { net, drive, s } = qa
    const { lot, v } = net.shopAt(s.person.x, s.person.z)
    for (let j = 0; j < Math.round(((v + lot[4] * 0.5 - 2.63) * 60) / 1.58); j++)
      drive.tick(1 / 60, 1, 0, false, false)
    drive.stop()
    qa.action('KeyC')
    return qa.stats().near
  })
  assert.equal(zone, 'postcard')
  await snap('camera')
  const first = await read()
  assert.notEqual(first.first, before.first)
  await interact()
  await page.waitForSelector('#paper canvas')
  await snap('room')
  await click('#studioPrint')
  await click('#film')
  await click('#close')
  await snap('exit')
  assert.deepEqual(await read(), first)
  assert.deepEqual(issues, [])
  fs.writeFileSync(dir + 'prints.json', JSON.stringify({ route, before, first, report }, null, 2))
} finally {
  await browser.close()
}
