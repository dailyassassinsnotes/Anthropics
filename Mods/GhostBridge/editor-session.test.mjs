import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createEditorSession} from './editor-session.mjs'
const withFile=fn=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ghost-draft-'));const file=path.join(dir,'draft.md');fs.writeFileSync(file,'Draft\n中文 日本語');try{fn(file,dir)}finally{fs.rmSync(dir,{recursive:true,force:true})}}
test('only explicit save writes the supplied draft, preserving Unicode; cancellation never writes',()=>withFile(file=>{
 const a=createEditorSession(file);assert.equal(a.read(),'Draft\n中文 日本語');a.cancel();assert.equal(fs.readFileSync(file,'utf8'),'Draft\n中文 日本語')
 assert.throws(()=>a.save('changed'),/Invalid/)
 const b=createEditorSession(file);b.save('Better\n日本語');assert.equal(fs.readFileSync(file,'utf8'),'Better\n日本語');assert.throws(()=>b.save('again'),/Invalid/)
}))
test('rejects a changed draft and oversized or non-string text',()=>withFile(file=>{
 const a=createEditorSession(file);assert.throws(()=>a.save({}),/Invalid/);assert.throws(()=>a.save('x'.repeat(60001)),/Invalid/)
 fs.writeFileSync(file,'external change');assert.throws(()=>a.save('overwritten'),/changed outside/);assert.equal(fs.readFileSync(file,'utf8'),'external change')
}))
test('rejects directories and hard links; symbolic links on Unix',()=>withFile((file,dir)=>{
 assert.throws(()=>createEditorSession(dir),/regular/)
 const link=path.join(dir,'link.md');fs.linkSync(file,link);assert.throws(()=>createEditorSession(file),/regular/);fs.unlinkSync(link)
 if(process.platform!=='win32'){fs.symlinkSync(file,link);assert.throws(()=>createEditorSession(link),/regular/)}
}))
