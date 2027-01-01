import { boot, dir, issues, url } from './edge.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const { page: p, browser, snap } = await boot()
const results = []
try {
  for (const [key, title, index, finish] of [
    ['wenchang', '文昌阁', 18, 13.5],
    ['heritage', '方文彬故居', 17, -5],
    ['beimen', '观澜门', 4, -7],
    ['pagoda', '文峰塔', 5, 5.5],
  ]) {
    await p.goto(url + '?spot=' + key + '&qa=1')
    await p.locator('#start:enabled').waitFor({ timeout: 50000 })
    assert.equal(await p.locator('#start span').innerText(), '从' + title + '出发')
    const gap = await p.evaluate(
      () =>
        document.querySelector('#chooseCity').getBoundingClientRect().left -
        document.querySelector('#start').getBoundingClientRect().right,
    )
    assert.ok(gap > 3, 'Start controls overlap on ' + key)
    await snap(key + '-cover')
    await p.click('#start')
    const origin = await p.evaluate(
      ({ index, key }) => {
        const { x, z, a } = qa.net.sites[key],
          s = qa.s
        window.distanceInLot = () => (s.person.x - x) * Math.sin(a) + (s.person.z - z) * Math.cos(a)
        return [
          s.mode,
          Math.hypot(s.person.x - qa.net.stops[index].x, s.person.z - qa.net.stops[index].z),
          window.distanceInLot(),
        ]
      },
      { index, key },
    )
    assert.equal(origin[0], 'walk')
    assert.ok(origin[1] < 0.1, key + ' unexpected landing ' + origin)
    await p.keyboard.press('h')
    if (key === 'beimen') await p.keyboard.press('t')
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    try {
      await p.waitForFunction((end) => window.distanceInLot() < end, finish, { timeout: 18000 })
    } finally {
      await p.keyboard.up('w')
      await p.keyboard.up('Shift')
    }
    const pos = await p.evaluate(() => [window.distanceInLot(), qa.net.y(qa.s.person.x, qa.s.person.z)])
    if (key === 'wenchang') assert.ok(pos[1] > 4.31)
    if (key === 'heritage') assert.ok(Math.abs(pos[1] - 0.191) < 0.01)
    await p.mouse.move(805, 344)
    await p.mouse.down()
    await p.mouse.move(805, 344 + (key === 'heritage' ? 39 : key === 'beimen' ? 36 : 55), { steps: 4 })
    await p.mouse.up()
    await snap(key + '-arrival')
    await p.keyboard.down('Shift')
    await p.keyboard.down('s')
    try {
      await p.waitForFunction((start) => window.distanceInLot() > start - 0.55, origin[2], {
        timeout: 20000,
      })
    } finally {
      await p.keyboard.up('s')
      await p.keyboard.up('Shift')
    }
    const end = await p.evaluate(() => [window.distanceInLot(), qa.net.y(qa.s.person.x, qa.s.person.z)])
    assert.ok(end[1] < 0.16 || (key === 'pagoda' && Math.abs(end[1] - 5.24) < 0.01))
    results.push({ key, origin, pos, end })
    console.log(key, origin, pos, end)
    fs.writeFileSync(dir + 'walks.json', JSON.stringify({ issues, results }, null, 2))
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
