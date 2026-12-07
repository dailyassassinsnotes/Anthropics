import {createHash,timingSafeEqual,randomUUID} from 'node:crypto'
const id=/^[a-z][a-z0-9_-]{0,63}$/
const model=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/
const integer=x=>Number.isSafeInteger(x)&&x>=0
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
const only=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k))
const hash=s=>createHash('sha256').update(s).digest()
const error=(status,message)=>{const e=new Error(message);e.status=status;return e}
export function createGateway(env,fetcher=fetch){
 if(env.GHOST_GATEWAY_ENABLED!=='1')return {enabled:false,describe:()=>({enabled:false,pools:[],aliases:[]}),authorized:()=>false}
 const token=env.GHOST_GATEWAY_TOKEN
 if(typeof token!=='string'||token.length<32||token.length>512||/\s/.test(token))throw Error('Gateway requires a separate token of 32–512 characters.')
 let config
 try{config=JSON.parse(env.GHOST_GATEWAY_CONFIG||'{}')}catch{throw Error('Invalid gateway configuration JSON.')}
 if(!only(config,['pools','aliases'])||!Array.isArray(config.pools)||!Array.isArray(config.aliases)||config.pools.length<1||config.pools.length>20||config.aliases.length<1||config.aliases.length>50)throw Error('Invalid gateway pools or aliases.')
 const pools=new Map(),aliases=new Map()
 for(const p of config.pools){
  if(!only(p,['id','provider','keyEnv'])||!id.test(p.id)||!['openai','anthropic'].includes(p.provider)||typeof p.keyEnv!=='string'||!/^GHOST_POOL_KEY_[A-Z0-9_]{1,64}$/.test(p.keyEnv)||pools.has(p.id))throw Error('Invalid gateway pool.')
  const key=env[p.keyEnv]
  if(typeof key!=='string'||!key||key.length>4096||/\s/.test(key)||key===token)throw Error('Gateway pool credential unavailable.')
  pools.set(p.id,{id:p.id,provider:p.provider,key})
 }
 for(const a of config.aliases){
  if(!only(a,['id','pool','model'])||!id.test(a.id)||!pools.has(a.pool)||typeof a.model!=='string'||!model.test(a.model)||aliases.has(a.id))throw Error('Invalid gateway alias.')
  aliases.set(a.id,{id:a.id,pool:a.pool,model:a.model})
 }
 const expected=hash(token)
 function authorized(headers){
  if(headers.origin||headers.cookie)return false
  const auth=headers.authorization,api=headers['x-api-key']
  if(auth!==undefined&&api!==undefined)return false
  const value=typeof auth==='string'&&auth.startsWith('Bearer ')?auth.slice(7):auth===undefined?api:null
  return typeof value==='string'&&value.length<=512&&timingSafeEqual(hash(value),expected)
 }
 const describe=()=>({enabled:true,pools:[...pools.values()].map(({id,provider})=>({id,provider})),aliases:[...aliases.values()]})
 function normalize(protocol,p){
  const open=protocol==='openai'
  const keys=open?['model','messages','max_completion_tokens','max_tokens','stream']:['model','messages','system','max_tokens','stream']
  if(!only(p,keys)||p.stream!==undefined&&p.stream!==false||typeof p.model!=='string'||!aliases.has(p.model)||!Array.isArray(p.messages)||!p.messages.length||p.messages.length>64)throw error(400,'Unsupported request or unknown explicit model alias.')
  if(open&&p.max_completion_tokens!==undefined&&p.max_tokens!==undefined)throw error(400,'Specify only one token limit.')
  const max=open?(p.max_completion_tokens??p.max_tokens??1024):p.max_tokens
  if(!integer(max)||max<1||max>4096)throw error(400,'Token limit must be 1–4096.')
  let system=open?'':p.system??'',messages=[]
  if(typeof system!=='string')throw error(400,'Only text system instructions are supported.')
  let size=Buffer.byteLength(system)
  for(const m of p.messages){
   if(!only(m,['role','content'])||typeof m.content!=='string'||!m.content.trim())throw error(400,'Only text messages are supported.')
   size+=Buffer.byteLength(m.content)
   if(open&&m.role==='system'&&!messages.length){system+=(system?'\n\n':'')+m.content;continue}
   if(!['user','assistant'].includes(m.role))throw error(400,'Unsupported message role or position.')
   messages.push({role:m.role,content:m.content})
  }
  if(size>60000||!messages.length||messages[0].role!=='user'||messages.at(-1).role!=='user')throw error(400,'Unsupported conversation or input size.')
  return {alias:aliases.get(p.model),system,messages,max}
 }
 async function generate(protocol,p){
  const n=normalize(protocol,p),pool=pools.get(n.alias.pool)
  const open=pool.provider==='openai'
  const input=n.system?[{role:'system',content:n.system},...n.messages]:n.messages
  const all=JSON.stringify({system:n.system,messages:n.messages})
  if([...pools.values()].some(x=>x.key.length>=8&&all.includes(x.key))||all.includes(token))throw error(400,'Credential detected in request.')
  const url=open?'https://api.openai.com/v1/chat/completions':'https://api.anthropic.com/v1/messages'
  const headers=open?{Authorization:'Bearer '+pool.key,'Content-Type':'application/json'}:{'x-api-key':pool.key,'anthropic-version':'2023-06-01','Content-Type':'application/json'}
  const body=open?{model:n.alias.model,messages:input,max_completion_tokens:n.max,stream:false,store:false}:{model:n.alias.model,messages:n.messages,...(n.system?{system:n.system}:{}),max_tokens:n.max,stream:false}
  let res
  try{res=await fetcher(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(120000)})}catch{throw error(502,'Provider request failed. No alternate credential was tried.')}
  if(!res.ok)throw error([400,401,403,404,408,429,500,502,503,504,529].includes(res.status)?res.status:502,'Provider rejected request. No alternate credential was tried.')
  let data
  try{data=await res.json()}catch{throw error(502,'Invalid provider response.')}
  let content,reason,inputTokens,outputTokens
  if(open){
   if(data.choices?.length!==1||typeof data.choices[0].message?.content!=='string'||data.choices[0].message?.tool_calls||data.choices[0].message?.refusal)throw error(502,'Unsupported provider response content.')
   content=data.choices[0].message.content;reason=data.choices[0].finish_reason
   inputTokens=data.usage?.prompt_tokens;outputTokens=data.usage?.completion_tokens
   if(!['stop','length'].includes(reason))throw error(422,'Provider returned a finish reason outside the text translation subset.')
  }else{
   if(!Array.isArray(data.content)||!data.content.length||data.content.some(x=>x.type!=='text'||typeof x.text!=='string'))throw error(502,'Unsupported provider response content.')
   content=data.content.map(x=>x.text).join('');reason=data.stop_reason==='end_turn'||data.stop_reason==='stop_sequence'?'stop':data.stop_reason==='max_tokens'?'length':null
   if(!reason)throw error(422,'Provider returned a stop reason outside the text translation subset.')
   inputTokens=data.usage?.input_tokens
   if(integer(inputTokens)){for(const k of ['cache_creation_input_tokens','cache_read_input_tokens']){const v=data.usage[k]??0;if(!integer(v))throw error(502,'Invalid provider usage.');inputTokens+=v}}
   outputTokens=data.usage?.output_tokens
  }
  if(!integer(inputTokens)||!integer(outputTokens)||!integer(inputTokens+outputTokens)||typeof content!=='string'||content.length>150000||[...pools.values()].some(x=>x.key.length>=8&&content.includes(x.key))||content.includes(token))throw error(502,'Invalid or sensitive provider response.')
  const uid=randomUUID().replaceAll('-','')
  return protocol==='openai'?{id:'chatcmpl-'+uid,object:'chat.completion',created:Math.floor(Date.now()/1000),model:n.alias.id,choices:[{index:0,message:{role:'assistant',content},finish_reason:reason}],usage:{prompt_tokens:inputTokens,completion_tokens:outputTokens,total_tokens:inputTokens+outputTokens}}:{id:'msg_'+uid,type:'message',role:'assistant',model:n.alias.id,content:[{type:'text',text:content}],stop_reason:reason==='length'?'max_tokens':'end_turn',stop_sequence:null,usage:{input_tokens:inputTokens,output_tokens:outputTokens}}
 }
 return {enabled:true,authorized,describe,generate}
}
