import {examplePlans} from '../cinematic-plans.mjs'
// Loaded only by the QA child process. No outbound network or real credentials.
globalThis.fetch=async(url,options={})=>{
  if(url==='https://api.openai.com/v1/models')return Response.json({data:[{id:'qa-model'},{id:'qa-second'}]})
  if(url.startsWith('https://api.anthropic.com/v1/models?'))return Response.json({data:[{id:'qa-model'}],has_more:false})
  if(url==='https://api.openai.com/v1/models/qa-model')return Response.json({object:'model',id:'qa-model'})
  if(url==='https://api.anthropic.com/v1/models/qa-model')return Response.json({type:'model',id:'qa-model'})
  if(!['https://api.openai.com/v1/responses','https://api.anthropic.com/v1/messages'].includes(url))throw Error('QA prohibits network')
  const body=JSON.parse(options.body)
  const input=JSON.parse(body.input??body.messages[0].content)
  if(input.draft==='provider failure')return new Response('',{status:401})
  if(input.draft==='cancel request')await new Promise((resolve,reject)=>{
    const timer=setTimeout(resolve,3000)
    options.signal.addEventListener('abort',()=>{clearTimeout(timer);reject(Error('cancelled'))},{once:true})
  })
  if(input.draft==='slow draft')await new Promise(r=>setTimeout(r,1000))
  const wire=input.operation==='vector-plans'?JSON.stringify([[{type:'ellipse',cx:12,cy:12,rx:9,ry:4}],[{type:'cubic',points:[[3,13],[8,3],[16,21],[21,13]]}]]):input.operation==='cinematic-plans'?JSON.stringify(examplePlans):'<prompt>Improved: '+input.draft+'</prompt><notes>QA fixture only.</notes>'
  return url.includes('openai.com')?Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:wire}]}]},{headers:{'x-ratelimit-remaining-requests':'7','x-ratelimit-remaining-tokens':'4000'}}):Response.json({stop_reason:'end_turn',content:[{type:'text',text:wire}]})
}
