// Direct Claude Platform API authentication. No subscription token input.
export async function checkClaudeApi(config, fetcher=fetch) {
  if (!config?.key || !config?.model) return {status:'not-configured'}
  // Model lookup does not send a prompt or request generation.
  const model=config.model
  if(typeof model!=='string'||! /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/.test(model))return {status:'invalid-model'}
  try {
    const response=await fetcher('https://api.anthropic.com/v1/models/'+encodeURIComponent(model),{
      method:'GET',
      headers:{'x-api-key':config.key,'anthropic-version':'2023-06-01'},
      redirect:'error',signal:AbortSignal.timeout(15_000)
    })
    if(!response.ok)return {status:response.status===401||response.status===403?'authorization-denied':response.status===404?'model-unavailable':'request-failed',httpStatus:response.status}
    const data=await response.json()
    if(data.type!=='model'||typeof data.id!=='string'||!data.id)return {status:'invalid-response'}
    return {status:'verified',model:data.id}
  }catch{return {status:'connection-failed'}}
}
