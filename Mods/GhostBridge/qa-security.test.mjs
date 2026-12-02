import test from 'node:test'
import assert from 'node:assert/strict'
import {improve} from './engine.mjs'
const cfg={openai:{key:'qa-secret-key-123',model:'fake'},anthropic:{key:'qa-second-key-456',model:'fake'}}
const result=(prompt,notes)=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'<prompt>'+prompt+'</prompt><notes>'+notes+'</notes>'}]}]})
test('configured key echoed in notes never reaches browser or a reviewer',async()=>{
 let count=0
 await assert.rejects(improve({draft:'Build a site',primary:'openai',critique:true},cfg,async()=>{count++;return result('rewrite','qa-secret-key-123')}),/secret/)
 assert.equal(count,1)
})
test('configured key in draft is rejected even if it has no recognizable prefix',async()=>{
 await assert.rejects(improve({draft:'Use qa-secret-key-123',primary:'openai'},cfg,async()=>{throw Error('must not call')}),/secret/)
})
test('unsafe second-provider output cannot replace safe first candidate',async()=>{
 let calls=0
 const out=await improve({draft:'Build a site',primary:'openai',secondary:'anthropic',critique:true},cfg,async()=>{
   if(++calls===1)return result('safe rewrite','ok')
   return Response.json({stop_reason:'end_turn',content:[{type:'text',text:'<prompt>qa-second-key-456</prompt><notes>bad</notes>'}]})
 })
 assert.equal(out.prompt,'safe rewrite');assert.equal(out.reviewed,false);assert.equal(calls,2)
})
