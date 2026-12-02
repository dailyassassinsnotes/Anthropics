import test from 'node:test'
import assert from 'node:assert/strict'
import {runClaude} from './ghost-claude.mjs'
test('native authentication is delegated to unmodified client, no shell or captured output',()=>{
  const calls=[]
  const spawn=(exe,args,opts)=>{calls.push({exe,args,opts});return {status:0}}
  for(const action of ['login','status','logout'])assert.equal(runClaude([action],{spawn,platform:'win32'}),0)
  assert.deepEqual(calls.map(c=>c.args),[['auth','login'],['auth','status','--text'],['auth','logout']])
  for(const c of calls){assert.equal(c.exe,'claude.exe');assert.equal(c.opts.stdio,'inherit');assert.equal(c.opts.shell,false)}
})
test('native project handoff installs skills and launches interactive session without submitting a prompt',()=>{
  const calls=[]
  const cwd=process.cwd()
  runClaude(['open',cwd],{platform:'linux',installSkills:dir=>calls.push(['install',dir]),spawn:(exe,args,opts)=>{calls.push([exe,args,opts.cwd]);return {status:0}}})
  assert.deepEqual(calls,[['install',cwd],['claude',[],cwd]])
})
test('invalid flags and missing binary fail without credential access',()=>{
  const spawn=()=>{throw Error('should not launch')}
  assert.throws(()=>runClaude(['login','--console'],{spawn}),/Usage/)
  assert.throws(()=>runClaude(['open'],{spawn}),/Usage/)
  assert.throws(()=>runClaude(['login'],{spawn:()=>({error:new Error('not found')})}),/Could not start/)
})
