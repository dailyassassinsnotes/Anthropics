import { randomBytes,createHash,timingSafeEqual } from 'node:crypto'
import { readFileSync,readdirSync } from 'node:fs'
const hash=value=>createHash('sha256').update(value).digest()
const validProvider=value=>['openai','anthropic','chatgpt'].includes(value)?value:'unknown'
export function managementGate(key,clock=Date.now){
 if(key!==undefined&&key!==''&&(typeof key!=='string'||key.length<16||key.length>1024))throw Error('GHOST_MANAGEMENT_KEY must contain 16–1024 characters.')
 const required=Boolean(key),expected=required?hash(key):null
 let session=null,expires=0,failures=0,blockedUntil=0
 const cookieName='ghost_management_'+randomBytes(8).toString('hex')
 const cookie=value=>cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?28800:0)
 function authorized(req){
  if(!required)return true
  const value=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)
  return Boolean(session&&clock()<expires&&typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&timingSafeEqual(Buffer.from(value),Buffer.from(session)))
 }
 function unlock(value){
  if(!required)return {status:'unlocked'}
  if(clock()<blockedUntil)return {status:'rate-limited'}
  if(typeof value!=='string'||value.length>1024||!timingSafeEqual(hash(value),expected)){
   if(++failures>=5){blockedUntil=clock()+60000;failures=0}
   return {status:'denied'}
  }
  failures=0;blockedUntil=0;session=randomBytes(32).toString('hex');expires=clock()+28800000
  return {status:'unlocked',cookie:cookie(session)}
 }
 function lock(){session=null;expires=0;return cookie('')}
 return {required,authorized,unlock,lock}
}
export function createActivity(clock=Date.now){
 let total=0,success=0,failed=0,reviewed=0,fallback=0,events=[]
 const startedAt=new Date(clock()).toISOString()
 return {
  record({primary,result,started}){
   total++;if(result){success++;if(result.reviewed)reviewed++;if(result.fallbackUsed)fallback++}else failed++
   events.push({id:total,time:new Date(clock()).toISOString(),provider:validProvider(result?.provider??primary),outcome:result?'success':'failure',reviewed:Boolean(result?.reviewed),fallback:Boolean(result?.fallbackUsed),durationMs:Math.max(0,clock()-started)})
   if(events.length>200)events.shift()
  },
  snapshot(){return {startedAt,total,success,failed,reviewed,fallback,events:events.slice().reverse()}},
  clear(){total=success=failed=reviewed=fallback=0;events=[]}
 }
}
export function updateApi(config,checks,payload){
 const {provider,key,model,remove}=payload
 if(!['openai','anthropic'].includes(provider))throw Error('Choose an official API provider.')
 if(remove===true){config[provider]={};delete checks[provider];return}
 if(remove!==undefined&&remove!==false)throw Error('Invalid action.')
 if(typeof model!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(model))throw Error('Enter a valid model identifier.')
 if(key!==undefined&&(typeof key!=='string'||key.length>4096||/\s/.test(key)))throw Error('Enter a valid API key without whitespace.')
 const next=key||config[provider]?.key
 if(typeof next!=='string'||!next)throw Error('An API key is required.')
 config[provider]={key:next,model};delete checks[provider]
}
export function bundleInfo(){
 const root=new URL('../GhostCodex/',import.meta.url)
 const manifest=JSON.parse(readFileSync(new URL('.codex-plugin/plugin.json',root),'utf8'))
 const claude=JSON.parse(readFileSync(new URL('../GhostPrompts/.claude-plugin/plugin.json',import.meta.url),'utf8'))
 const skills=readdirSync(new URL('skills/',root),{withFileTypes:true}).filter(x=>x.isDirectory()&&/^ghost(?:-[a-z0-9-]+)?$/.test(x.name)).map(x=>x.name).sort()
 return {version:manifest.version,claudeVersion:claude.version,skills}
}
