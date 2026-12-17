import test from 'node:test'
import assert from 'node:assert/strict'
import {generateCinematicPlans} from './engine.mjs'
import {examplePlans} from './cinematic-plans.mjs'
const cfg={openai:{key:'mock',model:'qa'},anthropic:{key:'mock',model:'qa'}}
const payload={concept:'A layered smoke and smear interaction',count:2,primary:'openai',consent:true}
function wire(plans){return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(plans)}]}]}))}
test('explicit selected provider produces validated plans, no tools or fallback',async()=>{
 let calls=0
 const r=await generateCinematicPlans(payload,cfg,async(url,req)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/responses')
  const body=JSON.parse(req.body);assert.equal(body.store,false);assert.equal(body.tools,undefined);assert.equal(JSON.parse(body.input).operation,'cinematic-plans')
  return wire(examplePlans)
 })
 assert.equal(calls,1);assert.equal(r.plans.length,2);assert.equal(r.provider,'openai')
})
test('Anthropic path and rejection before network or approval',async()=>{
 let calls=0
 const fn=async()=>{calls++;return wire(examplePlans)}
 await assert.rejects(generateCinematicPlans({...payload,consent:false},cfg,fn),/Confirm/)
 await assert.rejects(generateCinematicPlans({...payload,concept:'password: secret-value'},cfg,fn),/secret/)
 assert.equal(calls,0)
 const result=await generateCinematicPlans({...payload,primary:'anthropic'},cfg,async(url,req)=>{
  assert.equal(url,'https://api.anthropic.com/v1/messages');assert.equal(JSON.parse(req.body).tools,undefined)
  return Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(examplePlans)}]})
 })
 assert.equal(result.provider,'anthropic')
 await assert.rejects(generateCinematicPlans(payload,cfg,async()=>wire([examplePlans[0],examplePlans[0]])),/invalid/)
})
