import { boot, shots, issues } from './edge.mjs'
const { browser, page, snap } = await boot()
try {
  await snap('intro')
  await page.click('#preview')
  await snap('tower')
  await page.click('#angle')
  await snap('clock')
  await page.click('#angle')
  await snap('door')
  await page.click('#angle')
  await snap('far')
  await page.click('#back')
  await page.click('#start')
  await page.keyboard.press('h')
  for (const [name, shot] of Object.entries(shots)) {
    await page.evaluate((c) => qa.cam(...c), shot)
    await snap(name)
  }
  await page.keyboard.press('t')
  await page.evaluate((c) => qa.cam(...c), shots.street)
  await snap('dusk')
  console.log(issues, await page.evaluate(() => qa.stats()))
} finally {
  await browser.close()
}
