import { execFile } from 'node:child_process'

// Only the documented native status command is invoked. No credentials files,
// login token extraction, shell execution, or subscription inference.
export function nativeClaudeStatus({exec=execFile,platform=process.platform,clock=Date.now}={}){
  return new Promise(resolve=>{
    const done=value=>resolve({...value,checkedAt:new Date(clock()).toISOString()})
    try{
      exec(platform==='win32'?'claude.exe':'claude',['auth','status','--json'],{
        shell:false,windowsHide:true,timeout:8000,maxBuffer:64*1024,encoding:'utf8',
        env:{...process.env,CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1'}
      },(error,stdout)=>{
        if(error?.code==='ENOENT')return done({status:'not-installed'})
        if(error&&error.code!==1)return done({status:'check-failed'})
        let data
        try{data=JSON.parse(stdout)}catch{return done({status:'check-failed'})}
        if(data?.loggedIn===false)return done({status:'signed-out'})
        if(error||data?.loggedIn!==true)return done({status:'check-failed'})
        const method=['claude.ai','oauth_token','api_key','api_key_helper','third_party'].includes(data.authMethod)?data.authMethod:'unknown'
        const reportedPlan=data.subscriptionType??data.planTier
        const plan=['free','pro','max','team','enterprise'].includes(reportedPlan)?reportedPlan:null
        return done({status:'signed-in',method,plan})
      })
    }catch{return done({status:'check-failed'})}
  })
}

export async function checkOpenAI(config,fetcher=fetch){
  if(!config?.key||!config?.model)return {status:'not-configured'}
  if(typeof config.model!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(config.model))return {status:'invalid-model'}
  try{
    const response=await fetcher('https://api.openai.com/v1/models/'+encodeURIComponent(config.model),{
      headers:{Authorization:'Bearer '+config.key},redirect:'error',signal:AbortSignal.timeout(15000)
    })
    if(!response.ok)return {status:[401,403].includes(response.status)?'authorization-denied':response.status===404?'model-unavailable':'request-failed'}
    const data=await response.json()
    return data.object==='model'&&data.id===config.model?{status:'verified',model:config.model}:{status:'invalid-response'}
  }catch{return {status:'connection-failed'}}
}
export function connectionSummary(config,account,checks,native){
  const api=name=>{
    const c=config[name],configured=Boolean(c?.key&&c?.model)
    return {status:configured?(checks[name]?.status??'configured'):'not-configured',model:configured?c.model:null,checkedAt:checks[name]?.checkedAt??null}
  }
  const chat=account.status==='connected'&&!account.sharing?'renewal-needed':account.status
  return {chatgpt:{status:chat,models:account.models.length,registered:account.accounts.length},openai:api('openai'),anthropic:api('anthropic'),nativeClaude:native}
}
