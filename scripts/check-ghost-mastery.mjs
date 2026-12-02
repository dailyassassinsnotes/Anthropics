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
for (const id of ["delivery","engineering","visual","craft","web","providers","research","communication","design-system","exploration","focus","lean","knowledge-work","evaluation","trust","product","cinematic","software-analysis","assurance","release-engineering","prompt-lab"]) {
  const skill = read('Mods/GhostCodex/skills/ghost-' + id + '/SKILL.md')
  assert.ok(skill.startsWith('---\nname: ghost-' + id + '\n'))
}
const upstream = JSON.parse(read('Mods/GhostPrompts/research/upstream.json'))
assert.equal(upstream.sources.length, 19)
assert.equal(new Set(upstream.sources.map(s => s.repo.toLowerCase())).size, 19)
assert.equal(upstream.sources.filter(s => s.reviewMode === 'defensive-only').length, 7)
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
assert.equal(portablePaths.filter(p=>p.endsWith('/SKILL.md')).length,22)
for(const title of ['END-TO-END COMPLETION CONTRACT','PHYSICS AND NUMERICAL MODEL','RENDERING AND VISUAL QUALITY','CAMERA AND INTERACTION'])assert.ok(catalog.includes(title),'Missing shared contract: '+title)
assert.equal(JSON.parse(read('Mods/GhostPrompts/.claude-plugin/plugin.json')).version,manifest.version)
console.log('Both native plugin packages contain all 22 identical skill entry points and full shared completion contract.')
assert.ok(catalog.includes("PRODUCT EXPERIENCE AND EDITABLE DELIVERY"))
assert.ok(catalog.includes("CINEMATIC MOTION AND MEDIA PRODUCTION"))
assert.ok(catalog.includes("AUTHORIZED SOFTWARE UNDERSTANDING"))
assert.ok(catalog.includes("DEFENSIVE ASSURANCE AND EVIDENCE"))
assert.ok(catalog.includes("SPECIFICATION TO RELEASE"))
assert.ok(catalog.includes("PROMPT PRODUCT AND DATA EVALUATION"))

// References belong to research records, not the prompt runtime.
for (const source of upstream.sources) assert.ok(!catalog.includes(source.repo))
