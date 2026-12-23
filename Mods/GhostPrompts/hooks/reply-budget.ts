// How much room one reply gets, and what a reply without a usable result means.
// A long draft needs a long reply: a fixed cap let the model run out of room
// before it wrote a word, which looked the same as a declined request.

export const MIN_REPLY_TOKENS = 8192
export const MAX_REPLY_TOKENS = 32_000

/** Reply cap for a request of `chars` characters: the rewrite plus room to think. */
export function replyBudget(chars: number): number {
  const wanted = Math.ceil((4096 + chars / 2) / 1024) * 1024
  return Math.min(MAX_REPLY_TOKENS, Math.max(MIN_REPLY_TOKENS, wanted))
}

/** A longer reply takes longer to write: 2 minutes, up to 8. */
export function replyTimeout(tokens: number): number {
  return Math.min(480_000, 120_000 + Math.max(0, tokens - MIN_REPLY_TOKENS) * 16)
}

/** True when the reply stopped because its cap was used up. */
export function ranOutOfRoom(outputTokens: number, cap: number): boolean {
  return outputTokens >= cap * 0.98
}

export const NO_ROOM_ERROR =
  'the reply ran out of room before the prompt was finished. This is a length limit, not a problem with your wording. Split the draft into smaller parts and improve them one at a time'

// Ghost says what happened and stops. It never swaps words or sends the request
// elsewhere to get past a declined reply; the person decides what to clarify.
export const NO_TEXT_ERROR =
  "the model returned no text. Its safety filter may have declined this request, sometimes by mistake; Ghost cannot see the reason. Keep your own words and add the missing context: whose system it is, what the work is for, and what must not change. A long draft can also be improved in smaller parts"
