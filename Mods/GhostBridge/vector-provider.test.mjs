import test from 'node:test'
import assert from 'node:assert/strict'
import {generateVectorPlans} from './engine.mjs'
import {compilePlans} from './style-contract.mjs'
const p={concept:'Tidal orbit recorder',primary:'openai',count:2,consent:true,style:{opticalSize:'small'}}
const plans=[[{type:'ellipse',cx:12,cy:12,rx:9,ry:4}],[{type:'cubic',points:[[3,13],[8,3],[16,21],[21,13]]}]]
const cfg={openai:{key:'fixture',model:'demo'},anthropic:{key:'mock',model:'test'}}
for(const primary of Object.keys(cfg))test('novel concept / '+primary+' only, same editable geometry',async()=>{
 let calls=0
 const result=await generateVectorPlans({...p,primary},cfg,async(url,req)=>{
  calls++
  assert.equal(url,primary==='openai'?'https://api.openai.com/v1/responses':'https://api.anthropic.com/v1/messages')
  const body=JSON.parse(req.body),data=JSON.parse(body.input??body.messages[0].content)
  assert.equal(data.concept,p.concept)
  assert.equal(body.tools,undefined)
  const text=JSON.stringify(plans)
  return Response.json(primary==='openai'?{status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]}:{stop_reason:'end_turn',content:[{type:'text',text}]})
 })
 assert.equal(calls,1)
 const items=compilePlans(p.concept,result.plans,p.style)
 assert.match(items[0].svg,/<ellipse/);assert.match(items[1].svg,/ C8,3/)
})
test('refuse unconfirmed, unsafe, repeated or clipped geometry, no automatic retries',async()=>{
 let calls=0
 const fail=async()=>{calls++;return new Response('',{status:429})}
 for(const bad of [{consent:false},{concept:'password: example'},{style:{fill:'url(x)'}},{fallback:true}]){
  await assert.rejects(generateVectorPlans({...p,...bad},cfg,fail))
 }
 assert.equal(calls,0)
 await assert.rejects(generateVectorPlans(p,cfg,fail),/429/)
 assert.equal(calls,1)
 for(const x of [{...plans[0][0],rx:11},{...plans[1][0],onclick:'x'},{...plans[1][0],points:[[3,4],[25,4],[5,6],[8,9]]},plans[0][0]]){
  await assert.rejects(generateVectorPlans(p,cfg,async()=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify([plans[0],[x]])}]}]})),/unsafe/)
 }
})
