// Actual Chromium fixture observation; no external URL, credentials or page writes.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {analyzeTrace,compareTraces} from '../reference-motion.mjs'
const require=createRequire(path.join(process.env.GHOST_QA_NODE_MODULES,'package.json'))
const {chromium}=require('playwright')
const browser=await chromium.launch({executablePath:process.env.GHOST_QA_CHROME||undefined,headless:true,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:800,height:600},deviceScaleFactor:1,serviceWorkers:'block'})
 await context.route('**/*',route=>route.abort())
 const page=await context.newPage()
 async function capture(offset,reducedMotion){
  await page.emulateMedia({reducedMotion:reducedMotion?'reduce':'no-preference'})
  await page.setContent('<style>button{width:120px;height:40px;transform:translateX(0)} button.active{animation:shift 200ms ease-out}@keyframes shift{50%{transform:translateX('+offset+'px)}100%{transform:translateX(0)}}@media(prefers-reduced-motion:reduce){button.active{animation:none}}</style><button aria-pressed="false">Toggle</button>')
  await page.evaluate(()=>{
   const b=document.querySelector('button'),samples=[]
   function snap(t){const r=b.getBoundingClientRect();return {t,x:r.x,y:r.y,width:r.width,height:r.height,opacity:Number(getComputedStyle(b).opacity)}}
   samples.push(snap(0))
   window.__trace=samples;window.__finished=false
   b.addEventListener('click',()=>{const start=performance.now();b.setAttribute('aria-pressed','true');b.classList.add('active')
    function sample(){const t=performance.now()-start;if(t>samples.at(-1).t)samples.push(snap(t));if(t<450)requestAnimationFrame(sample);else window.__finished=true}
    requestAnimationFrame(sample)
   },{once:true})
  })
  await page.getByRole('button',{name:'Toggle'}).click()
  await page.waitForFunction(()=>window.__finished,{},{timeout:3000})
  assert.equal(await page.getByRole('button').getAttribute('aria-pressed'),'true')
  return {schema:1,trigger:'click',viewport:{width:800,height:600,dpr:1},clock:'real-time',reducedMotion,samples:await page.evaluate(()=>window.__trace)}
 }
 const reference=await capture(24,false),candidate=await capture(48,false),reduced=await capture(48,true)
 assert.ok(analyzeTrace(reference).peakTranslationPx>5)
 assert.ok(analyzeTrace(candidate).peakTranslationPx>analyzeTrace(reference).peakTranslationPx)
 assert.ok(compareTraces(reference,candidate).relativeTranslationRmsePx>1)
 assert.equal(analyzeTrace(reduced).peakTranslationPx,0)
 const output=process.env.GHOST_QA_OUTPUT
 if(output){mkdirSync(output,{recursive:true});writeFileSync(path.join(output,'reference-motion-fixture.json'),JSON.stringify({reference,candidate,reduced,comparison:compareTraces(reference,candidate)},null,2))}
 await context.close()
 console.log('Reference motion: actual browser fixture samples, comparison and reduced motion passed; not external website fidelity.')
}finally{await browser.close()}
