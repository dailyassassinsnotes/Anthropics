// Original Ghost implementation of the documented local OSS SIWC flow.
// Only registration metadata survives restart; bearer credentials stay in memory.
import { createHash, createPublicKey, randomBytes, randomUUID, timingSafeEqual, verify } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
const ISSUER = 'https://auth.openai.com'
const RESOURCE = 'https://api.openai.com/v1'
const SCOPES = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const DIRECT = 'chatgpt.tokens.use.direct'
const b64 = () => randomBytes(32).toString('base64url')
const equal = (a,b) => typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a),Buffer.from(b))
const validClient = x => typeof x === 'string' && /^oaiapp_[A-Za-z0-9_-]{1,250}$/.test(x)
const grant = x => typeof x === 'string' && x.split(/\s+/).includes(DIRECT) && x.split(/\s+/).includes('resource.invoke')
const fail = message => { throw new Error(message) }
const endpoint = path => ISSUER + path
const metadataPath = () => join(homedir(), '.ghost-bridge', 'registration.json')
export function registrationStore(path = metadataPath()) {
  let data
  try { data = JSON.parse(readFileSync(path, 'utf8')) }
  catch (e) { if (e.code !== 'ENOENT') throw new Error('Cannot read Ghost registration metadata.'); data = { hostId: 'urn:uuid:' + randomUUID(), accounts: [] } }
  if (!/^urn:uuid:[0-9a-f-]{36}$/i.test(data.hostId) || !Array.isArray(data.accounts) || data.accounts.some(a => !validClient(a.clientId) || typeof a.subject !== 'string')) fail('Invalid Ghost registration metadata.')
  const save = () => {
    mkdirSync(dirname(path), { recursive:true, mode:0o700 })
    const tmp = path + '.' + randomUUID()
    writeFileSync(tmp, JSON.stringify(data), {mode:0o600, flag:'wx'})
    renameSync(tmp,path)
  }
  save()
  return { data, save }
}
async function json(fetcher,url,options={}) {
  const r = await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(25_000)})
  if (!r.ok) fail('OpenAI authorization request failed (HTTP ' + r.status + ').')
  return r.json()
}
async function discovery(fetcher) {
  const d = await json(fetcher,endpoint('/.well-known/openid-configuration'))
  if (d.issuer !== ISSUER) fail('Unexpected OpenAI issuer.')
  for (const name of ['jwks_uri','revocation_endpoint']) {
    const u = new URL(d[name])
    if (u.origin !== ISSUER || u.username || u.password) fail('Unexpected OpenAI discovery endpoint.')
  }
  return d
}
export async function validateIdentity(token, {clientId, nonce}, fetcher=fetch, now=Date.now()) {
  if (typeof token !== 'string' || token.length > 65536) fail('Missing or invalid identity token.')
  const parts=token.split('.')
  if(parts.length!==3) fail('Invalid identity token.')
  const header=JSON.parse(Buffer.from(parts[0],'base64url'))
  const claims=JSON.parse(Buffer.from(parts[1],'base64url'))
  if(header.alg!=='RS256' || typeof header.kid!=='string') fail('Unsupported identity signature.')
  const d=await discovery(fetcher)
  const keys=await json(fetcher,d.jwks_uri)
  const key=keys.keys?.find(k=>k.kid===header.kid && k.kty==='RSA' && (!k.alg || k.alg==='RS256') && (!k.use || k.use==='sig'))
  if(!key || !verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),createPublicKey({key,format:'jwk'}),Buffer.from(parts[2],'base64url'))) fail('Identity signature verification failed.')
  const audience=Array.isArray(claims.aud)?claims.aud:[claims.aud]
  if(claims.iss!==ISSUER || !audience.includes(clientId) || (audience.length>1 && claims.azp!==clientId) || (claims.azp && claims.azp!==clientId) || !Number.isFinite(claims.exp) || claims.exp*1000<=now || (claims.nbf!==undefined && (!Number.isFinite(claims.nbf)||claims.nbf*1000>now+60_000)) || !equal(claims.nonce,nonce) || typeof claims.sub!=='string' || !claims.sub) fail('Identity claims failed verification.')
  return {subject:claims.sub,email:typeof claims.email==='string'?claims.email:''}
}
export function createSIWC({redirectUri,store,fetcher=fetch,clock=Date.now}) {
  const callback=new URL(redirectUri)
  if(callback.protocol!=='http:' || callback.hostname!=='127.0.0.1' || callback.pathname!=='/auth/callback' || callback.search || callback.hash) fail('Invalid local OAuth callback.')
  let pending=null, session=null, models=[], status='disconnected', generation=0, refresh=null
  const accounts=()=>store.data.accounts.map((a,i)=>({id:i,label:a.label||'Saved account '+(i+1)}))
  const info=()=>{
    if(pending && pending.expires<clock()){pending=null;status=session?'connected':'expired'}
    return {status,accounts:accounts(),active:session?.index??null,label:session?.label??null,models:models.map(x=>({...x})),sharing:Boolean(session?.sharing && session.expiresAt>clock())}
  }
  const tokenRequest=values=>json(fetcher,endpoint('/api/accounts/oauth/token'),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(values)})
  const accessFields=(t,previousScope)=> {
    const scope=t.scope??previousScope
    if(typeof t.access_token!=='string'||!t.access_token||String(t.token_type).toLowerCase()!=='bearer'||!Number.isFinite(t.expires_in)||t.expires_in<=0) fail('Invalid OpenAI token response.')
    return {access:t.access_token,renew:typeof t.refresh_token==='string'?t.refresh_token:null,scope,sharing:grant(scope),expiresAt:clock()+t.expires_in*1000}
  }
  async function listModels(access) {
    const data=await json(fetcher,RESOURCE+'/models',{headers:{Authorization:'Bearer '+access,'User-Agent':'GhostBridge/3.0'}})
    return (Array.isArray(data.models)?data.models:[]).filter(x=>x.visibility==='list' && typeof x.slug==='string' && typeof x.display_name==='string').map(x=>({id:x.slug,label:x.display_name}))
  }
  function start(index=null) {
    if(status==='exchanging'||refresh) fail('Another authorization operation is in progress.')
    if(session) fail('Sign out before selecting another account.')
    if(index!==null && (!Number.isInteger(index)||!store.data.accounts[index])) fail('Unknown saved account.')
    const saved=index===null?null:store.data.accounts[index]
    const state=b64(),nonce=b64(),verifier=b64()
    pending={state,nonce,verifier,index,saved,expires:clock()+300_000,generation:++generation}
    status='pending'
    const q=new URLSearchParams({client_id:saved?.clientId??'dynamic_agent_client',ext_agent_host_id:store.data.hostId,response_type:'code',redirect_uri:redirectUri,scope:SCOPES,resource:RESOURCE,state,nonce,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')})
    if(!saved) q.set('agent_name_hint','Ghost Bridge')
    return endpoint('/api/accounts/authorize')+'?'+q
  }
  async function finish(params) {
    const a=pending
    if(!a || a.expires<clock() || params.getAll('state').length!==1 || !equal(params.get('state'),a.state)) fail('Invalid or expired authorization callback.')
    pending=null
    if(params.has('error')) { status=session?'connected':'declined'; fail('Authorization declined.') }
    status='exchanging'
    try {
      if(params.getAll('code').length!==1 || params.getAll('client_id').length>1) fail('Invalid authorization callback.')
      const code=params.get('code'), clientId=params.get('client_id')??a.saved?.clientId
      if(!code || !validClient(clientId) || (a.saved && clientId!==a.saved.clientId)) fail('Invalid issued client registration.')
      const t=await tokenRequest({grant_type:'authorization_code',client_id:clientId,code,code_verifier:a.verifier,redirect_uri:redirectUri,resource:RESOURCE})
      const identity=await validateIdentity(t.id_token,{clientId,nonce:a.nonce},fetcher,clock())
      if(a.saved && identity.subject!==a.saved.subject) fail('Returned account differs from saved account.')
      const credentials=accessFields(t)
      let catalog=[]
      if(credentials.sharing) {
        try { catalog=await listModels(credentials.access) } catch { catalog=[] }
      }
      if(a.generation!==generation) fail('Authorization was cancelled.')
      const index=a.index??store.data.accounts.length
      const label=identity.email||'ChatGPT account '+(index+1)
      const previous=store.data.accounts[index]
      store.data.accounts[index]={clientId,subject:identity.subject,label}
      try {store.save()} catch(e){if(previous)store.data.accounts[index]=previous;else store.data.accounts.pop();throw e}
      session={...credentials,index,clientId,label}
      models=catalog
      status=credentials.sharing?(catalog.length?'connected':'catalog-unavailable'):'consent-required'
      return info()
    } catch(e) { status=session?'connected':'error'; throw e }
  }
  async function credential(model) {
    if(!session?.sharing || !models.some(x=>x.id===model)) fail('Connect ChatGPT and select an available model.')
    if(session.expiresAt<=clock()) {
      if(!session.renew) fail('ChatGPT session expired. Sign in again.')
      if(!refresh) {
        const original=session, version=generation
        refresh=(async()=>{
          try {
            const t=await tokenRequest({grant_type:'refresh_token',client_id:original.clientId,refresh_token:original.renew,resource:RESOURCE})
            const next=accessFields(t,original.scope)
            if(!next.renew || !next.sharing || generation!==version) fail('ChatGPT plan permission or renewal was lost.')
            session={...original,...next}
          } catch { session=null;models=[];status='expired';fail('ChatGPT renewal failed. Sign in again.') }
        })().finally(()=>{refresh=null})
      }
      await refresh
    }
    return {key:session.access,model,stream:true}
  }
  async function signOut() {
    if(refresh||status==='exchanging') fail('Wait for the authorization operation to finish.')
    ++generation;pending=null
    const old=session;session=null;models=[];status='disconnected'
    if(old?.renew) {
      try {
        const d=await discovery(fetcher)
        const r=await fetcher(d.revocation_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:old.renew,token_type_hint:'refresh_token',client_id:old.clientId}),redirect:'error',signal:AbortSignal.timeout(25_000)})
        if(!r.ok) fail('Revocation failed.')
      } catch { status='revocation-unconfirmed' }
    }
    return info()
  }
  return {start,finish,info,credential,signOut}
}

// A stream without a successful terminal event is never accepted.
export async function completedResponse(response) {
  if(!response.body) fail('No ChatGPT response stream.')
  const reader=response.body.getReader(), decoder=new TextDecoder()
  let buffer='',output='',complete=false,total=0
  const event=chunk=>{
    const lines=chunk.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart())
    if(!lines.length)return
    const data=lines.join('\n')
    if(data==='[DONE]')return
    const e=JSON.parse(data)
    if(['response.failed','response.incomplete','error'].includes(e.type)) fail('ChatGPT plan response failed or was incomplete. Check usage or reconnect.')
    if(e.type==='response.output_text.delta' && typeof e.delta==='string')output+=e.delta
    if(e.type==='response.completed'){
      if(e.response?.status!=='completed') fail('ChatGPT response did not complete.')
      const final=(e.response.output??[]).flatMap(x=>x.type==='message'?x.content??[]:[]).filter(x=>x.type==='output_text').map(x=>x.text).join('')
      if(final)output=final
      complete=true
    }
  }
  try {
    while(true){
      const {value,done}=await reader.read()
      if(done)break
      total+=value.byteLength
      if(total>8_000_000)fail('ChatGPT response exceeded local limit.')
      buffer+=decoder.decode(value,{stream:true})
      let m
      while((m=/\r?\n\r?\n/.exec(buffer))){event(buffer.slice(0,m.index));buffer=buffer.slice(m.index+m[0].length)}
    }
    buffer+=decoder.decode()
    if(buffer.trim())event(buffer)
    if(!complete)fail('ChatGPT stream ended before completion.')
    return output
  } finally {await reader.cancel().catch(()=>{});reader.releaseLock()}
}
