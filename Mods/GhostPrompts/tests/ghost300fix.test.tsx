import { expect, test } from 'claude-code/testing'

import { go } from './band'

const USAGE = { input_tokens: 1, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }

const band = {
  plugin: 'ghost',
  surface: 'desktop',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 9 },
    view: {},
  },
} as const

test('a reply with no text (the model was stopped by its safety filter) says so, leaves the draft and frees Ghost', async ($, on) => {
  let box = 'make the bank page look better'
  const toasts: string[] = []
  const fills: string[] = []
  let calls = 0
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    fills.push(e.text)
    box = e.text
    return { isFilled: true }
  })
  on('ui.toast', (_, e) => {
    toasts.push(String(e.text))
    return { value: undefined }
  })
  on('ui.status', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('model.complete', () => {
    calls += 1
    return { value: { isAnswered: false, reason: 'empty-reply', usage: USAGE } }
  })

  const ui = await $.ui.mount(band)
  await go(ui)
  expect(fills).toEqual([])
  expect(box).toBe('make the bank page look better')
  expect(toasts.some(t => t.includes('safety filter') && t.includes('Your draft is unchanged'))).toBe(true)
  // Ghost is free again: a second run starts (and fails the same way) instead of "already improving".
  await go(ui)
  expect(calls).toBe(2)
  expect(toasts.some(t => t.includes('already improving'))).toBe(false)
  await ui.unmount()
})

test('one refused command name does not stop the other commands from registering', async ($, on) => {
  const registered: string[] = []
  on('command.register', (_, e) => {
    if (e.name === 'ghost') throw new Error('"/ghost" refused: it is the plugin\'s /ghost:ghost')
    registered.push(e.name)
    return { value: { command: e.name } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  expect(registered).toEqual(['prompt-master', 'ghost-undo', 'ghost-crew', 'ghost-tips'])
})
