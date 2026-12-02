import { expect, test } from 'claude-code/testing'

import { GHOST_SYSTEM } from '../hooks/core'
import { go } from './band'

const USAGE = { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }
const answered = (text: string) => ({ value: { isAnswered: true, text, usage: USAGE } })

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

const pane = { plugin: 'ghost', surface: 'desktop', component: 'Pane', requestId: 'ghost', props: {} } as const

test('2.5.2: each model request is shown in the Ghost pane as sent, secrets hidden, and nothing waits on it', async ($, on) => {
  const secret = ['sk', 'ant', 'api03', 'ABCDEFGHIJKLMNOPQRSTUVWX'].join('-') // built at runtime: no key-shaped literal in the repo
  const draft = `make a site, key ${secret}`
  let box = draft
  const sent: string[] = []
  const opened: string[] = []
  on('prompt.read', () => ({ value: { text: box, cursor: box.length } }))
  on('prompt.fill', (_, e) => {
    box = e.text
    return { isFilled: true }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.status', () => ({ value: undefined }))
  // A pane that cannot open must not stop the run: the preview is a preview only.
  on('ui.open', (_, e) => {
    opened.push(e.id)
    throw new Error('no pane here')
  })
  on('model.complete', (_, e) => {
    sent.push(String(e.prompt))
    return answered('<prompt>better</prompt><notes>roles: designer</notes>')
  })

  const ui = await $.ui.mount(band)
  await go(ui)
  // The run went through although no pane could open: one request, one preview.
  expect(box).toBe('better')
  expect(sent.length).toBe(1)
  expect(opened).toEqual(['ghost'])
  await ui.unmount()

  const view = await $.ui.mount(pane)
  const codes = (await view.findAll({ type: 'Code' })).map(c => String(c.props['source']))
  // The request, exactly as it went to the model, and the system prompt under it.
  expect(codes.includes(sent[0] ?? '')).toBe(true)
  expect(codes.includes(GHOST_SYSTEM)).toBe(true)
  expect(codes.some(c => c.includes(secret) && c !== draft && c !== box)).toBe(false)
  expect(sent.some(s => s.includes(secret))).toBe(false)
  // The preview stands under the result and the original draft, the system prompt last.
  expect(codes.indexOf(sent[0] ?? '')).toBe(2)
  expect(codes.indexOf(GHOST_SYSTEM)).toBe(3)
  await view.unmount()
})
