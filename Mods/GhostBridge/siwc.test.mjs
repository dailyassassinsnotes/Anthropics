import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign, createHash } from 'node:crypto'
import { createSIWC, completedResponse, validateIdentity } from './siwc.mjs'
import { improve } from './engine.mjs'
const { privateKey, publicKey }=generateKeyPairSync('rsa',{modulusLength:2048})
const key={...publicKey.export({format:'jwk'}),kid:'ghost-test',alg:'RS256',use:'sig'}
const issuer='https://auth.openai.com'
const clientId='oaiapp_test'
const scope='openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const redirect='http://127.0.0.1:4175/auth/callback'
const now=1_800_000_000_000
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
function jwt(nonce,overrides={}){
  const a=enc({alg:'RS256',kid:key.kid})+'.'+enc({iss:issuer,aud:clientId,sub:'test-user',exp:now/1000+600,nonce,...overrides})
  return a+'.'+sign('RSA-SHA256',Buffer.from(a),privateKey).toString('base64url')
}
function harness({granted=scope,identity={},catalog=true}={}){
  let clock=now, calls=[], attempt, saved=0
  const store={data:{hostId:'urn:uuid:00000000-0000-4000-8000-000000000000',accounts:[]},save(){saved++}}
  const fetcher=async(url,options={})=>{
    calls.push({url,options})
    if(url.endsWith('/.well-known/openid-configuration'))return Response.json({issuer,jwks_uri:issuer+'/jwks',revocation_endpoint:issuer+'/revoke'})
    if(url.endsWith('/jwks'))return Response.json({keys:[key]})
    if(url.endsWith('/oauth/token')){
      const form=new URLSearchParams(options.body)
      if(form.get('grant_type')==='refresh_token')return Response.json({access_token:'renewed',refresh_token:'renewed-refresh',token_type:'Bearer',expires_in:3600})
      assert.equal(form.get('client_id'),clientId);assert.equal(form.get('redirect_uri'),redirect)
      assert.equal(createHash('sha256').update(form.get('code_verifier')).digest('base64url'),attempt.get('code_challenge'))
      return Response.json({access_token:'test-access',refresh_token:'test-refresh',token_type:'Bearer',expires_in:3600,scope:granted,id_token:jwt(attempt.get('nonce'),identity)})
    }
    if(url.endsWith('/models'))return catalog?Response.json({models:[{slug:'test-model',display_name:'Test model',visibility:'list'},{slug:'hidden',visibility:'hidden'}]}):new Response('',{status:403})
    if(url.endsWith('/revoke'))return new Response(null,{status:200})
    throw Error('unexpected URL')
  }
  const auth=createSIWC({redirectUri:redirect,store,fetcher,clock:()=>clock})
  const begin=(index=null)=>{attempt=new URL(auth.start(index)).searchParams;return attempt}
  const callback=()=>new URLSearchParams({state:attempt.get('state'),code:'mock-code',client_id:clientId})
  return {auth,begin,callback,calls,store,get saved(){return saved},advance:ms=>clock+=ms,fetcher}
}
test('new registration validates state, PKCE, signed identity and model catalog; keeps tokens off disk',async()=>{
  const h=harness(),q=h.begin()
  assert.equal(q.get('client_id'),'dynamic_agent_client');assert.equal(q.get('agent_name_hint'),'Ghost Bridge')
  assert.equal(q.get('code_challenge_method'),'S256');assert.equal(q.get('redirect_uri'),redirect)
  const result=await h.auth.finish(h.callback())
  assert.equal(result.status,'connected');assert.deepEqual(result.models,[{id:'test-model',label:'Test model'}])
  assert.equal(h.saved,1);assert.deepEqual(Object.keys(h.store.data.accounts[0]).sort(),['clientId','label','subject'])
  assert.equal((await h.auth.credential('test-model')).key,'test-access')
  await assert.rejects(h.auth.credential('hidden'),/available model/)
  await assert.rejects(h.auth.finish(h.callback()),/Invalid or expired/)
  const signedOut=await h.auth.signOut()
  assert.equal(signedOut.status,'disconnected');assert.equal(h.store.data.accounts.length,1)
  assert.ok(h.calls.some(x=>x.url.endsWith('/revoke')))
  assert.equal(h.begin(0).get('client_id'),clientId)
})
test('wrong state, denied consent and mismatched signed identity do not activate inference',async()=>{
  const h=harness();h.begin();const bad=h.callback();bad.set('state','wrong')
  await assert.rejects(h.auth.finish(bad),/Invalid or expired/);assert.equal(h.calls.length,0)
  const denied=h.callback();denied.set('error','access_denied')
  await assert.rejects(h.auth.finish(denied),/declined/);assert.equal(h.saved,0)
  const noConsent=harness({granted:'openid profile email'});noConsent.begin()
  assert.equal((await noConsent.auth.finish(noConsent.callback())).status,'consent-required')
  await assert.rejects(noConsent.auth.credential('test-model'),/Connect ChatGPT/)
  assert.ok(!noConsent.calls.some(x=>x.url.endsWith('/models')))
  const wrong=harness({identity:{aud:'other-client'}});wrong.begin()
  await assert.rejects(wrong.auth.finish(wrong.callback()),/claims failed/);assert.equal(wrong.saved,0)
})
test('expired access token refresh is single flight; no repeated refresh on concurrent requests',async()=>{
  const h=harness();h.begin();await h.auth.finish(h.callback());h.advance(3_601_000)
  const result=await Promise.all([h.auth.credential('test-model'),h.auth.credential('test-model')])
  assert.ok(result.every(x=>x.key==='renewed'))
  assert.equal(h.calls.filter(x=>x.url.endsWith('/oauth/token')&&new URLSearchParams(x.options.body).get('grant_type')==='refresh_token').length,1)
})
test('signature and nonce verification reject forged or incorrect tokens',async()=>{
  const h=harness(),nonce='expected'
  await assert.rejects(validateIdentity(jwt('wrong'),{clientId,nonce},h.fetcher,now),/claims failed/)
  const parts=jwt(nonce).split('.');parts[1]=enc({iss:issuer,aud:clientId,sub:'forged',exp:now/1000+600,nonce})
  await assert.rejects(validateIdentity(parts.join('.'),{clientId,nonce},h.fetcher,now),/signature verification failed/)
})
const event=x=>'data: '+JSON.stringify(x)+'\r\n\r\n'
const final={type:'response.completed',response:{status:'completed',output:[]}}
test('stream requires completed event and ignores incomplete/error responses',async()=>{
  assert.equal(await completedResponse(new Response(event({type:'response.output_text.delta',delta:'hello'})+event(final))),'hello')
  await assert.rejects(completedResponse(new Response(event({type:'response.output_text.delta',delta:'partial'}))),/before completion/)
  await assert.rejects(completedResponse(new Response(event({type:'response.failed'}))),/failed or was incomplete/)
})
test('ChatGPT plan uses only public Responses API with streaming and explicit provider choice',async()=>{
  let calls=0
  const result=await improve({draft:'Make a website',primary:'chatgpt'}, {chatgpt:{key:'test',model:'test-model',stream:true}},async(url,request)=>{
    calls++;assert.equal(url,'https://api.openai.com/v1/responses')
    const body=JSON.parse(request.body)
    assert.equal(body.stream,true);assert.equal(body.store,false);assert.equal(body.tools,undefined)
    return new Response(event({type:'response.output_text.delta',delta:'<prompt>Build it</prompt><notes>Check tests</notes>'})+event(final))
  })
  assert.equal(result.prompt,'Build it');assert.equal(calls,1)
  await assert.rejects(improve({draft:'Hello',primary:'chatgpt',fallback:true},{},async()=>{throw Error('must not call')}),/explicit secondary/)
})
