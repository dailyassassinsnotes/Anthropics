import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import path from 'node:path'

export async function reelQA(page) {
  const output=process.env.GHOST_QA_OUTPUT
  const el=id=>page.locator('#reel-'+id)
  const panel=el('studio'),toggle=panel.locator('summary').first(),cards=el('gallery').locator('button')
  const viewport=page.viewportSize()
  const capture=async name=>{
    assert.ok(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1))
    if(output) {
      mkdirSync(output,{recursive:true})
      await panel.screenshot({path:path.join(output,'reel-'+name+'.png')})
    }
  }
  const calls=[]
  const monitor=r=>{if(r.method()!=='GET') calls.push(r.method())}
  page.on('request',monitor)
  await toggle.click()
  await cards.first().waitFor({timeout:5000})
  assert.equal(await cards.count(),6)
  await el('style').selectOption('series')
  await cards.first().click()
  assert.equal(await el('time').inputValue(),'30')
  assert.ok(await el('export').isDisabled())
  await el('play').click()
  await page.waitForFunction(()=>document.querySelector('#reel-time').valueAsNumber>30,null,{timeout:5000})
  await el('play').click()
  await el('time').fill('95')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.querySelector('#reel-play').disabled,null,{timeout:5000})
  assert.equal(await el('time').inputValue(),'30')
  await el('time').fill('88')
  assert.match(await el('stage').textContent(),/Rising mist/)
  assert.match(await el('note').textContent(),/^FIELD NOTES · 180 frames · 30 fps/)
  await capture('desktop')
  await el('approve').click()
  const download=async id=>{
    const pending=page.waitForEvent('download',{timeout:10000})
    await el(id).click({timeout:5000})
    return readFileSync(await (await pending).path(),'utf8')
  }
  const raw=await download('export')
  assert.equal(JSON.parse(raw).frames,180)
  assert.equal(JSON.parse(raw).layers.filter(l=>l.kind==='matte').length,3)
  assert.equal((await download('sheet')).match(/<svg /g).length,7)
  await el('edit').locator('summary').click()
  await el('json').fill('{"schema":1}')
  await el('validate').click()
  assert.ok(await el('export').isDisabled())
  assert.ok(await el('approve').isDisabled())
  await el('json').fill(raw)
  await el('validate').click()
  await el('edit').locator('summary').click()
  await el('source').locator('summary').click()
  const rows=Array.from({length:7},(_,i)=>({code:'ID'+i,title:'Metric '+i,count:i,internal:'not-for-output'}))
  const load=async version=>{
    await el('file').setInputFiles({name:'authorized.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version,rows}))})
    await el('load').click()
  }
  await load('changed')
  await el('status').getByText(/Version drift/).waitFor({timeout:5000})
  assert.equal(await cards.count(),0)
  await load('studio.1')
  await el('next').waitFor({timeout:5000})
  await el('source').locator('summary').click()
  await cards.last().click()
  await el('approve').click()
  await el('next').click()
  assert.ok(await el('export').isDisabled())
  await cards.nth(1).click()
  assert.match(await el('stage').textContent(),/Metric 6/)
  assert.match(await el('note').textContent(),/^FIELD NOTES · 60 frames · 30 fps/)
  assert.doesNotMatch(await el('json').inputValue(),/not-for-output|ID6/)
  await page.setViewportSize({width:390,height:844})
  await capture('mobile')
  await page.setViewportSize(viewport)
  await el('prev').click()
  await el('source').locator('summary').click()
  await el('clear').click()
  await toggle.click()
  await page.emulateMedia({reducedMotion:'no-preference'})
  page.off('request',monitor)
  assert.deepEqual(calls,[])
  console.log('Reel QA passed: local source, paging, version gate, six layouts, playback, still, stale approval and exports.')
}
