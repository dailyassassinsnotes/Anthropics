import { expect, test } from 'claude-code/testing'

import { GHOST_SYSTEM } from '../hooks/core'

test('rules: a plain question stays a few plain sentences, and the rule sits before the specialist library', async () => {
  const at = GHOST_SYSTEM.indexOf('- Plain questions (')
  expect(at > 0).toBe(true)
  expect(at < GHOST_SYSTEM.indexOf('GHOST MASTERY LIBRARY')).toBe(true)
  expect(GHOST_SYSTEM.includes('one to three plain sentences')).toBe(true)
  expect(GHOST_SYSTEM.includes('a plain question stays one to three sentences')).toBe(true)
})

test('rules: push, tag, publish and deploy name their target and stop for confirmation; a written spec is reviewed before building', async () => {
  expect(GHOST_SYSTEM.includes('name the exact target (branch, remote, environment)')).toBe(true)
  expect(GHOST_SYSTEM.includes("stop for the user's confirmation before pushing to a shared or default branch")).toBe(true)
  expect(GHOST_SYSTEM.includes('reviews the specification before implementation starts')).toBe(true)
  // The output protocol is untouched.
  for (const tag of ['<questions>', '<prompt>', '<notes>']) expect(GHOST_SYSTEM.includes(tag)).toBe(true)
})
