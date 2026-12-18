import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {preview} from '../project-preview.mjs'
import {apply,undo,renderRecipe} from '../project-asset.mjs'
import {concepts,generate} from '../visual-assets.mjs'

export async function projectQA(browser,output){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ghost-static-'))
 try{
  const recipe={schema:1,standalone:true,index:0,revision:randomUUID(),concept:'search',options:{count:2}}
  const target='lookup.svg',html='home.html',resources=['theme.css']
  fs.writeFileSync(path.join(root,html),'<!doctype html><link rel="stylesheet" href="theme.css"><script>document.body.remove()</script><button aria-label="Find"><img src="lookup.svg" alt="">Find records</button><img src="https://untrusted.invalid/x">')
  fs.writeFileSync(path.join(root,resources[0]),':root{color-scheme:light dark}button{font:16px serif;color:navy;background:white;display:inline-flex;gap:8px;align-items:center;padding:10px} img{width:16px;height:16px}@media(prefers-color-scheme:dark){button{color:white;background:#18242a}}')
  fs.writeFileSync(path.join(root,target),'<svg/>')
  const report=await preview(browser,{root,html,target,recipe,resources,output})
  assert.equal(report.records.length,8)
  assert.deepEqual([...new Set(report.records.map(r=>r.viewportWidth))],[390,1440])
  assert.ok(report.records.every(r=>!r.reviewContrast),JSON.stringify(report.records))
  assert.ok(report.policyViolations>0)
  assert.ok(report.records.every(r=>r.focused&&r.font==='serif'&&r.height===16))
  assert.equal(new Set(report.records.map(r=>r.color)).size,2)
  assert.equal(fs.readFileSync(path.join(root,target),'utf8'),'<svg/>')
  const backup=path.join(report.directory,'checkpoint')
  apply(root,target,recipe,report.approval,backup)
  assert.equal(fs.readFileSync(path.join(root,target),'utf8'),renderRecipe(recipe)[0].svg)
  undo(root,target,backup,report.approval)
  fs.unlinkSync(backup)
  const page=await browser.newPage()
  const rows=await page.evaluate(async svgs=>{
    const rows=[]
    for(const svg of svgs)for(const size of [16,20,24,32,48]){
      const img=new Image()
      img.src='data:image/svg+xml,'+encodeURIComponent(svg)
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0,size,size)
      const bytes=ctx.getImageData(0,0,size,size).data
      const ink=bytes.filter((v,i)=>i%4===3&&v>63).length
      rows.push({size,ink,coverage:ink/(size*size)})
    }
    return rows
  },concepts.flatMap(c=>generate(c).map(i=>i.svg)))
  assert.equal(rows.length,180)
  assert.ok(rows.every(r=>r.coverage>.03&&r.coverage<.9))
  fs.writeFileSync(path.join(report.directory,'raster-coverage.json'),JSON.stringify(rows))
  await page.close()
  console.log('SVG preview passed on 8 static fixture views and 180 raster ink checks. Recognition requires human review.')
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
