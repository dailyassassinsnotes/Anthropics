// Actual Chromium and local draft-editor process; all AI replies are fixtures.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const require=createRequire(path.join(process.env.GHOST_QA_NODE_MODULES,'package.json'))
const {chromium}=require('playwright')
const root=fileURLToPath(new URL('../',import.meta.url))
const home=mkdtempSync(path.join(tmpdir(),'ghost-codex-browser-'))
const draftFile=path.join(home,'draft.md')
const original='Build a 3D ripple tank — 日本語'
const children=[]
let browser
async function openEditor(){
  writeFileSync(draftFile,original)
  const child=spawn(process.execPath,['--import',path.join(root,'qa/mock-provider.mjs'),path.join(root,'server.mjs'),'--codex-editor',draftFile],{env:{...process.env,HOME:home,USERPROFILE:home,GHOST_EDITOR_NO_OPEN:'1',OPENAI_API_KEY:'mock-openai-secret',GHOST_OPENAI_MODEL:'qa-model',ANTHROPIC_API_KEY:'',GHOST_ANTHROPIC_MODEL:''},stdio:['ignore','pipe','pipe']})
  children.push(child);child.stderr.resume()
  const done=new Promise((resolve,reject)=>{child.once('exit',code=>code===0?resolve():reject(Error('Editor process failed: '+code)));child.once('error',reject)})
  done.catch(()=>{})
  const url=await new Promise((resolve,reject)=>{
    let output=''
    const timer=setTimeout(()=>reject(Error('Editor did not listen')),10000)
    child.stdout.on('data',chunk=>{
      output+=chunk.toString()
      const match=output.match(/Ghost Codex editor: (http:\/\/127\.0\.0\.1:\d+\/#editor=[a-f0-9]{64})/)
      if(match){clearTimeout(timer);resolve(match[1])}
    })
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',()=>{clearTimeout(timer);reject(Error('Editor exited before listening'))})
  })
  const u=new URL(url)
  assert.equal((await fetch(u.origin+'/config')).status,403)
  const key=new URLSearchParams(u.hash.slice(1)).get('editor')
  const config=await (await fetch(u.origin+'/config',{headers:{'X-Ghost-Editor':key}})).json()
  assert.equal(config.editorMode,true)
  assert.equal((await fetch(u.origin+'/editor/read',{method:'POST',headers:{'Origin':u.origin,'Content-Type':'application/json','X-Ghost-Token':config.token},body:'{}'})).status,403)
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  await page.route('**/*',route=>route.request().url().startsWith(u.origin+'/')?route.continue():route.abort())
  await page.goto(url)
  await page.waitForFunction(()=>document.querySelector('#draft').value.length>0)
  assert.equal(await page.locator('#draft').inputValue(),original)
  await page.getByRole('link',{name:'AI providers',exact:true}).click()
  assert.equal(new URL(page.url()).hash,u.hash,'Editor navigation must preserve session fragment')
  await page.getByRole('link',{name:'Prompt studio',exact:true}).click()
  await page.locator('#ghost').click()
  await page.waitForFunction(()=>document.querySelector('#draft').value.startsWith('Improved: '))
  assert.equal(readFileSync(draftFile,'utf8'),original,'Rewrite must not modify the native draft before Save')
  return {page,done}
}
try{
  browser=await chromium.launch({executablePath:process.env.GHOST_QA_CHROME||undefined,headless:true,args:['--no-sandbox']})
  let session=await openEditor()
  await session.page.locator('#editor-save').click()
  await session.page.getByText('Draft returned to Codex. Switch back to your terminal; press Enter only when ready.',{exact:true}).waitFor()
  await session.done
  assert.equal(readFileSync(draftFile,'utf8'),'Improved: '+original)
  await session.page.close()
  session=await openEditor()
  await session.page.locator('#editor-cancel').click()
  await session.page.getByText('Cancelled. Original Codex draft unchanged. Return to your terminal.',{exact:true}).waitFor()
  await session.done
  assert.equal(readFileSync(draftFile,'utf8'),original)
  await session.page.close()
  console.log('Codex external-editor contract: browser Ghost button, draft import, no implicit write, explicit Save, Cancel and private session authorization verified. No Codex desktop UI or live inference tested.')
}finally{
  if(browser)await browser.close()
  for(const child of children)if(child.exitCode===null&&child.signalCode===null)child.kill()
  rmSync(home,{recursive:true,force:true})
}
