import {boot,dir,issues} from './edge.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {browser,page,snap}=await boot()
const trace=[]
async function walk(x,z){
 const p=await page.evaluate(()=>qa.s.person)
 let turn=p.a-Math.atan2(p.x-x,p.z-z)
 turn=Math.atan2(Math.sin(turn),Math.cos(turn))/.0033
 const n=Math.max(1,Math.ceil(Math.abs(turn)/540))
 for(let j=0;j<n;j++){
  await page.mouse.move(720,420)
  await page.mouse.down()
  await page.mouse.move(720+turn/n,420,{steps:4})
  await page.mouse.up()
 }
 await page.keyboard.down('Shift')
 await page.keyboard.down('w')
 try{
  await page.waitForFunction(([x,z])=>Math.hypot(qa.s.person.x-x,qa.s.person.z-z)<.28,[x,z],{timeout:46000})
 }finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
 const point=await page.evaluate(()=>({...qa.s.person,meters:qa.v.distance,time:qa.stats().t}))
 trace.push(point);console.log(point)
}
try{
 await page.click('#start')
 await page.keyboard.press('h')
 await walk(-51.15,-7.17)
 await walk(-51.15,15.3)
 await snap('on-foot-park')
 await walk(-51.15,6.92)
 await walk(-9.46,7.07)
 await walk(-9.36,-108.74)
 await walk(-6.63,-112.15)
 await walk(-6.62,-124.42)
 await snap('on-foot-river')
 await walk(-6.62,-110.05)
 await walk(-9.39,-105.74)
 await walk(-9.31,-8.8)
 await walk(8.94,-8.83)
 await walk(9.45,43.03)
 await walk(69.18,43.03)
 await snap('on-foot-lane')
 assert.equal(await page.evaluate(()=>qa.s.mode),'walk')
 assert.deepEqual(issues,[])
} catch(e){
 console.log(await page.evaluate(()=>qa.stats()))
 await snap('route-obstruction')
 throw e
} finally{
 fs.writeFileSync(dir+'walk.json',JSON.stringify({trace,issues},null,2));await browser.close()
}
