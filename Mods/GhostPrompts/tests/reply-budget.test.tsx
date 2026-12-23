import { expect, test } from 'claude-code/testing'

import { go } from './band'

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

const usage = (output_tokens: number) => ({
  input_tokens: 1,
  output_tokens,
  cache_creation_input_tokens: 0,
  cache_read_input_tokens: 0,
})

const DRAFT = 'Audit the security of our live system before the release. '

for (const [name, length, reply, spent, expected] of [
  ['a long draft that used its whole reply cap', 20_000, undefined, 1, 'ran out of room'],
  ['a result cut before its closing tag', 200, '<prompt>\nhalf of it', 1, 'ran out of room'],
  ['a reply declined with no text', 200, undefined, 0, 'safety filter'],
] as const) {
  test(`${name} is named for what it is, asked once, with the draft untouched`, async ($, on) => {
    const draft = DRAFT.repeat(Math.ceil(length / DRAFT.length))
    const toasts: string[] = []
    const fills: string[] = []
    const asks: { prompt: string; maxTokens?: number; effort?: string }[] = []
    on('prompt.read', () => ({ value: { text: draft, cursor: draft.length } }))
    on('prompt.fill', (_, e) => {
      fills.push(e.text)
      return { isFilled: true }
    })
    on('ui.toast', (_, e) => {
      toasts.push(String(e.text))
      return { value: undefined }
    })
    on('ui.status', () => ({ value: undefined }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('model.complete', (_, e) => {
      asks.push(e as unknown as { prompt: string; maxTokens?: number; effort?: string })
      const cap = (e as unknown as { maxTokens: number }).maxTokens
      return {
        value:
          reply === undefined
            ? { isAnswered: false, reason: 'empty-reply', usage: usage(cap * spent) }
            : { isAnswered: true, text: reply, usage: usage(cap * spent) },
      }
    })
    const ui = await $.ui.mount(band)
    await go(ui)
    expect(asks.length).toBe(1)
    expect(asks[0]?.effort).toBe('medium')
    // The person's own words go out as written: nothing is swapped for a milder term.
    expect(asks[0]?.prompt.includes(draft)).toBe(true)
    if (length > 10_000) expect((asks[0]?.maxTokens ?? 0) > 13_000).toBe(true)
    expect(toasts.some(t => t.includes(expected) && t.includes('Your draft is unchanged'))).toBe(true)
    expect(toasts.some(t => t.includes('without words like'))).toBe(false)
    expect(fills).toEqual([])
    await ui.unmount()
  })
}
