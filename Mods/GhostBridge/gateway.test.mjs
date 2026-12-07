import test from 'node:test'
import assert from 'node:assert/strict'
import {createGateway} from './gateway.mjs'
const token='fixture-gateway-token-0123456789012345'
const env={GHOST_GATEWAY_ENABLED:'1',GHOST_GATEWAY_TOKEN:token,GHOST_POOL_KEY_A:'fixture-openai-key',GHOST_POOL_KEY_B:'fixture-anthropic-key',GHOST_GATEWAY_CONFIG:JSON.stringify({pools:[{id:'a',provider:'openai',keyEnv:'GHOST_POOL_KEY_A'},{id:'b',provider:'anthropic',keyEnv:'GHOST_POOL_KEY_B'}],aliases:[{id:'writer',pool:'a',model:'oa-model'},{id:'reviewer',pool:'b',model:'an-model'}]})}
test('gateway is opt-in and keeps keys out of policy metadata',()=>{
 assert.equal(createGateway({}).enabled,false)
 const g=createGateway(env)
 assert.equal(g.authorized({authorization:'Bearer '+token}),true)
 assert.equal(g.authorized({'x-api-key':token,origin:'http://127.0.0.1'}),false)
 assert.equal(g.authorized({authorization:'Bearer wrong'}),false)
 assert.ok(!JSON.stringify(g.describe()).includes('fixture-openai-key'))
})
test('translates both directions with explicit alias and no alternate credentials',async()=>{
 const calls=[]
 const g=createGateway(env,async(url,req)=>{calls.push({url,headers:req.headers,body:JSON.parse(req.body)});return url.includes('openai.com')?Response.json({choices:[{message:{content:'A'},finish_reason:'stop'}],usage:{prompt_tokens:4,completion_tokens:2}}):Response.json({content:[{type:'text',text:'B'}],stop_reason:'max_tokens',usage:{input_tokens:7,output_tokens:3}})})
 const messages=[{role:'user',content:'Hello'}]
 const a=await g.generate('anthropic',{model:'writer',messages,max_tokens:30,system:'Be concise'})
 assert.equal(a.content[0].text,'A');assert.equal(a.usage.input_tokens,4)
 assert.equal(calls[0].body.messages[0].role,'system')
 const b=await g.generate('openai',{model:'reviewer',messages,max_completion_tokens:30})
 assert.equal(b.choices[0].finish_reason,'length');assert.equal(b.usage.total_tokens,10)
 assert.equal(calls[1].headers['x-api-key'],env.GHOST_POOL_KEY_B)
 await assert.rejects(g.generate('openai',{model:'reviewer',messages,stream:true}),/Unsupported/)
 await assert.rejects(g.generate('openai',{model:'reviewer',messages,tools:[]}),/Unsupported/)
 assert.equal(calls.length,2)
 let attempts=0
 const failed=createGateway(env,async()=>{attempts++;return new Response('',{status:429})})
 await assert.rejects(failed.generate('openai',{model:'writer',messages}),e=>e.status===429)
 assert.equal(attempts,1)
})
