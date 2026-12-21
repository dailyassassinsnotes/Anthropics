import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {compileMastery} from './mastery-router.mjs'
import {compileMastery as native} from '../GhostPrompts/hooks/mastery-router.ts'
import {study} from '../GhostCodex/skills/ghost-reference-direction/scripts/visual-study.mjs'
import {study as review} from '../GhostPrompts/skills/ghost-reference-direction/scripts/visual-study.mjs'
import * as a from '../GhostCodex/skills/ghost-motion-direction/scripts/timeline.mjs'
import * as b from '../GhostPrompts/skills/ghost-motion-direction/scripts/timeline.mjs'

const path=(host,file)=>fileURLToPath(new URL('../Ghost'+host+'/skills/ghost-'+file,import.meta.url))
const items=[{label:'Breeze & light',value:65}]
function field(cx=24,cy=20,bg=20,fg=240) {
  const data=new Uint8ClampedArray(64*40*4)
  for(let y=0;y<40;y++) for(let x=0;x<64;x++) {
    const c=(x-cx)**2+(y-cy)**2<49?fg:bg
    data.set([c,c,c,255],(y*64+x)*4)
  }
  return data
}
const clip=[field(),field(27,18),field(30,16)]

test('Both routers activate the study only for appropriate English or Indonesian prompts',()=>{
  const lib=readFileSync(new URL('../GhostCodex/skills/ghost/references/mastery.md',import.meta.url),'utf8')
  for(const brief of ['Buat referensi animasi VFX','Study a visual reference for motion graphics']) {
    const chosen=compileMastery(brief,lib)
    assert.deepEqual(chosen,native(brief,lib))
    assert.equal(chosen.mode,'selected')
    assert.match(chosen.library,/LOCAL VISUAL EVIDENCE AND ORIGINAL MOTION/)
    assert.doesNotMatch(chosen.library,/pinterest|READ ONLY SNAPSHOT/)
  }
  assert.doesNotMatch(compileMastery('Generate a combobox for web components',lib).library,/LOCAL VISUAL EVIDENCE/)
})
test('Grid translation, contrast and uncertainty are explicit. A still cannot prove motion.',()=>{
  const report=study(clip)
  assert.deepEqual(report,review(clip))
  assert.deepEqual(report.estimated.motion,{dx:3,dy:-2,unit:'grid cells per sample',consistent:2})
  assert.deepEqual(report.estimated.edgeCenter,[.429,.462])
  assert.ok(report.design.textContrast>=4.5)
  assert.equal(study([field()]).estimated.motion,null)
  const flat=field(20,20,123,123)
  assert.equal(study([flat,flat]).estimated.motion,null)
  assert.equal(study([flat]).estimated.edgeCenter,null)
  assert.equal(study([flat]).estimated.quietFraction,1)
  const cut=study([field(),field(24,20,240,20)])
  assert.equal(cut.estimated.motion,null)
  assert.deepEqual(cut.estimated.discontinuities,[1])
  for(const f of [[],Array(25).fill(flat),[new Uint8Array(flat.length)],[new Uint8Array(10)]]) assert.throws(()=>study(f))
})
test('A serialized study changes six original compositions and survives both handoff directions',()=>{
  for(const [capture,writer,reader] of [[study,a,b],[review,b,a]]) {
    const report=JSON.parse(JSON.stringify(capture(clip)))
    const designs=Array.from({length:6},(_,i)=>writer.studyboard(items,i,'NUSA',30,report))
    assert.equal(new Set(designs.map(d=>d.layers[1].kind)).size,6)
    for(const [i,d] of designs.entries()) {
      const initial=writer.compileScene(d)
      const reopened=reader.compileScene(JSON.parse(JSON.stringify(d)))
      assert.notDeepEqual(d,writer.studyboard(items,i,'NUSA',30,capture([field(32,18,215,30)])))
      assert.equal(d.layers[1].tracks.x[1][1]-d.layers[1].tracks.x[0][1],30)
      for(const t of [0,14,30,59]) {
        assert.equal(initial.frame(t),reopened.frame(t))
        assert.equal(initial.frame(t,true),initial.frame(30))
        assert.doesNotMatch(initial.frame(t),/NaN|Infinity|script|href|file:|blob:/)
        assert.ok(initial.frame(t).length<24576)
      }
      assert.notEqual(initial.frame(9),initial.frame(44))
    }
    assert.equal(reader.compileScene(writer.sequence(designs)).frames,360)
  }
})
test('Reject active strings and malformed numeric reports before SVG generation',()=>{
  for(const mutate of [r=>r.schema=99,r=>r.design.accent='url(https://invalid)',r=>r.estimated.motion.dy=5,
    r=>r.estimated.edgeCenter[0]=Infinity,r=>r.estimated.quietFraction=-.1]) {
    const r=study(clip)
    mutate(r)
    assert.throws(()=>a.studyboard(items,0,'Sample',30,r))
  }
})
test('Both local CLIs reject links and missing consent. Scene output is exclusive and omits source metadata',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ghost-study-'))
  try {
    const file=join(dir,'media.json'),out=join(dir,'scene.json')
    const run=(p,...args)=>spawnSync(process.execPath,[p,...args],{encoding:'utf8',timeout:5000})
    writeFileSync(file,JSON.stringify({...study(clip),privateName:'secret-file.png'}))
    for(const host of ['Codex','Prompts']) {
      const read=path(host,'reference-direction/scripts/analyze-media.mjs')
      assert.equal(run(read,'--authorized','https://example.org/x.mp4').status,1)
      assert.equal(run(read,file).status,1)
      assert.equal(run(read,'--authorized',file).status,1)
    }
    const render=host=>path(host,'motion-direction/scripts/render.mjs')
    assert.equal(run(render('Codex'),'study',file,out).status,0)
    assert.equal(run(render('Prompts'),'check',out).status,0)
    assert.equal(run(render('Prompts'),'study',file,out).status,1)
    assert.doesNotMatch(readFileSync(out,'utf8'),/secret-file|privateName/)
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('Artwork-only variations are reproducible with or without media and contain no metrics',()=>{
  for(const evidence of [null,study(clip)]) {
    const posters=new Set()
    for(let i=0;i<6;i++) {
      const recipe=a.artboard(i,30,evidence,27), scene=b.compileScene(recipe)
      assert.equal(recipe.tones.length,0)
      assert.deepEqual(recipe,b.artboard(i,30,evidence,27))
      const still=scene.frame(scene.poster)
      assert.equal(still,scene.frame(0,true))
      assert.doesNotMatch(still,/<text|<script|href|NaN|Infinity|Breeze|secret/)
      assert.notEqual(still,a.compileScene(a.artboard(i,30,evidence,28)).frame(scene.poster))
      assert.notEqual(still,scene.frame(11))
      posters.add(still.split('<rect width="1200"')[1])
    }
    assert.equal(posters.size,6)
  }
  for(const n of [NaN,0,1.5,1000000]) assert.throws(()=>b.artboard(2,30,null,n))
  assert.throws(()=>b.artboard(2,30,{schema:2},1))
})
