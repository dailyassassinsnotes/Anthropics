import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {managementGate,createActivity,updateApi,bundleInfo} from './management.mjs'
test('optional key is not serialized; session expires, locks and rate limits',()=>{
 let now=0;const g=managementGate('a-local-password-long',()=>now)
 assert.equal(g.authorized({headers:{}}),false)
 for(let i=0;i<5;i++)assert.equal(g.unlock('wrong').status,'denied')
 assert.equal(g.unlock('a-local-password-long').status,'rate-limited')
 now+=60001
 const r=g.unlock('a-local-password-long');assert.equal(r.status,'unlocked')
 assert.match(r.cookie,/HttpOnly; SameSite=Strict/)
 const req={headers:{cookie:r.cookie.split(';')[0]}}
 assert.equal(g.authorized(req),true);assert.equal(g.authorized({headers:{cookie:'fake'}}),false)
 g.lock();assert.equal(g.authorized(req),false)
 const next=g.unlock('a-local-password-long');now+=28800001
 assert.equal(g.authorized({headers:{cookie:next.cookie.split(';')[0]}}),false)
 assert.equal(managementGate('').authorized({headers:{}}),true)
})
test('activity counts actual rewrite jobs, bounded sanitized metadata only',()=>{
 let now=100;const a=createActivity(()=>now)
 a.record({primary:'openai',started:0,result:{provider:'anthropic',fallbackUsed:true,prompt:'secret draft',notes:'secret notes'}})
 for(let i=0;i<205;i++)a.record({primary:'private string',started:90})
 const s=a.snapshot();assert.equal(s.total,206);assert.equal(s.success,1);assert.equal(s.failed,205);assert.equal(s.fallback,1)
 assert.equal(s.events.length,200);assert.equal(s.events[0].provider,'unknown');assert.ok(!JSON.stringify(s).includes('private string'))
 a.clear();assert.equal(a.snapshot().total,0)
})
test('API changes reset verification and cannot alter other routes',()=>{
 const c={openai:{key:'old',model:'old'},anthropic:{key:'other',model:'m'}},checks={openai:{status:'verified'}}
 updateApi(c,checks,{provider:'openai',key:'',model:'new'})
 assert.equal(c.openai.key,'old');assert.equal(c.openai.model,'new');assert.equal(checks.openai,undefined)
 assert.throws(()=>updateApi(c,checks,{provider:'chatgpt',key:'x',model:'new'}))
 assert.throws(()=>updateApi(c,checks,{provider:'openai',key:'x',model:'https://evil.invalid'}))
 updateApi(c,checks,{provider:'openai',remove:true});assert.deepEqual(c.openai,{});assert.equal(c.anthropic.key,'other')
})
test('bundle inventory reports actual packaged skills',()=>{const b=bundleInfo();assert.equal(b.version,b.claudeVersion);assert.ok(b.skills.includes('ghost'));assert.deepEqual(b.skills,readdirSync(new URL('../GhostCodex/skills/',import.meta.url),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>x.name).sort())})
