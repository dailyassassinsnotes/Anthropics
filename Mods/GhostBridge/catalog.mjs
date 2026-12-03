const valid=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(value)
export async function listApiModels(name,config,fetcher=fetch){
 if(!['openai','anthropic'].includes(name)||!config?.key)return {status:'not-configured',models:[]}
 const anthropic=name==='anthropic'
 const headers=anthropic?{'x-api-key':config.key,'anthropic-version':'2023-06-01'}:{Authorization:'Bearer '+config.key}
 const endpoint=anthropic?'https://api.anthropic.com/v1/models':'https://api.openai.com/v1/models'
 const items=new Set(),seen=new Set()
 let after=null
 try{
  for(let page=0;page<5;page++){
   const url=new URL(endpoint)
   if(anthropic){url.searchParams.set('limit','100');if(after)url.searchParams.set('after_id',after)}
   const response=await fetcher(url.href,{headers,redirect:'error',signal:AbortSignal.timeout(10000)})
   if(!response.ok)return {status:[401,403].includes(response.status)?'access-denied':'request-failed',models:[]}
   const data=await response.json()
   if(!Array.isArray(data.data))return {status:'invalid-response',models:[]}
   for(const item of data.data)if(valid(item?.id)&&item.id!==config.key)items.add(item.id)
   if(items.size>500)return {status:'partial',models:[...items].slice(0,500).sort()}
   if(!anthropic||data.has_more!==true)return {status:'loaded',models:[...items].sort()}
   after=data.last_id
   if(!valid(after)||seen.has(after))return {status:'partial',models:[...items].sort()}
   seen.add(after)
  }
  return {status:'partial',models:[...items].sort()}
 }catch{return {status:'connection-failed',models:[]}}
}
export function rateSnapshot(name,headers,clock=Date.now){
 const keys=name==='openai'?['x-ratelimit-remaining-requests','x-ratelimit-remaining-tokens']:name==='anthropic'?['anthropic-ratelimit-requests-remaining','anthropic-ratelimit-tokens-remaining']:null
 if(!keys)return null
 const number=key=>{const v=headers.get(key);return typeof v==='string'&&/^\d{1,15}$/.test(v)?Number(v):null}
 return {checkedAt:new Date(clock()).toISOString(),requests:number(keys[0]),tokens:number(keys[1])}
}
