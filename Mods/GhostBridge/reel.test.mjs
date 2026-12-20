import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compileMastery} from './mastery-router.mjs'
import {compileMastery as native} from '../GhostPrompts/hooks/mastery-router.ts'
import * as codex from '../GhostCodex/skills/ghost-motion-direction/scripts/timeline.mjs'
import * as claude from '../GhostPrompts/skills/ghost-motion-direction/scripts/timeline.mjs'
import {openSnapshot,decode} from '../GhostCodex/skills/ghost-connector-contract/scripts/snapshot.mjs'
import {openSnapshot as reopen} from '../GhostPrompts/skills/ghost-connector-contract/scripts/snapshot.mjs'

const file=(path,host='GhostCodex')=>fileURLToPath(new URL('../'+host+'/skills/'+path,import.meta.url))
const metric=(name,host)=>file('ghost-connector-contract/scripts/'+name,host)
const mapping=decode(readFileSync(metric('demo-map.json')))
const data=decode(readFileSync(metric('demo-rows.json')))
const mapped=(await openSnapshot(mapping,data,'preview')).page().items
const command=(mode,host)=>[metric('read-metrics.mjs',host),mode,metric('demo-map.json'),metric('demo-rows.json')]

test('EN/ID routing selects complete local methods on either host, including combined requests',()=>{
  for(const brief of ['Create motion graphics from a legacy export','Buat grafis gerak dari ekspor data lokal']) {
    const a=compileMastery(brief,readFileSync(file('ghost/references/mastery.md'),'utf8'))
    const b=native(brief,readFileSync(file('ghost/references/mastery.md','GhostPrompts'),'utf8'))
    assert.equal(a.mode,'selected')
    assert.deepEqual(a,b)
    assert.match(a.library,/FRAME ACCURATE VECTOR MOTION/)
    assert.match(a.library,/READ ONLY SNAPSHOT INTEROPERABILITY/)
    assert.doesNotMatch(a.library,/andrewframes|bridge-anything|EDITABLE FACIAL RIG/)
  }
  const single=compileMastery('Create a motion timeline',readFileSync(file('ghost/references/mastery.md'),'utf8'))
  assert.doesNotMatch(single.library,/READ ONLY SNAPSHOT INTEROPERABILITY/)
})

test('Projection drops private columns, pins schema, rejects duplicate IDs, wrong destination and stale cursors',async()=>{
  const privateCopy=structuredClone(data)
  privateCopy.rows[0].internal='private fixture'
  const a=await openSnapshot(mapping,privateCopy,'preview')
  const first=a.page({limit:1})
  assert.equal(first.items[0].value,128)
  assert.doesNotMatch(JSON.stringify(first),/private|internal/)
  const b=await reopen(mapping,data,'preview')
  assert.deepEqual(b.page({cursor:first.nextCursor}).items,mapped.slice(1))
  for (const invalid of [{limit:0},{limit:51},{cursor:first.nextCursor+'x'},{write:true}]) assert.throws(()=>a.page(invalid))
  const drift=structuredClone(data)
  drift.rows[0].count++
  for(const changed of [await reopen(mapping,drift,'preview'),await reopen(mapping,data,'mcp')])
    assert.throws(()=>changed.page({cursor:first.nextCursor}),/stale/)
  for(const bad of [{...data,version:'upgraded'},{...data,rows:[data.rows[0],data.rows[0]]},
    {...data,rows:[{...data.rows[0],count:1.25}]},{...data,rows:[{...data.rows[0],title:'<svg>'}]}])
    await assert.rejects(openSnapshot(mapping,bad,'cli'))
  for (const fields of [{...mapping.fields,id:'__proto__'},{...mapping.fields,value:'password'},{...mapping.fields,value:'code'}])
    await assert.rejects(openSnapshot({...mapping,fields},data,'cli'))
  await assert.rejects(openSnapshot({...mapping,destinations:['preview']},data,'rest'))
  assert.throws(()=>decode(Buffer.alloc(1024*1024+1)))
})

test('CLI and real loopback REST give identical approved rows and reject cross-origin and write requests',{timeout:12000},async t=>{
  const page=spawnSync(process.execPath,[...command('cli'),'{"limit":2}'],{encoding:'utf8',timeout:4000})
  assert.equal(page.status,0)
  const server=spawn(process.execPath,command('rest','GhostPrompts'),{stdio:['ignore','pipe','pipe']})
  t.after(()=>server.kill())
  const lines=createInterface({input:server.stdout})
  const {url,token}=JSON.parse((await once(lines,'line'))[0])
  const headers={authorization:'Bearer '+token}
  assert.equal((await fetch(url)).status,403)
  assert.equal((await fetch(url,{headers:{...headers,origin:'https://example.invalid'}})).status,403)
  assert.equal((await fetch(url,{method:'POST',headers})).status,404)
  assert.equal((await fetch(url+'?limit=1&limit=4',{headers})).status,400)
  const result=await (await fetch(url+'?limit=2',{headers})).json()
  assert.deepEqual(result.items,JSON.parse(page.stdout).items)
  assert.deepEqual((await (await fetch(url+'?cursor='+result.nextCursor,{headers})).json()).items,mapped.slice(2))
})

test('stdio MCP initializes before reads and resumes across packages without enabling mutation',()=>{
  function page(host,cursor) {
    const input=[['tools/list'],['initialize',{clientInfo:{name:'test',version:'1'},protocolVersion:'2025-11-25',capabilities:{}}],
      ['notifications/initialized'],['tools/list'],['tools/call',{name:'list_metrics',arguments:{limit:2,cursor}}],
      ['tools/call',{name:'write_metrics'}],['tools/call',{name:'list_metrics',arguments:{cursor:'no'}}]]
      .map(([method,params],i)=>JSON.stringify({jsonrpc:'2.0',id:i===2?undefined:i,method,params})).join('\n')+'\n'
    const child=spawnSync(process.execPath,command('mcp',host),{input,encoding:'utf8',timeout:5000})
    assert.equal(child.status,0)
    const responses=child.stdout.trim().split('\n').map(x=>JSON.parse(x))
    assert.equal(responses[0].error.code,-32002)
    assert.equal(responses[2].result.tools.length,1)
    assert.ok(responses[2].result.tools[0].annotations.readOnlyHint)
    assert.equal(responses[4].error.code,-32602)
    assert.ok(responses[5].result.isError)
    return responses[3].result.structuredContent
  }
  for(const [a,b] of [['GhostCodex','GhostPrompts'],['GhostPrompts','GhostCodex']]){
    const p=page(a),q=page(b,p.nextCursor)
    assert.deepEqual([...p.items,...q.items],mapped)
    assert.equal(q.nextCursor,null)
  }
})

test('Six original layouts scrub reproducibly, preserve numbers, support poster and portable editing',()=>{
  const results=new Set()
  for(let i=0;i<6;i++){
    const json=codex.storyboard(mapped,i,'Test & sample',24)
    const a=codex.compileScene(json),b=claude.compileScene(JSON.parse(JSON.stringify(json)))
    assert.equal(a.frames,144)
    assert.equal(a.title,'Test & sample')
    assert.equal(b.title,a.title)
    for(const f of [0,1,24,47,48,79,96,143])assert.equal(a.frame(f),b.frame(f))
    assert.equal(b.frame(0,true),a.frame(24))
    assert.match(a.frame(20),/>128<\/text>/)
    assert.doesNotMatch(a.frame(48),/>128<\/text>/)
    assert.match(a.frame(143),/>384<\/text>/)
    assert.match(a.frame(0),/Test &amp; sample/)
    assert.throws(()=>a.frame(144))
    assert.equal((codex.contactSheet(a).match(/<svg /g)||[]).length,7)
    results.add(a.frame(30))
  }
  assert.equal(results.size,6)
})

test('Invalid time ranges, markup, media references, invalid curves and excess work fail closed',()=>{
  const scene=codex.storyboard(mapped)
  for (const change of [{fps:120},{frames:3000},{poster:180},{title:'<script>'},{url:'file'},{tones:[{frame:179,hz:100,duration:2}]}])
    assert.throws(()=>codex.compileScene({...scene,...change}))
  for (const bad of [{in:180},{kind:'script'},{color:'url(https://example.invalid)'},{tracks:{opacity:[]}},
    {tracks:{x:[[1,1,'soft'],[1,0,'soft']]}},{tracks:{x:[[0,1,'__proto__']]}},{size:NaN}])
    assert.throws(()=>codex.compileScene({...scene,layers:[{...scene.layers[0],...bad}]}))
})

test('Offline command produces editable scenes and contact sheets without replacing user files',t=>{
  const dir=mkdtempSync(join(tmpdir(),'reel-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const cli=(host,...args)=>spawnSync(process.execPath,[file('ghost-motion-direction/scripts/render.mjs',host),...args],{cwd:dir,timeout:5000})
  assert.equal(cli('GhostCodex','demo','demo.json').status,0)
  assert.equal(cli('GhostPrompts','sheet','demo.json','out.svg').status,0)
  const before=readFileSync(join(dir,'out.svg'))
  assert.notEqual(cli('GhostCodex','still','demo.json','out.svg','10').status,0)
  assert.deepEqual(readFileSync(join(dir,'out.svg')),before)
})

test('Shot assembly moves layer entries and sound together, retains local curves and bounds total work',()=>{
  const shots=mapped.map((row,i)=>codex.storyboard([row],i))
  const joined=codex.sequence(shots)
  assert.deepEqual(joined.tones.map(t=>t.frame),[0,60,120])
  const scene=claude.compileScene(joined)
  assert.equal(scene.frames,180)
  assert.equal(scene.title,shots[0].title)
  assert.match(scene.frame(59),/Valley light/)
  assert.match(scene.frame(60),/Rising mist/)
  assert.doesNotMatch(scene.frame(60),/Valley light/)
  assert.match(scene.frame(179),/Nightfall/)
  assert.throws(()=>codex.sequence([...shots,codex.storyboard(mapped,1,'Drift',24)]))
  assert.throws(()=>codex.sequence([...shots,...shots,...shots]))
  assert.equal(shots[2].layers[0].in,0)
})
