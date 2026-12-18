import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {inspect,apply,undo} from './project-asset.mjs'
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ghost-target-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const root=path.join(dir,'site'),target='icon.svg',file=path.join(root,target)
 fs.mkdirSync(root);fs.writeFileSync(file,'<svg/>')
 const recipe={schema:1,index:2,concept:'shield',revision:randomUUID()}
 const {approval}=inspect(root,target,recipe)
 return {root,target,file,recipe,approval,backup:path.join(dir,'checkpoint.json')}
}
test('selection is not approval, stale bindings fail before checkpoint',t=>{
 const {root,target,file,recipe,approval,backup}=fixture(t)
 for(const patch of [{index:0},{concept:'search'},{revision:randomUUID()},{options:{weight:2}}]){
  assert.throws(()=>apply(root,target,{...recipe,...patch},approval,backup),/stale/)
 }
 assert.throws(()=>apply(root,target,recipe,undefined,backup),/stale/)
 assert.throws(()=>apply(fixture(t).root,target,recipe,approval,backup),/stale/)
 assert.throws(()=>apply(root,target,recipe,approval,path.join(root,'x')),/outside/)
 assert.throws(()=>inspect(root,'../icon.svg',recipe))
 fs.writeFileSync(file,'edited')
 assert.throws(()=>apply(root,target,recipe,approval,backup),/stale/)
 assert.equal(fs.existsSync(backup),false)
 assert.equal(fs.readFileSync(file,'utf8'),'edited')
})
test('atomic scoped apply, checkpoint integrity and undo protect subsequent edits',t=>{
 const {root,target,file,recipe,approval,backup}=fixture(t)
 const saved=inspect(root,target,recipe)
 assert.equal(apply(root,target,recipe,approval,backup).sha256,saved.after)
 assert.equal(fs.readFileSync(file,'utf8'),saved.svg)
 assert.throws(()=>undo(root,target,backup,'wrong'),/mismatch/)
 fs.writeFileSync(file,'edited')
 assert.throws(()=>undo(root,target,backup,approval),/changed/)
 assert.equal(fs.readFileSync(file,'utf8'),'edited')
 fs.writeFileSync(file,saved.svg)
 assert.equal(undo(root,target,backup,approval).state,'ROLLED_BACK')
 assert.equal(fs.readFileSync(file,'utf8'),'<svg/>')
})
test('failing validator rolls back only the chosen SVG, refuses symlink',t=>{
 const {root,target,file,recipe,approval,backup}=fixture(t)
 const other=path.join(root,'other.svg')
 fs.writeFileSync(other,'keep')
 assert.throws(()=>apply(root,target,recipe,approval,backup,()=>false),/ROLLED_BACK/)
 assert.equal(fs.readFileSync(file,'utf8'),'<svg/>')
 assert.equal(fs.readFileSync(other,'utf8'),'keep')
 fs.symlinkSync(file,path.join(root,'alias.svg'))
 assert.throws(()=>inspect(root,'alias.svg',recipe),/Symlink/)
})
