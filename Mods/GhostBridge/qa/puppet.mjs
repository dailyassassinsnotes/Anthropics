import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import path from 'node:path'

export async function puppetQA(page) {
  const panel=page.locator('#puppet-studio'),toggle=panel.locator('summary').first()
  const output=process.env.GHOST_QA_OUTPUT
  const shots=async suffix=>{
    if(!output) return
    mkdirSync(output,{recursive:true})
    await panel.screenshot({path:path.join(output,'puppet-'+suffix+'.png')})
  }
  const requests=[]
  const log=request=>{if(request.method()!=='GET') requests.push(request.method())}
  page.on('request',log)
  await toggle.click()
  const cards=panel.locator('#puppet-list button')
  await cards.first().waitFor()
  assert.equal(await cards.count(),6)
  await cards.first().click()
  const save=page.locator('#puppet-save'),approve=page.locator('#puppet-approve')
  assert.ok(await save.isDisabled())
  await page.locator('#puppet-Smile').fill('80')
  await page.locator('#puppet-View').fill('35')
  await page.waitForFunction(()=>document.querySelector('#puppet-view').getAttribute('aria-label').includes('Smile 80%'))
  assert.ok(await page.locator('#puppet-view').evaluate(c=>c.getContext('2d').getImageData(190,190,1,1).data[3]===255))
  await approve.click()
  const downloaded=page.waitForEvent('download')
  await save.click()
  const download=await downloaded
  const bytes=readFileSync(await download.path())
  assert.match(download.suggestedFilename(),/^ghost-Sprout-[a-f0-9]{12}\.glb$/)
  assert.match(await page.locator('#puppet-status').textContent(),/bytes verified/)
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  assert.deepEqual(JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12))).meshes[0].weights,[.8,0,0,0,0])
  await shots('desktop')
  await page.locator('#puppet-Blink').press('End')
  assert.ok(await save.isDisabled())
  await approve.click()
  await cards.nth(1).click()
  assert.ok(await save.isDisabled())
  await page.locator('#puppet-fit summary').click()
  await page.locator('#puppet-order').selectOption('smile')
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas')
    c.width=600
    c.height=200
    c.getContext('2d').fillRect(0,0,600,200)
    return c.toDataURL().split(',')[1]
  })
  await page.locator('#puppet-sheet').setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  const pane=page.locator('#puppet-pane')
  await pane.waitFor()
  assert.equal(await cards.count(),0)
  await pane.press('Enter')
  await page.locator('#puppet-back').click()
  const mark=(corner,gap,chin)=>[[.32,.37],[.68,.37],[.37,corner],[.63,corner],[.5,.61],[.5,.61+gap],[.5,chin]]
  const points=[...mark(.57,.03,.83),...mark(.62,.015,.83),...mark(.66,.16,.90)]
  await pane.evaluate((canvas,points)=>{
    const r=canvas.getBoundingClientRect()
    for(const [x,y] of points) canvas.dispatchEvent(new MouseEvent('click',{clientX:r.left+x*r.width,clientY:r.top+y*r.height}))
  },points)
  assert.ok(await page.locator('#puppet-use').isEnabled())
  await page.locator('#puppet-use').click()
  await page.locator('#puppet-fit summary').click()
  await page.locator('#puppet-count').selectOption('2')
  assert.equal(await cards.count(),2)
  await cards.last().click()
  assert.match(await page.locator('#puppet-info').innerText(),/Fitted proportions/)
  await page.locator('#puppet-JawOpen').press('End')
  const viewport=page.viewportSize()
  await page.setViewportSize({width:390,height:844})
  assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await shots('mobile')
  await page.setViewportSize(viewport)
  await toggle.click()
  page.off('request',log)
  assert.deepEqual(requests,[])
  console.log('3D puppet QA passed: local fitting, preview, approval invalidation and binary download.')
}
