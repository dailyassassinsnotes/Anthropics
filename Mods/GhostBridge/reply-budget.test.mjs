import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { improve } from './engine.mjs'
import * as bridge from './reply-budget.mjs'
import * as native from '../GhostPrompts/hooks/reply-budget.ts'
import { compileMastery } from './mastery-router.mjs'

const config = { openai: { key: 'x', model: 'o' }, anthropic: { key: 'y', model: 'a' } }
const run = async (primary, data, draft = 'Audit the security of our live system before the release') => {
  const bodies = []
  const fetcher = async (_, options) => { bodies.push(JSON.parse(options.body)); return new Response(JSON.stringify(data)) }
  const error = await improve({ draft, primary, fallback: true }, config, fetcher).then(() => null, e => e)
  return { bodies, error }
}

test('both hosts give the same bounded room for the same request', () => {
  for (const n of [0, 100, 8191, 20_000, 60_000, 1e6]) {
    const cap = bridge.replyBudget(n)
    assert.equal(cap, native.replyBudget(n))
    assert.equal(bridge.replyTimeout(cap), native.replyTimeout(cap))
    assert.ok(cap >= 8192 && cap <= 32_000 && bridge.replyTimeout(cap) <= 480_000)
  }
  assert.ok(bridge.replyBudget(20_000) > 13_000)
  for (const k of ['NO_ROOM_ERROR', 'NO_TEXT_ERROR']) assert.equal(bridge[k], native[k])
})

test('an output limit and a declined request are told apart and never sent on to the other provider', async () => {
  for (const [primary, data, expected] of [
    ['anthropic', { stop_reason: 'max_tokens', content: [] }, /ran out of room/],
    ['anthropic', { stop_reason: 'refusal', content: [] }, /safety filter/],
    ['openai', { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } }, /ran out of room/],
    ['openai', { status: 'incomplete', incomplete_details: { reason: 'content_filter' } }, /safety filter/],
  ]) {
    const { bodies, error } = await run(primary, data)
    assert.match(error.message, expected)
    assert.equal(bodies.length, 1)
    assert.match(JSON.stringify(bodies[0]), /security of our live system before the release/)
  }
})

test('a long draft gets a larger reply cap from either provider', async () => {
  const draft = 'Improve the release notes. '.repeat(800)
  assert.ok((await run('anthropic', {}, draft)).bodies[0].max_tokens > 13_000)
  assert.ok((await run('openai', {}, draft)).bodies[0].max_output_tokens > 13_000)
})

test('purpose guidance reaches focused and full requests', () => {
  const library = readFileSync(new URL('../GhostCodex/skills/ghost/references/mastery.md', import.meta.url), 'utf8')
  const focused = compileMastery('Create a pixel art sprite atlas with six frames', library)
  assert.equal(focused.mode, 'selected')
  for (const text of [focused.library, compileMastery('Translate hello', library).library]) {
    assert.match(text, /PURPOSE BEFORE KEYWORDS/)
    assert.match(text, /never invent permission/)
    assert.match(text, /CURRENT CLAUDE MODELS AND UNAMBIGUOUS PROMPTS/)
    assert.match(text, /Do not reword a declined request/)
  }
})

test('a declined request names the category the provider reported, and only a plain one', async () => {
  const refuse = category => run('anthropic', { stop_reason: 'refusal', stop_details: { type: 'refusal', category }, content: [] })
  assert.match((await refuse('cyber')).error.message, /Reported category: cyber\.$/)
  for (const odd of [null, '<b>x</b>', 7]) assert.doesNotMatch((await refuse(odd)).error.message, /Reported category/)
})
