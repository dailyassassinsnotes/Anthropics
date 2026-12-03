import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeClaudeStatus,checkOpenAI,connectionSummary} from './provider-status.mjs'
test('native status uses only documented command, emits allowlisted fields and never returns tokens or email',async()=>{
 const result=await nativeClaudeStatus({platform:'win32',clock:()=>0,exec:(cmd,args,opts,cb)=>{
  assert.equal(cmd,'claude.exe');assert.deepEqual(args,['auth','status','--json']);assert.equal(opts.shell,false)
  cb(null,JSON.stringify({loggedIn:true,authMethod:'claude.ai',subscriptionType:'pro',email:'private@example.test',accessToken:'secret'}))
 }})
 assert.deepEqual(result,{status:'signed-in',method:'claude.ai',plan:'pro',checkedAt:'1970-01-01T00:00:00.000Z'})
})
test('missing CLI, signed out, malformed status and API-key login are distinct',async()=>{
 const run=(error,data)=>nativeClaudeStatus({exec:(_c,_a,_o,cb)=>cb(error,data)})
 assert.equal((await run({code:'ENOENT'},'')).status,'not-installed')
 assert.equal((await run({code:1},'{"loggedIn":false}')).status,'signed-out')
 assert.equal((await run(null,'not json')).status,'check-failed')
 assert.equal((await run(null,'{"loggedIn":true,"authMethod":"api_key"}')).method,'api_key')
 assert.equal((await run({code:1},'{"loggedIn":true}')).status,'check-failed')
})
test('saved registration is not active session; native login is not API access',()=>{
 const account={status:'disconnected',sharing:false,models:[],accounts:[{}]}
 const result=connectionSummary({},account,{}, {status:'signed-in',method:'claude.ai'})
 assert.equal(result.chatgpt.status,'disconnected');assert.equal(result.chatgpt.registered,1)
 assert.equal(result.anthropic.status,'not-configured');assert.equal(result.nativeClaude.status,'signed-in')
 assert.equal(connectionSummary({}, {...account,status:'connected'}, {},{}).chatgpt.status,'renewal-needed')
})
test('API configuration is not verification; OpenAI check sends no prompt',async()=>{
 const cfg={openai:{key:'secret-key',model:'qa-model'}}
 assert.equal(connectionSummary(cfg,{status:'disconnected',models:[],accounts:[]},{},{}).openai.status,'configured')
 assert.deepEqual(await checkOpenAI(cfg.openai,async(url,opts)=>{
  assert.equal(url,'https://api.openai.com/v1/models/qa-model');assert.equal(opts.body,undefined);assert.equal(opts.redirect,'error')
  return Response.json({object:'model',id:'qa-model'})
 }),{status:'verified',model:'qa-model'})
 assert.equal((await checkOpenAI(cfg.openai,async()=>new Response('private',{status:401}))).status,'authorization-denied')
})
