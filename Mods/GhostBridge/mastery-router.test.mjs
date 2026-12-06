import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {selectMastery,masteryHint} from './mastery-router.mjs'
test('cross-domain routing retains simulation, creative, web and safety',()=>{
 const r=selectMastery('Build a Japanese WebGL2 ripple simulation website with shader and camera')
 for(const d of ['simulation','creative','web','engineering'])assert.ok(r.domains.includes(d))
 assert.ok(r.titles.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS'))
})
test('unknown tasks are not forced into specialist mode',()=>{assert.equal(selectMastery('Translate hello').domains.length,0);assert.match(masteryHint('Translate hello'),/No confident/)})
test('native and Bridge router table and implementation stay in sync',()=>{
 const native=readFileSync(new URL('../GhostPrompts/hooks/mastery-router.ts',import.meta.url),'utf8')
 const bridge=readFileSync(new URL('./mastery-router.mjs',import.meta.url),'utf8')
 assert.equal(native.replace(': [string,string,string[]][]','').replaceAll("(draft: string, library = '')","(draft, library = '')"),bridge)
})

test('new local headings can be routed without upstream access',()=>{
 const r=selectMastery('Investigate checkout transition behavior','MEASURABLE CHECKOUT TRANSITION REVIEW\nLocal instructions only.')
 assert.ok(r.titles.includes('MEASURABLE CHECKOUT TRANSITION REVIEW'))
})

test('expanded domains route new local capabilities',()=>{
 const cases=[["Design a Blender pixel art sprite atlas","PIXEL ASSET AND SPRITE DELIVERY CONTRACT"],["Build a Blender asset","THREE DIMENSIONAL TECHNICAL ART PIPELINE"],["Test Android on an emulator","AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION"],["Evaluate local inference with limited VRAM","LOCAL MODEL RESOURCE AND QUANTIZATION EVIDENCE"],["Build an agent dashboard for subagent status","SPECIALIST AGENT DELIVERY AND OBSERVABILITY"],["Audit a skill admission supply chain","BOUNDED SKILL ADMISSION AND REVIEW COMPLETENESS"],["Create a knowledge graph from document extraction","PROVENANCE GRAPH AND DOCUMENT INGESTION"],["Modern web modal and generative UI","SCHEMA BOUND GENERATIVE INTERFACE DELIVERY"]]
 for(const [draft,title] of cases)assert.ok(selectMastery(draft).titles.includes(title),title)
 assert.equal(selectMastery('Translate hello').domains.length,0)
})
