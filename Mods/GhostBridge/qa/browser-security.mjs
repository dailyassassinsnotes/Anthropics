import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { request } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const require=createRequire(path.join(process.env.GHOST_QA_NODE_MODULES,'package.json'))
const {chromium}=require('playwright')
const root=fileURLToPath(new URL('../',import.meta.url))
const home=mkdtempSync(path.join(tmpdir(),'ghost-browser-'))
const listener=createServer()
await new Promise(r=>listener.listen(0,'127.0.0.1',r))
const port=listener.address().port
await new Promise(r=>listener.close(r))
const origin='http://127.0.0.1:'+port
const child=spawn(process.execPath,['--import',path.join(root,'qa/mock-provider.mjs'),path.join(root,'server.mjs')],{env:{PATH:process.env.PATH,HOME:home,USERPROFILE:home,GHOST_PORT:String(port),OPENAI_API_KEY:'mock-openai-secret',GHOST_OPENAI_MODEL:'qa-model',ANTHROPIC_API_KEY:'mock-anthropic-secret',GHOST_ANTHROPIC_MODEL:'qa-model'},stdio:['ignore','pipe','pipe']})
child.stderr.resume()
let browser
try{
  for(let i=0;i<100;i++){
    try{if((await fetch(origin+'/config')).ok)break}catch{}
    if(i===99)throw Error('QA server failed to start')
    await new Promise(r=>setTimeout(r,100))
  }
  const configResponse=await fetch(origin+'/config')
  const raw=await configResponse.text(),config=JSON.parse(raw)
  assert.ok(!raw.includes('mock-openai-secret')&&!raw.includes('mock-anthropic-secret'))
  assert.equal(configResponse.headers.get('cache-control'),'no-store')
  const headers={'Content-Type':'application/json','Origin':origin,'X-Ghost-Token':config.token}
  const post=(body,override={})=>fetch(origin+'/improve',{method:'POST',headers:{...headers,...override},body:JSON.stringify(body)})
  assert.equal((await post({draft:'Hello',primary:'openai'},{Origin:'https://example.invalid'})).status,403)
  assert.equal((await post({draft:'Hello',primary:'openai'},{'X-Ghost-Token':'0'.repeat(64)})).status,403)
  // Fetch normalizes Host; use raw Node HTTP so the hostile Host reaches the server.
  const hostStatus=await new Promise((resolve,reject)=>{
    const req=request({hostname:'127.0.0.1',port,path:'/config',headers:{Host:'example.invalid'}},res=>{res.resume();resolve(res.statusCode)})
    req.on('error',reject);req.end()
  })
  assert.equal(hostStatus,403)
  assert.equal((await post({draft:'x'.repeat(60001),primary:'openai'})).status,400)
  assert.equal((await post({draft:'password: DEMO_SECRET',primary:'openai'})).status,400)
  assert.equal((await fetch(origin+'/auth/callback?state=wrong&code=demo')).status,400)
  assert.equal((await fetch(origin+'/../registration.json')).status,404)
  const html=await fetch(origin)
  assert.match(html.headers.get('content-security-policy'),/frame-ancestors 'none'/)
  assert.equal(html.headers.get('x-frame-options'),'DENY')
  browser=await chromium.launch({executablePath:process.env.GHOST_QA_CHROME||undefined,headless:true,args:['--no-sandbox']})
  const context=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']})
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin)
  const button=page.locator('#ghost'),draft=page.locator('#draft')
  await page.waitForFunction(()=>!document.querySelector('#ghost').disabled)
  await page.locator('#state-openai').getByText('Configured — unverified',{exact:true}).waitFor()
  await page.locator('#state-chatgpt').getByText('Disconnected',{exact:true}).waitFor()
  await page.locator('#openai-check').click()
  await page.locator('#state-openai').getByText('Model access verified',{exact:true}).waitFor()
  await page.locator('#native-check').click()
  await page.waitForFunction(()=>!['Checking…','Not checked'].includes(document.querySelector('#state-nativeClaude').textContent))
  await page.waitForFunction(()=>!document.querySelector('#native-check').disabled)
  await button.click()
  await page.getByText('Type a prompt first, then press Ghost.',{exact:true}).waitFor()
  await draft.fill('Build a responsive website')
  await button.click()
  await page.waitForFunction(()=>document.querySelector('#draft').value==='Improved: Build a responsive website')
  await page.locator('#copy').click()
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Improved: Build a responsive website')
  await page.locator('#undo').click()
  assert.equal(await draft.inputValue(),'Build a responsive website')
  await draft.fill('provider failure')
  await button.click()
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('not overwritten'))
  assert.equal(await draft.inputValue(),'provider failure')
  await draft.fill('slow draft')
  await button.click()
  await draft.fill('Edited during request')
  await page.locator('#preview').waitFor()
  assert.equal(await draft.inputValue(),'Edited during request')
  await page.locator('#apply').click()
  assert.equal(await draft.inputValue(),'Improved: slow draft')
  await page.locator('#undo').click()
  assert.equal(await draft.inputValue(),'Edited during request')
  await page.locator('#claude-check').click()
  await page.locator('#claude-check-status').getByText('API model access verified: qa-model. Generation not tested.',{exact:true}).waitFor()
  await page.locator('#state-anthropic').getByText('Model access verified',{exact:true}).waitFor()
  await page.locator('#provider').selectOption('openai')
  await page.locator('#secondary').selectOption('anthropic')
  await page.locator('#critique').check()
  await draft.fill('Review this')
  await button.click()
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('reviewed by anthropic'))
  assert.equal(await draft.inputValue(),'Improved: Review this')
  await page.locator('#critique').uncheck()
  await page.locator('#login').click()
  await page.locator('#auth-link').waitFor()
  const authorize=new URL(await page.locator('#auth-link').getAttribute('href'))
  assert.equal(authorize.origin,'https://auth.openai.com')
  assert.equal(authorize.searchParams.get('code_challenge_method'),'S256')
  await page.locator('#logout').click()
  await page.waitForFunction(()=>document.querySelector('#auth-status').textContent.includes('disconnected'))
  const output=process.env.GHOST_QA_OUTPUT||path.join(home,'screenshots')
  mkdirSync(output,{recursive:true})
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:900})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow at '+width)
    assert.ok(await button.isVisible())
    await draft.focus();await page.keyboard.press('Tab')
    assert.ok(await page.evaluate(()=>document.activeElement!==document.body),'Keyboard focus lost')
    await page.screenshot({path:path.join(output,'ghost-'+width+'.png'),fullPage:true})
  }
  assert.deepEqual(errors,[])
  console.log('Chromium QA passed: rendered 3 viewport sizes, rewrite/copy/undo, error and edit preservation, optional critique, OAuth start/cancel and model lookup. Provider responses mocked; screenshots require human review.')
}finally{
  if(browser)await browser.close()
  const done=new Promise(r=>{if(child.exitCode!==null||child.signalCode!==null)r();else child.once('exit',r)})
  child.kill();await Promise.race([done,new Promise(r=>setTimeout(r,2000))]);rmSync(home,{recursive:true,force:true})
}
