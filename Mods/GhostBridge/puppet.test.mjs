import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {compileMastery,selectMastery} from './mastery-router.mjs'
import {raster} from './puppet-preview.mjs'
import * as codex from '../GhostCodex/skills/ghost-technical-art/scripts/face-rig.mjs'
import * as claude from '../GhostPrompts/skills/ghost-technical-art/scripts/face-rig.mjs'

const rest=[0,0,0,0,0], mixed=[.4,.5,.1,.2,0]
const points=(corner,gap,chin)=>[[.32,.37],[.68,.37],[.37,corner],[.63,corner],[.5,.61],[.5,.61+gap],[.5,chin]]
const panes=[points(.62,.015,.83),points(.57,.03,.83),points(.66,.16,.9)]
const file=path=>new URL(path,import.meta.url)

test('Local facial routing in both languages, unrelated briefs excluded',()=>{
  for(const host of ['GhostCodex','GhostPrompts']) {
    const library=readFileSync(file('../'+host+'/skills/ghost/references/mastery.md'),'utf8')
    for(const draft of ['Create an editable 3D head with a facial rig','Buat rig wajah untuk boneka 3D']) {
      const result=compileMastery(draft,library)
      assert.equal(result.mode,'selected')
      assert.match(result.library,/EDITABLE FACIAL RIG AND EXPRESSION FIT/)
      assert.match(result.library,/reopen the exported file/)
      assert.doesNotMatch(result.library,/Anyone3D|https?:\/\//)
    }
    assert.ok(!selectMastery('write a haiku about rain',library).domains.includes('facial-rig'))
  }
})

test('Measurements align to the pupil baseline and reject bad ordering, pose, scale and anatomy',()=>{
  const fit=codex.measureSheet(panes)
  assert.ok(fit.opening<1 && fit.lift>0 && fit.width>1 && fit.drop<1)
  assert.deepEqual(claude.measureSheet(panes),fit)
  assert.notDeepEqual(codex.pose(codex.buildRig(0,fit),mixed),codex.pose(codex.buildRig(),mixed))
  assert.throws(()=>codex.measureSheet([panes[1],panes[0],panes[2]]))
  for(const [i,j,value] of [[1,0,[.17,.37]],[2,1,[.68,.56]],[0,6,[.5,.3]],[1,0,[NaN,.1]],[1,5,[.5,.48]]]) {
    const bad=structuredClone(panes)
    bad[i][j]=value
    assert.throws(()=>codex.measureSheet(bad))
  }
  assert.throws(()=>codex.buildRig(0,{...fit,lift:2}))
})

test('Six closed mesh families, 32 extremes each, outward winding and portable self-contained GLB',()=>{
  const names=new Set()
  for(let i=0;i<6;i++) {
    const rig=codex.buildRig(i)
    names.add(rig.name)
    const edges=new Set()
    for(let j=0;j<rig.faces.length;j+=3) {
      for(let k=0;k<3;k++) {
        const a=rig.faces[j+k],b=rig.faces[j+(k+1)%3]
        assert.ok(!edges.has(a+':'+b))
        edges.add(a+':'+b)
      }
    }
    for(const e of edges) assert.ok(edges.has(e.split(':').reverse().join(':')))
    const n=codex.normal(rig.p,...rig.faces.slice(0,3).map(x=>x*3))
    assert.ok(n[1]>0)
    for(const fit of [{width:1.2,lift:1.25,opening:1.2,drop:1.2},{width:.72,lift:.5,opening:.5,drop:.4}])
      assert.equal(codex.validateRig(codex.buildRig(i,fit)).mixes,32)
    const bytes=Buffer.from(codex.glb(rig,mixed))
    assert.ok(bytes.equals(claude.glb(claude.buildRig(i),mixed)))
    assert.equal(bytes.toString('ascii',0,4),'glTF')
    assert.equal(bytes.readUInt32LE(4),2)
    assert.equal(bytes.readUInt32LE(8),bytes.length)
    const end=20+bytes.readUInt32LE(12)
    const doc=JSON.parse(bytes.subarray(20,end))
    assert.equal(bytes.length,end+8+doc.buffers[0].byteLength)
    assert.ok(bytes.length<600000 && rig.faces.length<36000)
    assert.deepEqual(doc.meshes[0].weights,mixed)
    assert.deepEqual(doc.meshes[0].extras.targetNames,codex.controls)
    assert.equal(doc.meshes[0].primitives[0].targets.length,5)
    assert.ok(!doc.images && !doc.buffers[0].uri && !doc.animations)
    for(const v of doc.bufferViews) assert.ok(v.byteOffset%4===0 && v.byteOffset+v.byteLength<=doc.buffers[0].byteLength)
  }
  assert.equal(names.size,6)
})

test('CPU preview produces distinct front, control and profile pixels without cropping',()=>{
  const seen=new Set()
  for(let i=0;i<6;i++) {
    const rig=codex.buildRig(i)
    for(const yaw of [0,35,90]) {
      const pixels=raster(rig,codex.pose(rig,rest),yaw,112)
      const alpha=pixels.filter((_,i)=>i%4===3)
      assert.ok(alpha.filter(v=>v).length>3100)
      assert.ok(!alpha.some((v,i)=>v && (i<112 || i>=111*112 || i%112===0 || i%112===111)))
      seen.add(Buffer.from(pixels).toString('base64'))
    }
    for(let j=0;j<5;j++) {
      const p=codex.pose(rig,rest.map((_,n)=>+(j===n)))
      seen.add(Buffer.from(raster(rig,p,0,112)).toString('base64'))
    }
  }
  assert.equal(seen.size,48)
})

test('Broken mesh, reversed face, invalid weights and overwriting a previous export fail closed',()=>{
  const rig=codex.buildRig()
  assert.throws(()=>codex.pose(rig,[1,1,1,1,Infinity]))
  assert.throws(()=>codex.glb({...rig,faces:[0,1,rig.p.length]},rest))
  for(let axis=0;axis<3;axis++) rig.deltas[0][axis]=2*(rig.p[axis+3]-rig.p[axis])
  assert.throws(()=>codex.glb(rig,rest),/reversed/)
  const temp=mkdtempSync(join(tmpdir(),'puppet-'))
  try {
    const path=join(temp,'puppet.glb')
    const run=(host,name)=>execFileSync(process.execPath,[fileURLToPath(file('../'+host+'/skills/ghost-technical-art/scripts/export-puppet.mjs')),path,name],{stdio:'pipe'})
    run('GhostCodex','Pip')
    const original=readFileSync(path)
    assert.throws(()=>run('GhostPrompts','Tide'))
    assert.deepEqual(readFileSync(path),original)
  } finally {rmSync(temp,{recursive:true,force:true})}
})

test('Serialized puppet evidence survives cross-host inspection and rejects missing or altered deliveries',()=>{
  for(let i=0;i<6;i++) {
    const rig=codex.buildRig(i)
    const data=codex.glb(rig,mixed)
    const result=claude.inspectPuppet(data,{rig,weights:mixed})
    assert.equal(result.morphTargets,5)
    assert.equal(result.vertices,rig.p.length/3)
    assert.equal(result.mixes,32)
    assert.throws(()=>claude.inspectPuppet(data,{rig,weights:rest}))
    assert.throws(()=>codex.inspectPuppet(data.slice(0,-4)))
    const bad=data.slice()
    const jsonLength=new DataView(bad.buffer).getUint32(12,true)
    bad[28+jsonLength+7]^=1
    assert.throws(()=>codex.inspectPuppet(bad,{rig,weights:mixed}))
    const missing=Buffer.from(data)
    missing.write('Blonk',missing.indexOf('Blink'))
    assert.throws(()=>claude.inspectPuppet(missing))
  }
})
