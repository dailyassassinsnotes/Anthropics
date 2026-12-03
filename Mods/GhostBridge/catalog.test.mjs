import test from 'node:test'
import assert from 'node:assert/strict'
import {listApiModels,rateSnapshot} from './catalog.mjs'
test('official fixed model endpoints and bounded pagination',async()=>{
 const calls=[]
 const r=await listApiModels('anthropic',{key:'secret'},async(url,opts)=>{
  calls.push(url);assert.equal(new URL(url).origin,'https://api.anthropic.com');assert.equal(opts.redirect,'error');assert.equal(opts.body,undefined)
  return Response.json(calls.length===1?{data:[{id:'first'}],has_more:true,last_id:'first'}:{data:[{id:'second'},{id:'first'},{id:'https://invalid.test'}],has_more:false})
 })
 assert.deepEqual(r,{status:'loaded',models:['first','second']});assert.equal(new URL(calls[1]).searchParams.get('after_id'),'first')
 assert.deepEqual(await listApiModels('openai',{key:'secret'},async()=>new Response('',{status:401})),{status:'access-denied',models:[]})
})
test('only numeric rate-window headers; no subscription estimates',()=>{
 const headers=new Headers({'x-ratelimit-remaining-requests':'0','x-ratelimit-remaining-tokens':'500','authorization':'secret'})
 assert.deepEqual(rateSnapshot('openai',headers,()=>0),{checkedAt:'1970-01-01T00:00:00.000Z',requests:0,tokens:500})
 assert.equal(rateSnapshot('chatgpt',headers),null);assert.equal(rateSnapshot('anthropic',headers).tokens,null)
})
