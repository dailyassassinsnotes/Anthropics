import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {selectMastery,masteryHint,compileMastery,referenceHint} from './mastery-router.mjs'
test('cross-domain routing retains simulation, creative, web and safety',()=>{
 const r=selectMastery('Build a Japanese WebGL2 ripple simulation website with shader and camera')
 for(const d of ['simulation','creative','web','engineering'])assert.ok(r.domains.includes(d))
 assert.ok(r.titles.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS'))
})
test('unknown tasks are not forced into specialist mode',()=>{assert.equal(selectMastery('Translate hello').domains.length,0);assert.match(masteryHint('Translate hello'),/No confident/)})
test('native and Bridge router table and implementation stay in sync',()=>{
 const native=readFileSync(new URL('../GhostPrompts/hooks/mastery-router.ts',import.meta.url),'utf8')
 const bridge=readFileSync(new URL('./mastery-router.mjs',import.meta.url),'utf8')
 assert.equal(native.replace(': [string,string,string[]][]','').replaceAll("(draft: string, library = '')","(draft, library = '')").replace(': [string,string[]][]','').replace('(draft: string, library: string)','(draft, library)').replace('new Map<string,string>()','new Map()').replaceAll(': string[]=[]','=[]').replace('(line:string)=>','line=>').replace('const line=lines[i]!','const line=lines[i]'),bridge)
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

const library=readFileSync(new URL('../GhostCodex/skills/ghost/references/mastery.md',import.meta.url),'utf8')
test('focused sprite work receives a smaller complete local catalog with trust and verification',()=>{
 const selected=compileMastery('Create a pixel art sprite atlas with six frames',library)
 assert.equal(selected.mode,'selected')
 assert.ok(selected.library.length<library.length*0.85)
 assert.ok(selected.library.includes('PIXEL ASSET AND SPRITE DELIVERY CONTRACT'))
 assert.ok(selected.library.includes('TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS'))
 assert.ok(selected.library.includes('END-TO-END COMPLETION CONTRACT'))
 assert.ok(!selected.library.includes('AUTHORIZED MOBILE DEVELOPMENT AND DEVICE QUALIFICATION'))
})
test('cross-domain simulation retains physics, rendering, camera and acceptance',()=>{
 const selected=compileMastery('Build a Japanese WebGL2 ripple tank website with interactive camera',library)
 for(const title of ['PHYSICS AND NUMERICAL MODEL','RENDERING AND VISUAL QUALITY','CAMERA AND INTERACTION','INTEGRATION AND ACCEPTANCE','WEB PRODUCT, SEO AND ACCESSIBILITY'])assert.ok(selected.library.includes(title),title)
})
test('unknown, oversized or invalid catalogs conservatively preserve full library',()=>{
 assert.equal(compileMastery('Translate hello',library).library,library)
 assert.equal(compileMastery('Create pixel art '+ 'x'.repeat(2000),library).mode,'full')
 const bad=library+'\n\nDELIVERY AND VERIFICATION\nDuplicate'
 assert.equal(compileMastery('Create pixel art',bad).mode,'full')
})
test('new compiled heading can enter a focused request without editing route table',()=>{
 const extra=library+'\n\nCHECKOUT TRANSITION REVIEW METHOD\nUse synthetic interrupted checkout cases.\n'
 const r=compileMastery('Build a generative UI for checkout transition',extra)
 assert.equal(r.mode,'selected')
 assert.ok(r.library.includes('CHECKOUT TRANSITION REVIEW METHOD'))
 assert.ok(!r.library.includes('Build a generative UI for checkout transition'))
})

test('anti-generic interface audit routes preservation and design without forcing unrelated skills',()=>{
 for(const draft of ['Review a generic UI','Audit UI/UX for a mobile app','Audit antarmuka generik']){
  const r=compileMastery(draft,library)
  assert.equal(r.mode,'selected',draft)
  for(const phrase of ['prioritize task completion','compact functional contract','MEASURED PERFORMANCE AND REGRESSION BUDGETS','TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS'])assert.ok(r.library.toLowerCase().includes(phrase.toLowerCase()),phrase)
  assert.ok(!r.library.includes('LOCAL MODEL RESOURCE AND QUANTIZATION EVIDENCE'))
 }
 assert.equal(selectMastery('Translate hello').domains.includes('interface-review'),false)
})

test('standalone cards stay selective, preserve variants and never load research links',()=>{
 assert.equal(referenceHint('Translate hello'),'')
 const x=referenceHint('Create a landing page and dashboard with a design system')
 for(const id of ['editorial-composition','workspace-density','design-contract'])assert.ok(x.includes(id))
 assert.ok(!x.includes('connector-contract'))
 assert.ok(!x.includes('https://'))
 assert.match(referenceHint('Build a MCP server'),/connector-contract/)
 assert.equal(referenceHint('x'.repeat(12001)),'')
})

test('historical art methods are local, selective and preserve functional constraints',()=>{
 const x=referenceHint('Create an original Renaissance art masterpiece with chiaroscuro')
 assert.ok(x.includes('historical-art-composition'))
 assert.ok(x.includes('value grouping'))
 assert.ok(x.includes('Keep controls legible'))
 assert.ok(!x.includes('https://'))
 assert.equal(referenceHint('Translate hello'),'')
})

test('reviewed local capability batch routes specialist methods',()=>{
 for(const [draft,title] of [["Implement a checkout feature with test-driven development and public API tests.","PUBLIC INTERFACE TEST DRIVEN DEVELOPMENT"],["Debug this intermittent checkout bug with a minimal reproducible case.","REPRODUCIBLE BUG DIAGNOSIS"],["Build a technical documentation site with versioned quickstarts and an API reference.","TECHNICAL DOCUMENTATION COVERAGE"],["Create a learning curriculum for numerical methods with spaced repetition.","PROGRESSIVE LEARNING DESIGN"],["Design a software factory with bounded agent workflow orchestration.","BOUNDED AUTOMATED WORKFLOW ORCHESTRATION"]]){
  const selected=compileMastery(draft,library)
  assert.ok(selected.library.includes(title),title)
  assert.ok(selectMastery(draft,library).titles.includes(title),title)
 }
 assert.ok(!selectMastery('Translate hello',library).titles.includes('PROGRESSIVE LEARNING DESIGN'))
})

test('challenge and connector-limit drafts route to their local methods, ordinary drafts do not',()=>{
  const c=selectMastery('My scraper hits Cloudflare Turnstile and reCAPTCHA, get past the captcha')
  assert.ok(c.domains.includes('challenge')); assert.ok(c.titles.includes('CHALLENGE-AWARE VERIFICATION HANDOFF'))
  const b=selectMastery('Run long-running batch job polling with a retry budget and cancellation')
  assert.ok(b.titles.includes('CONNECTOR RUNTIME LIMITS AND TASK LIFECYCLE'))
  assert.ok(!selectMastery('write a polite email to my manager').titles.includes('CHALLENGE-AWARE VERIFICATION HANDOFF'))
  assert.ok(library.includes('CHALLENGE-AWARE VERIFICATION HANDOFF')&&library.includes('CONNECTOR RUNTIME LIMITS AND TASK LIFECYCLE'))
  assert.ok(!/2captcha/i.test(library),'library must not name a registry source')
})

test('routing benchmark meets the fixed precision and recall thresholds',async()=>{
 const b=await import('../../scripts/ghost-routing-benchmark.mjs')
 const r=b.run(selectMastery)
 assert.ok(r.passed/r.cases>=b.THRESHOLDS.passRate,JSON.stringify(r.failures))
 assert.ok(r.recall>=b.THRESHOLDS.recall)
 assert.ok(r.forbiddenAvoided>=b.THRESHOLDS.forbiddenAvoided)
 // The reported misroute: a payment-retry refactor is engineering, not AI-provider work.
 assert.deepEqual(selectMastery('refactor our Express order service so payment retries are idempotent, keep the public API unchanged').domains,['engineering'])
})

test('original SVG work receives contextual approval contract without affecting plain questions',()=>{
 const result=compileMastery('Create an original SVG icon family for a banking dashboard',library)
 assert.ok(result.library.includes('CONTEXTUAL ORIGINAL SVG AND APPROVAL'))
 assert.ok(selectMastery('Buat ikon SVG untuk aplikasi').titles.includes('CONTEXTUAL ORIGINAL SVG AND APPROVAL'))
 assert.equal(selectMastery('Translate hello').domains.length,0)
})

test('knowledge review adaptations activate without upstream retrieval',()=>{
 for(const [draft,title] of [['Plan a theme migration for our existing website','APPROVED THEME AND BRAND ROLE MIGRATION'],['Test local web app readiness with Playwright','BROWSER READINESS AND OWNED PROCESS LIFECYCLE']])assert.ok(compileMastery(draft,library).library.includes(title))
 assert.equal(selectMastery('Translate hello').domains.length,0)
})

test('visual, component and content build contracts are routed locally',()=>{
 for(const [draft,title] of [["Create a parametric SVG icon family","MULTIDIMENSIONAL ORIGINAL VISUAL CONTRACT"],["Build an accessible combobox and data grid","STATEFUL COMPONENT AND THEME CONTRACTS"],["Build a static site with content collections","VERSIONED CONTENT BUILD AND INVALIDATION"],["Buat ikon website dengan seni jepang sumi-e","EAST ASIAN ORIGINAL ART DIRECTION"],["Add the Sakuga crater dropzone to my app from sakuga-vfx.vercel.app","BUNDLED GENGA FX COMPONENTS"]])assert.ok(compileMastery(draft,library).library.includes(title))
 assert.equal(selectMastery('Translate hello').domains.length,0)
})

test('reference cinematic directions are routed without pretending to observe a site',()=>{
 for(const draft of ['Build cinematic interaction like https://example.invalid/demo','Buat animasi referensi sesuai website referensi','Create procedural VFX with reference fidelity']){
  const r=compileMastery(draft,library);assert.ok(r.library.includes('REFERENCE DRIVEN CINEMATIC FIDELITY'));assert.ok(r.library.includes('If observation is unavailable'))
 }
 assert.equal(selectMastery('Translate hello').domains.length,0)
})

test('layered VFX plan method is available without unrelated prompt execution',()=>{
 const r=compileMastery('Create original cinematic interaction and procedural VFX',library)
 assert.ok(r.library.includes('LAYERED CINEMATIC MOTION PLAN GENERATION'));assert.ok(r.library.includes('deterministic seeds'))
 assert.equal(selectMastery('Translate hello').domains.length,0)
})
test('EN and ID project icon briefs select the same contract across native handoffs',async()=>{
 const {compileMastery:native}=await import('../GhostPrompts/hooks/mastery-router.ts')
 const other=readFileSync(new URL('../GhostPrompts/skills/ghost/references/mastery.md',import.meta.url),'utf8')
 for(const brief of ['Project SVG icon preview for a tidal recorder','Buat pratinjau ikon sensor pasang surut']){
  const a=compileMastery(brief,library),b=native(brief,other)
  assert.equal(a.mode,'selected')
  assert.deepEqual(a,b)
  for(const phrase of ['revision hash','16, 20, 24, 32 and 48','installed hash','Export consent'])assert.ok(b.library.includes(phrase))
  assert.deepEqual(compileMastery(brief,other),native(brief,library))
 }
})
