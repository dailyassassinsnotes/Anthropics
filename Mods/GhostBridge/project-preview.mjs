// Read explicit inputs once. Serve only in-memory copies in a disposable browser.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {projectFile,renderRecipe,inspect} from './project-asset.mjs'

const origin='https://ghost.invalid/'
const types={'.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'}
const policy="default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"
export async function preview(browser,{root,html,target,recipe,resources=[],output}){
  const items=renderRecipe(recipe)
  const {approval,after}=inspect(root,target,recipe)
  if(resources.length>32)throw Error('Limit project preview to 32 supporting resources')
  const url=name=>new URL(name,origin).href
  const pageUrl=url(html),assetUrl=url(target)
  const assets=new Map([[pageUrl,{contentType:'text/html; charset=utf-8',body:projectFile(root,html,['.html'],1048576).data}]])
  for(const name of resources){
    const input=projectFile(root,name,Object.keys(types),2097152)
    assets.set(url(name),{contentType:types[path.extname(name)],body:input.data})
  }
  const out=fs.realpathSync(output)
  const relative=path.relative(fs.realpathSync(root),out)
  if(!(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative)))throw Error('Preview output must be outside the project')
  const directory=fs.mkdtempSync(path.join(out,'ghost-preview-'))
  const records=[]
  const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block',acceptDownloads:false,reducedMotion:'reduce'})
  let blocked=0,policyViolations=0
  try{
    await context.route('**/*',route=>{
      const req=route.request(),asset=assets.get(req.url())
      if(!asset||req.method()!=='GET'||(req.isNavigationRequest()&&req.url()!==pageUrl)){
        blocked++
        return route.abort()
      }
      return route.fulfill({...asset,headers:{'Content-Security-Policy':policy,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
    })
    const page=await context.newPage()
    page.on('console',message=>{
      if(message.type()==='error'&&/content security policy/i.test(message.text()))policyViolations++
    })
    page.setDefaultTimeout(5000)
    for(const [index,item] of items.entries()){
      assets.set(assetUrl,{body:item.svg,contentType:'image/svg+xml'})
      for(const width of [390,1440])for(const theme of ['light','dark']){
        await page.setViewportSize({width,height:880})
        await page.emulateMedia({colorScheme:theme})
        await page.goto(pageUrl,{waitUntil:'load'})
        const images=page.locator('img')
        const position=await images.evaluateAll((nodes,url)=>nodes.findIndex(n=>n.currentSrc===url&&n.complete&&n.naturalWidth>0&&n.getBoundingClientRect().width>0),assetUrl)
        if(position<0)throw Error('No visible decoded project image at the selected path')
        const image=images.nth(position)
        await image.scrollIntoViewIfNeeded()
        const snapshot=await image.evaluate(async img=>{
          await document.fonts.ready
          const node=img.closest('button,a,input,[tabindex]')||img.parentElement
          const style=getComputedStyle(node),rect=img.getBoundingClientRect()
          // Estimate the strongest visible pixel against an opaque, flat control.
          // Gradients and translucent backgrounds require screenshot review.
          const bg=/^rgb\((\d+), (\d+), (\d+)\)$/.exec(style.backgroundColor)
          let peakContrast=null
          if(bg&&style.backgroundImage==='none'&&rect.width>0&&rect.height>0){
            const canvas=document.createElement('canvas')
            canvas.width=Math.max(1,Math.min(256,Math.round(rect.width)))
            canvas.height=Math.max(1,Math.min(256,Math.round(rect.height)))
            const ctx=canvas.getContext('2d')
            ctx.fillStyle=style.backgroundColor
            ctx.fillRect(0,0,canvas.width,canvas.height)
            ctx.drawImage(img,0,0,canvas.width,canvas.height)
            const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
            const linear=n=>n<=10.31475?n/3294.6:((n/255+.055)/1.055)**2.4
            const light=(r,g,b)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b)+.05
            const base=light(...bg.slice(1).map(Number))
            peakContrast=1
            for(let i=0;i<pixels.length;i+=4){
              const ratio=light(pixels[i],pixels[i+1],pixels[i+2])/base
              peakContrast=Math.max(peakContrast,ratio,1/ratio)
            }
          }
          return {peakContrast,reviewContrast:peakContrast===null||peakContrast<3,font:style.fontFamily,fontSize:style.fontSize,color:style.color,background:style.backgroundColor,
            component:node.localName,width:rect.width,height:rect.height,overflow:document.documentElement.scrollWidth>innerWidth}
        })
        const prefix=[index,width,theme].join('-')
        const capture=async state=>fs.writeFileSync(path.join(directory,prefix+'-'+state+'.png'),await page.screenshot({animations:'disabled'}),{mode:0o600,flag:'wx'})
        await page.mouse.move(0,0)
        await capture('rest')
        const action=image.locator('xpath=ancestor::*[self::button or self::a or @tabindex][1]')
        let focused=false
        if(await action.count()){
          await action.focus()
          focused=await action.evaluate(el=>el===document.activeElement)
          await capture('focus')
        }
        records.push({index,selected:index===recipe.index,viewportWidth:width,theme,focused,...snapshot})
      }
    }
    const report={scope:'Static project snapshot. Scripts disabled. First matching decoded img. No live app interaction.',approval,after,blocked,policyViolations,records}
    fs.writeFileSync(path.join(directory,'inspection.json'),JSON.stringify(report,null,2),{flag:'wx',mode:0o600})
    return {directory,...report}
  }finally{await context.close()}
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [root,html,target,input,output,...resources]=process.argv.slice(2)
  if(fs.statSync(input).size>100000)throw Error('Oversized recipe')
  const recipe=JSON.parse(fs.readFileSync(input,'utf8'))
  const require=createRequire(import.meta.url)
  const {chromium}=require('playwright')
  const browser=await chromium.launch({chromiumSandbox:process.platform==='linux'})
  try{
    const result=await preview(browser,{root,html,target,recipe,resources,output})
    console.log(result.directory,result.records.length,'static views. Inspect before approving.')
  }finally{await browser.close()}
}
