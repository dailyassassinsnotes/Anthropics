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
for (const id of ["delivery","engineering","visual","craft","web","providers","research","communication"]) {
  const skill = read('Mods/GhostCodex/skills/ghost-' + id + '/SKILL.md')
  assert.ok(skill.startsWith('---\nname: ghost-' + id + '\n'))
}
const upstream = JSON.parse(read('Mods/GhostPrompts/research/upstream.json'))
assert.equal(upstream.sources.length, 3)
for (const source of upstream.sources) assert.match(source.sha, /^[a-f0-9]{40}$/)
console.log('Ghost mastery: native/portable parity, protocol, manifests, skill presence and reference pins verified.')
