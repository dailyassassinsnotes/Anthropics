import test from 'node:test'
import assert from 'node:assert/strict'
import {runCodex,editorCommand} from './ghost-codex.mjs'
test('launches native Codex without any prompt, with process-scoped editor only',()=>{
 const previous=process.env.VISUAL
 const status=runCodex([],{platform:'win32',spawn:(command,args,opts)=>{
   assert.equal(command,'codex.exe');assert.deepEqual(args,[]);assert.equal(opts.shell,false);assert.equal(opts.stdio,'inherit')
   assert.equal(opts.env.VISUAL,editorCommand('win32'));assert.equal(opts.env.EDITOR,opts.env.VISUAL)
   assert.match(opts.env.VISUAL,/--codex-editor$/);return {status:0}
 }})
 assert.equal(status,0);assert.equal(process.env.VISUAL,previous)
})
test('does not accept a prompt, unknown flags or multiple arguments',()=>assert.throws(()=>runCodex(['one','two']),/Usage/))
