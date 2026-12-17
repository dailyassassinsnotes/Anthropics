import assert from 'node:assert/strict'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(fileURLToPath(new URL(p, root)), 'utf8')
const native = read('Mods/GhostPrompts/hooks/mastery.ts')
const match = native.match(/export const GHOST_MASTERY = (.+)\n/)
assert.ok(match, 'Missing native library')
const catalog = JSON.parse(match[1])
assert.equal(read('Mods/GhostCodex/skills/ghost/references/mastery.md'), catalog + '\n')
const core = read('Mods/GhostPrompts/hooks/core.ts')
assert.ok(core.includes("import { GHOST_MASTERY } from './mastery'"))
assert.ok(core.includes('${GHOST_MASTERY}'))
for (const tag of ['<questions>', '<prompt>', '<notes>']) assert.ok(core.includes(tag))
const manifest = JSON.parse(read('Mods/GhostCodex/.codex-plugin/plugin.json'))
assert.equal(manifest.skills, './skills/')
const marketplace = JSON.parse(read('.agents/plugins/marketplace.json'))
assert.equal(marketplace.plugins[0].source.path, './Mods/GhostCodex')
for (const id of ["delivery","engineering","visual","craft","web","providers","research","communication","design-system","exploration","focus","lean","knowledge-work","evaluation","trust","product","cinematic","software-analysis","assurance","release-engineering","prompt-lab","site-blueprint","motion-direction","procedural-studio","media-brief","domain-contract","connector-contract","continuity","runtime-review","generative-art","artifact-production","operations-analysis"]) {
  const skill = read('Mods/GhostCodex/skills/ghost-' + id + '/SKILL.md')
  assert.ok(skill.startsWith('---\nname: ghost-' + id + '\n'))
}
const upstream = JSON.parse(read('Mods/GhostPrompts/research/upstream.json'))
assert.equal(upstream.sources.length, 63)
assert.equal(new Set(upstream.sources.map(s => s.repo.toLowerCase())).size, 63)
assert.equal(upstream.sources.filter(s => s.reviewMode === 'defensive-only').length, 11)
for (const s of upstream.sources) assert.ok(['main','HEAD'].includes(s.branch))
for (const source of upstream.sources) assert.match(source.sha, /^[a-f0-9]{40}$/)
console.log('Ghost mastery: native/portable parity, protocol, manifests, skill presence and reference pins verified.')
assert.ok(catalog.includes("PRODUCT DESIGN SYSTEMS"))
assert.ok(catalog.includes("DIVERGENT EXPLORATION AND EVIDENCE"))
assert.ok(catalog.includes("ACTIONABLE FOCUS AND CONTINUITY"))
assert.ok(catalog.includes("MINIMAL COMPLETE ENGINEERING"))
assert.ok(catalog.includes("KNOWLEDGE WORK AND ARTIFACT DELIVERY"))
assert.ok(catalog.includes("SKILL AND PROMPT EVALUATION"))
assert.ok(catalog.includes("TRUST BOUNDARIES AND DEFENSIVE ROBUSTNESS"))

const evaluation = JSON.parse(read('Mods/GhostPrompts/research/evaluation-cases.json'))
assert.equal(evaluation.status, 'not-run-live')
assert.equal(new Set(evaluation.cases.map(x=>x.id)).size, evaluation.cases.length)
for (const c of evaluation.cases) { assert.ok(c.draft && c.required.length && c.forbidden.length) }

const pathsUnder = dir => {
  const walk = (relative='') => fs.readdirSync(new URL(dir+'/'+relative,root),{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(relative+d.name+'/'):d.isFile()?[relative+d.name]:[])
  return walk().sort()
}
const portablePaths=pathsUnder('Mods/GhostCodex/skills')
const nativePaths=pathsUnder('Mods/GhostPrompts/skills')
assert.deepEqual(nativePaths,portablePaths)
for(const name of portablePaths)assert.equal(read('Mods/GhostPrompts/skills/'+name),read('Mods/GhostCodex/skills/'+name))
assert.ok(portablePaths.filter(p=>p.endsWith('/SKILL.md')).length>=34)
assert.ok(!portablePaths.includes('ghost-evaluation-design/SKILL.md'),'Retired duplicate must not ship')
assert.ok(read('Mods/GhostCodex/skills/ghost-evaluation/SKILL.md').includes('positive and negative trigger cases'))
for(const title of ['END-TO-END COMPLETION CONTRACT','PHYSICS AND NUMERICAL MODEL','RENDERING AND VISUAL QUALITY','CAMERA AND INTERACTION'])assert.ok(catalog.includes(title),'Missing shared contract: '+title)
assert.equal(JSON.parse(read('Mods/GhostPrompts/.claude-plugin/plugin.json')).version,manifest.version)
console.log('Both native plugin packages contain all '+portablePaths.filter(p=>p.endsWith('/SKILL.md')).length+' identical skill entry points and full shared completion contract.')
assert.ok(catalog.includes("PRODUCT EXPERIENCE AND EDITABLE DELIVERY"))
assert.ok(catalog.includes("CINEMATIC MOTION AND MEDIA PRODUCTION"))
assert.ok(catalog.includes("AUTHORIZED SOFTWARE UNDERSTANDING"))
assert.ok(catalog.includes("DEFENSIVE ASSURANCE AND EVIDENCE"))
assert.ok(catalog.includes("SPECIFICATION TO RELEASE"))
assert.ok(catalog.includes("PROMPT PRODUCT AND DATA EVALUATION"))

// References belong to research records, not the prompt runtime.
for (const source of upstream.sources) assert.ok(!catalog.includes(source.repo))
assert.ok(catalog.includes("WEBSITE BUILD BLUEPRINT"))
assert.ok(catalog.includes("MOTION SYSTEM AND SHOT CONTINUITY"))
assert.ok(catalog.includes("PROCEDURAL GRAPHICS AND INTERACTIVE DEMONSTRATORS"))
assert.ok(catalog.includes("MULTIMODAL CREATIVE BRIEF AND REUSABLE VARIABLES"))
assert.ok(catalog.includes("SKILL AND PROMPT EVALUATION"))

const productResearch = read('Mods/GhostPrompts/research/product-research.md')
assert.ok(!/https?:\/\//i.test(productResearch), 'Public product research must not list external URLs')
for (const text of [catalog, ...nativePaths.map(name=>read('Mods/GhostPrompts/skills/'+name))]) {
  assert.ok(!/https?:\/\/(?:[\w-]+\.)?(?:uichemy\.com|youmind\.com|b12\.io|dribbble\.com|promptbase\.com|huggingface\.co)\b/i.test(text), 'Research source URL leaked into runtime skills')
}
for (const file of ['Mods/GhostPrompts/hooks/core.ts','Mods/GhostBridge/engine.mjs']) assert.ok(!read(file).includes('upstream.json'), 'Runtime must not read monitoring registry')
assert.ok(catalog.includes("DOMAIN CONTRACT AND SPECIFICATION REVIEW"))
assert.ok(catalog.includes("API AND CONNECTOR CONTRACT ENGINEERING"))
assert.ok(catalog.includes("CONTEXT CONTINUITY AND BOUNDED EXPLORATION"))
assert.ok(catalog.includes("REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION"))
assert.ok(catalog.includes("ORIGINAL GENERATIVE ART AND BRAND PRODUCTION"))
assert.ok(catalog.includes("EDITABLE DOCUMENT AND DATA ARTIFACT PRODUCTION"))
assert.ok(catalog.includes("PROFESSIONAL OPERATIONS AND QUANTITATIVE ANALYSIS"))

const inventory = JSON.parse(read('Mods/GhostPrompts/research/capability-inventory.json'))
const mapping = JSON.parse(read('Mods/GhostPrompts/research/capability-adaptations.json'))
assert.equal(inventory.records.length,19) // preserve the historical R01–R19 inventory
const reviewedKeys = new Set()
for (const [i, record] of inventory.records.entries()) {
  assert.equal(record.id,'R'+String(i+1).padStart(2,'0'))
  // Inventory is a historical snapshot. A newer pin is a review gap, not a false claim of review.
  assert.match(record.revision,/^[a-f0-9]{40}$/)
  assert.equal(record.mode==='defensive-only',upstream.sources[i].reviewMode==='defensive-only')
  if(record.mode!=='adaptation') { assert.equal(record.files.length,0); continue }
  assert.equal(record.files.length,record.uniqueBlobs)
  assert.equal(record.files.flatMap(x=>x.paths).length,record.candidatePaths)
  assert.equal(new Set(record.files.map(x=>x.blob)).size,record.uniqueBlobs)
  for (const file of record.files) {
    assert.match(file.blob,/^[a-f0-9]{40}$/)
    assert.ok(['pending','excerpt-reviewed'].includes(file.status))
    assert.equal(file.status==='excerpt-reviewed',file.reviewedPaths.length>0)
    for(const p of file.reviewedPaths) {assert.ok(file.paths.includes(p));reviewedKeys.add(record.id+':'+p)}
  }
}
const covered = new Set()
for(const item of mapping.items) {
  const key=item.source+':'+item.path
  assert.ok(reviewedKeys.has(key),'Unreviewed source cannot be marked adapted')
  assert.ok(!covered.has(key),'Duplicate adaptation record')
  covered.add(key)
  assert.ok(item.skills.length>0)
  for(const skill of item.skills) assert.ok(portablePaths.includes(skill+'/SKILL.md'))
}
assert.deepEqual(covered,reviewedKeys)
console.log('Coverage audit: '+reviewedKeys.size+' reviewed excerpts mapped to local skill files; remaining candidates are pending, not implemented.')

// Static adaptations must reach every host, not only the research ledger.
for (const [id,title] of [["ghost-domain-contract","SPECIFICATION GRAPH AND CHANGE REVIEW"],["ghost-continuity","TIMESTAMPED HANDOFF AND HOST CONTEXT COMPATIBILITY"],["ghost-connector-contract","PROVIDER HARNESS AND MULTIMODAL API VERIFICATION"],["ghost-design-system","DENSITY AND MULTILINGUAL DESIGN VALIDATION"],["ghost-runtime-review","MEASURED PERFORMANCE AND REGRESSION BUDGETS"]]) {
  assert.ok(catalog.includes(title), title)
  assert.ok(read('Mods/GhostCodex/skills/'+id+'/SKILL.md').includes(title),id)
}
const deltaAudit=JSON.parse(read('Mods/GhostPrompts/research/upstream-delta-audit.json'))
assert.equal(deltaAudit.records.length,11)
for(const record of deltaAudit.records){
  const source=upstream.sources.find(s=>s.repo===record.repo)
  assert.ok(source && source.sha===record.base)
  assert.match(record.head,/^[a-f0-9]{40}$/)
  if(source.reviewMode==='defensive-only')assert.equal(record.decision,'metadata-only')
  for(const id of record.skills)assert.ok(portablePaths.includes(id+'/SKILL.md'))
}

const compiled=JSON.parse(read('Mods/GhostPrompts/research/compiled-capabilities.json'))
const rules=JSON.parse(read('scripts/ghost-capability-rules.json')).rules
assert.equal(new Set(compiled.records.map(x=>x.id)).size,compiled.records.length)
for(const rec of compiled.records){
  const r=rec.method==='semantic-draft'?rec:rules.find(x=>x.id===rec.id)
  assert.ok(r);assert.ok(catalog.includes(r.title))
  if(rec.owner){
    assert.match(rec.owner,/^ghost-[a-z0-9-]+$/)
    assert.match(rec.reference,/^references\/[a-z0-9-]+\.md$/)
    const path='skills/'+rec.owner+'/'+rec.reference
    assert.ok(read('Mods/GhostCodex/'+path).includes(r.body))
    assert.equal(read('Mods/GhostPrompts/'+path),read('Mods/GhostCodex/'+path))
    assert.ok(read('Mods/GhostCodex/skills/'+rec.owner+'/SKILL.md').includes(rec.reference))
    assert.ok(!portablePaths.includes(r.id+'/SKILL.md'),'Consolidated method must not create a duplicate native skill')
  }else assert.ok(read('Mods/GhostCodex/skills/'+r.id+'/SKILL.md').includes(r.body))
  if(rec.method==='semantic-draft'){
    assert.match(rec.id,/^ghost-research-[a-f0-9]{16}$/)
    assert.match(rec.patchSha256,/^[a-f0-9]{64}$/)
    assert.ok(Array.isArray(rec.checks)&&rec.checks.length>=2)
    for(const item of rec.checks)assert.ok(catalog.includes(item))
  }
}

assert.ok(read('Mods/GhostPrompts/hooks/release-version.ts').includes("GHOST_VERSION = '"+manifest.version+"'"),'Loaded update version must match both native manifests')

const expanded = JSON.parse(read('Mods/GhostPrompts/research/expanded-source-inventory.json'))
assert.equal(expanded.records.length,31)
assert.equal(expanded.references.length,13)
assert.equal(expanded.alreadyRegistered.length,1)
for (const [i, r] of expanded.records.entries()) {
  const source=upstream.sources[i+19]
  assert.equal(source.repo,r.repo)
  assert.equal(source.sha,r.sha)
  assert.equal(source.reviewMode,r.reviewMode)
  assert.equal(source.baselineKind,'observed')
  assert.equal(r.status,'pending-full-review')
  if(r.reviewMode==='defensive-only')assert.equal(r.skills.length,0)
  for(const id of r.skills)assert.ok(portablePaths.includes(id+'/SKILL.md'))
}
for(const r of expanded.references)for(const id of r.skills)assert.ok(portablePaths.includes(id+'/SKILL.md'))

const expansionReview=JSON.parse(read('Mods/GhostPrompts/research/expansion-method-review.json'))
for(const r of expansionReview.records){
 const src=upstream.sources.find(s=>s.repo===r.repo)
 assert.ok(src&&src.sha===r.revision&&src.reviewMode==='adaptation')
 assert.match(r.blob,/^[a-f0-9]{40}$/)
 assert.ok(catalog.includes(r.title))
 assert.ok(portablePaths.includes(r.id+'/SKILL.md'))
 assert.ok(evaluation.cases.some(c=>c.id===r.fixture))
}

const dec08=JSON.parse(read('Mods/GhostPrompts/research/expansion-dec08.json'))
assert.equal(dec08.repositories.length,5)
assert.equal(dec08.web.length,2)
assert.equal(dec08.adaptations.length,6)
for(const r of dec08.repositories){
 const src=upstream.sources.find(s=>s.repo===r.repo)
 assert.ok(src&&src.sha===r.sha&&src.reviewMode===r.mode)
 assert.equal(src.baselineKind,'observed')
 if(r.mode==='defensive-only'){assert.equal(r.skill,null);assert.equal(r.blob,undefined)}
 else assert.match(r.blob,/^[a-f0-9]{40}$/)
}
for(const r of dec08.adaptations){
 assert.ok(catalog.includes(r.title)&&catalog.includes(r.method))
 assert.ok(read('Mods/GhostCodex/skills/'+r.id+'/SKILL.md').includes(r.method))
 assert.ok(evaluation.cases.some(c=>c.id===r.fixture))
}

const unslop=JSON.parse(read('Mods/GhostPrompts/research/unslop-method-review.json'))
const unslopSource=upstream.sources.find(s=>s.repo===unslop.source)
assert.ok(unslopSource&&unslopSource.sha===unslop.revision&&unslopSource.license==='MIT'&&unslopSource.reviewMode==='adaptation')
assert.equal(unslopSource.baselineKind,'observed')
assert.equal(unslop.adaptations.length,3)
assert.equal(new Set(unslop.reviewed.map(r=>r.path)).size,unslop.reviewed.length)
for(const r of unslop.reviewed)assert.match(r.blob,/^[a-f0-9]{40}$/)
for(const r of unslop.adaptations){
 assert.ok(catalog.includes(r.title)&&catalog.includes(r.method))
 assert.ok(read('Mods/GhostCodex/skills/'+r.id+'/SKILL.md').includes(r.method))
 assert.ok(evaluation.cases.some(c=>c.id===r.fixture))
}

const referenceRoot='Mods/GhostPrompts/research/reference-library/'
const referenceManifest=JSON.parse(read(referenceRoot+'manifest.json'))
assert.equal(referenceManifest.status,'partial-coverage')
const [skillIndex,designIndex]=referenceManifest.sources
const indexRows=skillIndex.shards.flatMap(s=>{const rows=JSON.parse(read(referenceRoot+s.file));assert.equal(rows.length,s.rows);return rows})
assert.equal(indexRows.length,skillIndex.rows)
assert.equal(new Set(indexRows.map(r=>r[2])).size,skillIndex.uniqueUrls)
assert.equal(new Set(indexRows.map(r=>r[0])).size,indexRows.length)
for(const r of indexRows){assert.ok(Number.isInteger(r[0])&&r[0]>0&&typeof r[1]==='string'&&/^https?:\/\//.test(r[2]))}
const designRows=JSON.parse(read(referenceRoot+designIndex.file))
assert.equal(designRows.websiteLinks.length,designIndex.websiteLinks)
assert.equal(designRows.repositoryFiles.length,designIndex.repositoryFiles)
assert.equal(new Set(designRows.repositoryFiles.map(r=>r[0])).size,designIndex.repositoryFiles)
for(const r of designRows.repositoryFiles){assert.match(r[0],/^design-md\/[^/]+\/DESIGN\.md$/);assert.match(r[1],/^[a-f0-9]{40}$/);assert.ok(Number.isInteger(r[2])&&r[2]>0)}
for(const src of referenceManifest.sources){assert.ok(upstream.sources.some(s=>s.repo===src.repo&&s.sha===src.revision&&s.reviewMode==='metadata-only'));assert.equal(src.entryState,'indexed-only')}

const referenceIndex=JSON.parse(read('Mods/GhostCodex/skills/ghost/references/reference-index.json'))
const compiledReferenceCards=JSON.parse(read('Mods/GhostBridge/mastery-router.mjs').match(/const referenceCards = (.+)\n/)[1])
assert.equal(referenceIndex.length,referenceManifest.cards.count)
assert.equal(new Set(referenceIndex.map(r=>r.id)).size,referenceIndex.length)
assert.deepEqual(referenceIndex.map(r=>[r.id,r.trigger,read('Mods/GhostCodex/skills/ghost/references/'+r.file).trimEnd()]),compiledReferenceCards)
assert.ok(compiledReferenceCards.every(r=>r[2].length>200&&!/https?:/.test(r[2])))
assert.ok(core.includes('referenceHint(draft)'))

// Historical art pilot: canonical ownership, local card parity and evaluation evidence.
const historical=JSON.parse(read('Mods/GhostPrompts/research/historical-art-review.json'))
assert.equal(historical.status,'partial-coverage')
for(const r of historical.methods){
 assert.ok(read('Mods/GhostCodex/skills/'+r.owner+'/SKILL.md').includes(r.method))
 assert.ok(evaluation.cases.some(c=>c.id===r.fixture))
}
assert.ok(referenceIndex.some(r=>r.id==='historical-art-composition'))
assert.ok(compiledReferenceCards.some(r=>r[0]==='historical-art-composition'&&r[2]===historical.methods[0].method))

// Cumulative source review batch: exact local ownership and evidence, not a catalog-count claim.
const batch02=JSON.parse(read('Mods/GhostPrompts/research/capability-batch-dec08-02.json'))
assert.equal(batch02.records.length,5)
assert.equal(new Set(batch02.records.map(r=>r.blob)).size,batch02.records.length)
for(const r of batch02.records){
 assert.ok(portablePaths.includes(r.owner+'/SKILL.md'))
 assert.ok(read('Mods/GhostCodex/skills/'+r.owner+'/SKILL.md').includes(r.method))
 assert.ok(catalog.includes(r.title)&&catalog.includes(r.method))
 assert.ok(evaluation.cases.some(c=>c.id===r.fixture))
}
