import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as codex from '../GhostCodex/skills/ghost-motion-direction/scripts/gif.mjs'
import * as claude from '../GhostPrompts/skills/ghost-motion-direction/scripts/gif.mjs'
import {artboard} from '../GhostPrompts/skills/ghost-motion-direction/scripts/timeline.mjs'

test('GIF absolute clock preserves runtime, bounds memory and handles fractional rates',()=>{
  for(const fps of [24,25,30,60]) for(const width of [320,480,640]) {
    for(const frames of [2,17,fps*3,Math.min(900,fps*30)]) {
      const plan=codex.gifPlan({frames,fps},width)
      assert.equal(plan.samples[0].index,0)
      if(plan.samples.length>1) assert.equal(plan.samples.at(-1).index,frames-1)
      assert.deepEqual(plan,claude.gifPlan({frames,fps},width))
      assert.equal(plan.samples.reduce((n,x)=>n+x.delay,0),Math.round(frames*100/fps))
      assert.ok(plan.samples.every((x,i)=>x.delay>=2 && x.index<frames && (!i || plan.samples[i-1].index<x.index)))
      assert.ok(plan.samples.length*plan.width*plan.height*3<=32*1024*1024)
    }
  }
  for(const bad of [0,481,Infinity,'320']) assert.throws(()=>codex.gifPlan({frames:30,fps:30},bad))
  assert.throws(()=>codex.encodeGIF({frames:2,fps:30},320,[]))
  assert.throws(()=>claude.encodeGIF({frames:2,fps:30},320,[new Uint8Array(99)]))
})

const clip={frames:6,fps:30},width=320,height=180
const original=new Uint8Array(width*height*3)
let value=17
for(let i=0;i<original.length;i++) {
  value=(Math.imul(value,1664525)+1013904223)>>>0
  original[i]=(value>>>30)*85
}
const changed=original.slice()
changed.set([27,252,79],changed.length-3)
const rgb=[original,original,changed]
test('Identical images extend the delay, the last corner survives delta encoding and output is deterministic',()=>{
  const a=codex.encodeGIF(clip,width,rgb)
  const b=claude.encodeGIF(clip,width,rgb)
  assert.deepEqual(a,b)
  assert.equal(a.images,2)
  assert.equal(a.durationCs,20)
  assert.equal(a.colors,65)
  assert.equal(Buffer.from(a.bytes.subarray(0,6)).toString(),'GIF89a')
  assert.equal(a.bytes.at(-1),59)
  assert.equal(a.bytes[785],13)
})

const hasDecoder=spawnSync('ffmpeg',['-version']).status===0
test('Independent FFmpeg decoder reconstructs all pixels after LZW resets and a one-pixel edit',{skip:!hasDecoder},()=>{
  const result=codex.encodeGIF(clip,width,rgb)
  const decoded=spawnSync('ffmpeg',['-v','error','-xerror','-f','gif','-i','pipe:0','-vsync','0','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],
    {input:result.bytes,timeout:15000})
  assert.equal(decoded.status,0,String(decoded.stderr))
  assert.equal(decoded.stdout.length,2*original.length)
  assert.ok(decoded.stdout.equals(Buffer.concat([original,changed])))
})

test('One package authors a silent scene, the other exports and verifies a new GIF without overwriting',
  {skip:!hasDecoder || !String(spawnSync('ffmpeg',['-decoders']).stdout).includes('librsvg')},()=>{
    const dir=mkdtempSync(join(tmpdir(),'ghost-gif-test-'))
    try {
      const source=join(dir,'art.json'),dest=join(dir,'out.gif')
      const script=fileURLToPath(new URL('../GhostCodex/skills/ghost-motion-direction/scripts/render.mjs',import.meta.url))
      const run=()=>spawnSync(process.execPath,[script,'gif',source,dest,'320'],{encoding:'utf8',timeout:30000})
      writeFileSync(source,JSON.stringify(artboard(2,24,null,19)))
      const first=run()
      assert.equal(first.status,0,first.stderr)
      const report=JSON.parse(first.stdout)
      assert.equal(report.durationCs,200)
      assert.equal(report.decoded,true)
      assert.equal(report.images,30)
      const bytes=readFileSync(dest)
      assert.equal(run().status,1)
      assert.deepEqual(bytes,readFileSync(dest))
    } finally {rmSync(dir,{recursive:true,force:true})}
  })
