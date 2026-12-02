import test from 'node:test'
import assert from 'node:assert/strict'
import {checkClaudeApi} from './claude-api.mjs'
const config={key:'test-key',model:'claude-test'}
test('official model lookup uses only configured API key and fixed host; no generation',async()=>{
  const result=await checkClaudeApi(config,async(url,opts)=>{
    assert.equal(url,'https://api.anthropic.com/v1/models/claude-test')
    assert.equal(opts.method,'GET');assert.equal(opts.headers['x-api-key'],'test-key')
    assert.equal(opts.redirect,'error');assert.equal(opts.body,undefined)
    return Response.json({type:'model',id:'claude-test'})
  })
  assert.deepEqual(result,{status:'verified',model:'claude-test'})
})
test('missing configuration, invalid model, denied auth and connection errors are safe',async()=>{
  const noCall=()=>{throw Error('must not call')}
  assert.deepEqual(await checkClaudeApi({},noCall),{status:'not-configured'})
  assert.deepEqual(await checkClaudeApi({...config,model:'../../secret'},noCall),{status:'invalid-model'})
  assert.deepEqual(await checkClaudeApi(config,async()=>new Response('secret error body',{status:401})),{status:'authorization-denied',httpStatus:401})
  assert.deepEqual(await checkClaudeApi(config,async()=>{throw Error('secret error')}),{status:'connection-failed'})
})
