import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, issues, dir } from './edge.mjs'
const mobile = process.env.MOBILE === '1'
const { page, browser, snap } = await boot(mobile)
const click = (id) => (mobile ? page.tap(id) : page.click(id))
const result = []
page.setDefaultTimeout(9000)
try {
  await click('#start')
  for (const [key, meals] of [
    [
      'steam',
      [
        ['咸味醅糕', 4],
        ['香煎醅糕', 5],
      ],
    ],
    ['riverPot', [['家常水煮鱼', 13]]],
    ['laneSnack', [['加料臭豆腐夹饼', 7]]],
    ['ximen', [['油炸粿夹饼', 6]]],
    ['kiln', [['酱肉烤饼', 4]]],
    [
      'longmen',
      [
        ['清汤馄饨', 7],
        ['麦香肉饼', 5],
      ],
    ],
    [
      'eastBites',
      [
        ['常山贡面', 8],
        ['菜粿', 3],
      ],
    ],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(key)) continue
    const walk = await page.evaluate((key) => {
      const { net, drive, s } = qa,
        site = key === 'kiln' ? 'ximen' : key,
        q = net.sites[site]
      Object.assign(s, qa.fresh())
      qa.sync()
      if (!qa.jump(net.extraStops.get(site), 'walk')) throw Error('missing ' + site)
      const p = s.person,
        c = Math.cos(q.a),
        sn = Math.sin(q.a)
      function point(u, v) {
        return { x: q.x + c * u + sn * v, z: q.z - sn * u + c * v, a: q.a }
      }
      const go = ([u, v]) => {
        const t = point(u, v),
          dist = () => Math.hypot(p.x - t.x, p.z - t.z)
        p.a = Math.atan2(p.x - t.x, p.z - t.z)
        for (let i = Math.round((dist() * 60) / 1.58); i > 0; i--)
          drive.tick(1 / 60, 1, 0, false, false)
        drive.stop()
        return { u, v, err: dist(), key: net.diningKey(p.x, p.z), indoors: net.indoors(p.x, p.z) }
      }
      const route =
        key === 'ximen'
          ? [
              [0.373, 6.52],
              [0.373, 4.421],
              [0.372, 2.222],
              [0.364, -0.216],
              [0.36, -5.591],
              [0.36, 0.11],
              [0.363, 4.08],
            ]
          : key === 'kiln'
            ? [
                [-5.55, 7.24],
                [-5.55, 4.91],
                [-5.55, 1.953],
                [-5.55, -0.398],
              ]
            : [
                [0, 6.3],
                [0, 4.79],
                [0, 2.56],
                [0, key === 'steam' || key === 'laneSnack' ? 0.618 : 0.123],
              ]
      const checks =
        key === 'steam'
          ? [
              [-2.262, 2.731],
              [2.25, 3],
              [0, -0.7],
            ]
          : key === 'laneSnack'
            ? [
                [-2.634, 3.31],
                [2.623, 3.69],
                [0, -0.67],
              ]
            : key === 'riverPot'
              ? [
                  [3.42, 2.93],
                  [-3.42, -0.282],
                  [0, -2.45],
                ]
              : key === 'ximen'
                ? [
                    [-0.83, 4.32],
                    [1.36, 4.15],
                    [-1.405, 3.44],
                  ]
                : key === 'kiln'
                  ? [
                      [-7.68, 1.62],
                      [-3.44, 1.71],
                      [-5.55, -1.44],
                    ]
                  : key === 'longmen'
                    ? [
                        [0, -1.73],
                        [1.96, 3.5],
                        [-1.72, 0.63],
                      ]
                    : []
      const path = route.map(go),
        exit = route
          .slice(0, -1)
          .reverse()
          .concat([[0, 7.41]])
          .map(go),
        back = route.map(go)
      p.a = q.a
      return {
        path,
        exit,
        back,
        leaks: checks.filter(([x, z]) => drive.clear(point(x, z), 'walk', false)),
      }
    }, key)
    console.log(key, JSON.stringify(walk.path))
    assert.deepEqual(walk.leaks, [])
    for (const step of [...walk.path, ...walk.exit, ...walk.back])
      assert.ok(step.err < 0.13, key + ' ' + JSON.stringify(step))
    assert.equal(walk.exit.at(-1).key, undefined)
    assert.equal(walk.path.at(-1).key, key)
    assert.equal(walk.back.at(-1).indoors, true)
    if (key === 'ximen') assert.equal(walk.path[3].indoors, false)
    result.push({ key, walk })
    let money = 36
    for (const [i, [meal, cost]] of meals.entries()) {
      await page.waitForSelector('#prompt:not([hidden])')
      if (mobile) await click('#prompt')
      else await page.keyboard.press('e')
      await click('#seeMenu')
      await click('#dish' + i)
      assert.equal(await page.innerText('#payMeal'), '打包' + meal + ' · ¥' + cost)
      const image = () => page.locator('#turnPlate canvas').evaluate((c) => c.toDataURL())
      const before = await image()
      assert.ok(before.length > 8000)
      if (!process.env.NO_SCREENSHOTS) await snap(key + '-meal' + i)
      await click('#turnPlate')
      assert.notEqual(await image(), before)
      await click('#payMeal')
      money -= cost
      const account = await page.evaluate(() => {
        const { s, net, decode } = qa,
          slot = net.data.edition === 'illustration' ? 'cs-roam-illustration-v1' : 'cs-roam-urban-v1'
        const entry = (v) => [v.money, v.served, v.bag.at(-1)]
        return [entry(s), entry(decode(localStorage.getItem(slot)))]
      })
      for (const v of account) assert.deepEqual(v, [money, i + 1, { name: meal, count: 1 }])
    }
  }
  assert.deepEqual(issues, [])
  fs.writeFileSync(dir + 'west.json', JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
