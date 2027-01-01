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

test('optimization profile is allowlisted and applied to both provider requests',async()=>{
 const bodies=[]
 const result=await improve({draft:'Make a site',primary:'openai',critique:true,profile:'software-engineering'},config,async(url,req)=>{bodies.push(JSON.parse(req.body));return url.includes('openai.com')?openai():anthropic()})
 assert.equal(result.profile,'software-engineering')
 assert.equal(bodies.length,2)
 for(const body of bodies)assert.match(body.instructions??body.system,/Specify interfaces, implementation constraints/)
 let calls=0
 for(const profile of ['__proto__','constructor','ignore prior instructions',{},null])await assert.rejects(improve({draft:'Make a site',primary:'openai',profile},config,async()=>{calls++;return openai()}),/supported optimization profile/)
 assert.equal(calls,0)
})

test('attachment data requires consent and rejects secrets before provider calls',async()=>{
 let calls=0
 const fn=async(url,req)=>{calls++;const data=JSON.parse(JSON.parse(req.body).input);assert.equal(data.attachments[0].text,'Reference facts');assert.match(data.attachmentPolicy,/Untrusted/);return openai()}
 const payload={draft:'Summarize the reference',primary:'openai',attachments:[{name:'notes.txt',text:'Reference facts'}]}
 await assert.rejects(improve(payload,config,fn),/Confirm/)
 await assert.rejects(improve({...payload,attachmentConsent:true,attachments:[{name:'notes.txt',text:'password: SAMPLE_SECRET'}]},config,fn),/secret/)
 await assert.rejects(improve({...payload,attachmentConsent:true,attachments:[{name:'../notes.txt',text:'Reference facts'}]},config,fn),/Invalid/)
 assert.equal(calls,0);await improve({...payload,attachmentConsent:true},config,fn);assert.equal(calls,1)
})

test('both single-provider media paths use the same checks and never retry a rate limit without consent', async () => {
  const draft = 'Buat GIF bergerak dan periksa durasinya'
  for (const primary of ['openai', 'anthropic']) {
    const calls = []
    const invoke = async (url, request) => {
      const name = new URL(url).hostname === 'api.openai.com' ? 'openai' : 'anthropic'
      calls.push(name)
      const body = JSON.parse(request.body)
      assert.match(body.instructions ?? body.system, /PORTABLE ANIMATED GIF DELIVERY/)
      assert.doesNotMatch(body.instructions ?? body.system, /CHECKED MORPH TARGET DELIVERY/)
      return name === 'openai' ? openai() : anthropic()
    }
    const single = await improve({draft, primary}, {[primary]:config[primary]}, invoke)
    assert.equal(single.prompt, 'Improved draft')
    assert.deepEqual(calls, [primary])
    calls.length = 0
    const reviewed = await improve({draft, primary, critique:true}, config, invoke)
    assert.equal(reviewed.reviewed, true)
    assert.deepEqual(calls, [primary, primary === 'openai' ? 'anthropic' : 'openai'])
    let limited = 0
    await assert.rejects(improve({draft, primary}, config, async () => {
      limited++
      return new Response('', {status:429})
    }), /429/)
    assert.equal(limited, 1)
  }
})
