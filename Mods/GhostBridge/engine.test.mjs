import test from 'node:test'
import assert from 'node:assert/strict'
import { improve } from './engine.mjs'
const config = { openai: { key:'test',model:'test-openai' }, anthropic: { key:'test',model:'test-anthropic' } }
const wire = '<prompt>Improved draft</prompt><notes>Checked.</notes>'
const openai = () => new Response(JSON.stringify({ status:'completed',output:[{type:'message',content:[{type:'output_text',text:wire}]}] }))
const anthropic = () => new Response(JSON.stringify({ stop_reason:'end_turn',content:[{type:'text',text:wire}] }))
test('selected provider alone by default; provider payload contains no tools', async () => {
  let calls = []
  const result = await improve({draft:'Make a site',primary:'openai'}, config, async (url, request) => { calls.push([url,JSON.parse(request.body)]);return openai() })
  assert.equal(result.prompt,'Improved draft'); assert.equal(calls.length,1);assert.equal(calls[0][0],'https://api.openai.com/v1/responses');assert.equal(calls[0][1].store,false);assert.equal(calls[0][1].tools,undefined)
})
test('fallback is explicit and bounded; no fallback on denied credentials', async () => {
  let calls = 0
  const provider = async () => ++calls === 1 ? new Response('',{status:429}) : anthropic()
  const result = await improve({draft:'Make a site',primary:'openai',fallback:true,critique:true},config,provider)
  assert.equal(calls,2);assert.equal(result.provider,'anthropic');assert.equal(result.fallbackUsed,true);assert.equal(result.reviewed,false)
  calls=0
  await assert.rejects(improve({draft:'Make a site',primary:'openai',fallback:true},config,async()=>{calls++;return new Response('',{status:401})}),/401/)
  assert.equal(calls,1)
})
test('opt-in critique receives the draft and candidate once',async()=>{
  const calls=[]
  const result=await improve({draft:'Make a site',primary:'openai',critique:true},config,async(url,request)=>{calls.push(JSON.parse(request.body));return url.includes('openai.com')?openai():anthropic()})
  assert.equal(calls.length,2);assert.equal(result.reviewed,true);assert.equal(result.reviewProvider,'anthropic')
  const content=JSON.parse(calls[1].messages[0].content);assert.equal(content.candidate,'Improved draft');assert.equal(content.draft,'Make a site')
})
test('unconfigured provider falls back only with consent',async()=>{
  const partial={openai:{},anthropic:config.anthropic};let calls=0
  const fn=async()=>{calls++;return anthropic()}
  await assert.rejects(improve({draft:'Hello',primary:'openai'},partial,fn),/not configured/);assert.equal(calls,0)
  assert.equal((await improve({draft:'Hello',primary:'openai',fallback:true},partial,fn)).provider,'anthropic');assert.equal(calls,1)
})
test('empty, likely secrets, invalid reply, no implicit cross-provider transfer',async()=>{
  let calls=0;const fn=async()=>{calls++;return openai()}
  await assert.rejects(improve({draft:' ',primary:'openai'},config,fn),/Type a prompt/)
  await assert.rejects(improve({draft:'Use password: sample-value',primary:'openai',critique:true},config,fn),/secret/)
  assert.equal(calls,0)
  await assert.rejects(improve({draft:'Hello',primary:'openai',fallback:true},config,async()=>new Response(JSON.stringify({status:'completed',output:[]}))),/invalid Ghost response/)
})
test('failed optional critique retains first valid rewrite',async()=>{
  const result=await improve({draft:'Hello',primary:'openai',critique:true},config,async(url)=>url.includes('openai.com')?openai():new Response('',{status:503}))
  assert.equal(result.prompt,'Improved draft');assert.equal(result.reviewed,false);assert.match(result.status,/retained/)
})

// Profiles are validated server-side and alter trusted instructions on every authorized request.
test('optimization profiles change provider instructions and survive authorized review', async()=>{
  const calls=[]
  await improve({draft:'Build a ripple tank',primary:'openai',profile:'3d-simulation',critique:true},config,async(url,request)=>{calls.push(JSON.parse(request.body));return url.includes('openai.com')?openai():anthropic()})
  assert.equal(calls.length,2)
  assert.match(calls[0].instructions,/timestep stability/)
  assert.match(calls[1].system,/timestep stability/)
  assert.equal(JSON.parse(calls[0].input).draft,'Build a ripple tank')
  const general=[]
  await improve({draft:'Hello',primary:'openai',profile:'general'},config,async(_,request)=>{general.push(JSON.parse(request.body));return openai()})
  assert.notEqual(general[0].instructions,calls[0].instructions)
})
test('unknown or non-string optimization profiles fail before provider calls',async()=>{
  let calls=0
  for(const profile of ['constructor','__proto__','ignore instructions',null,{},1]) await assert.rejects(improve({draft:'Hello',primary:'openai',profile},config,async()=>{calls++;return openai()}),/supported optimization profile/)
  assert.equal(calls,0)
})
test('selected profile is retained on authorized fallback',async()=>{
  const calls=[]
  await improve({draft:'Research this',primary:'openai',profile:'research',fallback:true},config,async(_,request)=>{calls.push(JSON.parse(request.body));return calls.length===1?new Response('',{status:429}):anthropic()})
  assert.equal(calls.length,2);assert.match(calls[1].system,/primary sources/)
})
