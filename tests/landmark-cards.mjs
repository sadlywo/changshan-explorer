import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4181/changshan-explorer/')
const dir = 'output/playwright/' + (process.env.RUN || 'street-cards') + '/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
const issues = []
try {
  for (const [key, title] of [
    ['park', '白马公园'],
    ['post', '邮政钟楼'],
    ['oldtown', '红旗街'],
    ['wenfeng', '文峰广场'],
    ['tashanGate', '塔山公园大门'],
    ['huoran', '豁然亭'],
    ['academy', '常山书画院'],
    ['library', '人民路老图书馆'],
    ['aifei', '白马路艾扉酒店'],
    ['eastBites', '文峰东路晴记小馆'],
    ['eastStay', '栖光电竞旅店'],
    ['ximen', '西门大街夹饼弄'],
    ['longmen', '龙门口知味馆'],
    ['steam', '胜利街早禾醅糕铺'],
    ['riverPot', '胜利街江鲜鱼馆'],
    ['laneSnack', '胜利街东口夹饼店'],
    ['youxiang', '柚香城步行街'],
    ['dazhong', '白马路阿禾餐馆'],
    ['donglu', '定阳南路东篱饭店'],
    ['citrus', '胡柚交易中心'],
    ['dechuan', '德川行'],
    ['expo', '文化博览中心'],
    ['lize', '里择祠'],
    ['tangxi', '傥溪桥'],
    ['station', '常山站'],
    ['gym', '紫港体育馆'],
    ['mall', '东方广场'],
    ['huayan', '华严寺'],
    ['cheng', '程氏民居'],
    ['wugu', '五谷殿节孝坊'],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(key)) continue
    const url = new URL(base)
    url.searchParams.set('spot', key)
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
    const snap = async (name) => p.screenshot({ path: dir + key + '-' + name + '.jpg', quality: 93 })
    p.on('pageerror', (e) => issues.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.url())
    })
    try {
      await p.goto(url.href, { timeout: 60000 })
      await p.locator('#start:enabled').waitFor({ timeout: 45000 })
      assert.equal(await p.locator('#start span').innerText(), '从' + title + '出发')
      await p.waitForTimeout(440)
      await snap('cover')
      await p.click('#start')
      await p.locator('#loc').filter({ hasText: '步行' }).waitFor({ timeout: 6000 })
      await snap('start')
      await p.keyboard.down('Shift')
      await p.keyboard.down('w')
      try {
        await p.locator('#prompt').filter({ hasText: '明信片' }).waitFor({ timeout: 42000 })
      } finally {
        await p.keyboard.up('w')
        await p.keyboard.up('Shift')
      }
      assert.match(await p.locator('#loc').innerText(), new RegExp(title))
      await snap('arrive')
      if (key === 'post') await p.click('#prompt')
      else await p.keyboard.press('e')
      await p.locator('#paper canvas').waitFor({ timeout: 5000 })
      await snap('dialog')
      const [download] = await Promise.all([p.waitForEvent('download'), p.click('#saveCard')])
      assert.equal(download.suggestedFilename(), '常山漫游-' + title + '.jpg')
      const file = dir + key + '-card.jpg'
      await download.saveAs(file)
      const bytes = fs.statSync(file).size
      assert.ok(bytes > 100000, 'Missing view on postcard')
      await p.click('#close')
      await p.locator('#hud').waitFor()
      console.log(key, await p.locator('#loc').innerText(), bytes)
    } catch (e) {
      await snap('failed')
      console.error(key, await p.locator('#loc').innerText(), await p.locator('#prompt').innerText())
      throw e
    } finally {
      await p.close()
    }
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
