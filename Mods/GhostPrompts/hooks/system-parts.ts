// The engine draws at most 100,000 characters of text in one pane. The system
// prompt preview is therefore shown in parts, so the mastery library can grow
// without the preview being cut off.

/** Characters of the system prompt shown at once in the Ghost pane. */
export const SYSTEM_PART_CHARS = 40_000

/** Largest mastery library Ghost accepts: 91,474 validated characters plus more than 200,000 of headroom. */
export const GHOST_LIBRARY_BUDGET = 300_000

/** Split text into consecutive parts of at most `size` characters, preferring a line break; joined they equal the input. */
export function systemParts(text: string, size = SYSTEM_PART_CHARS): string[] {
  if (text.length <= size) return [text]
  const parts: string[] = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(start + size, text.length)
    if (end < text.length) {
      const nl = text.lastIndexOf('\n', end - 1)
      if (nl > start + size / 2) end = nl + 1
    }
    parts.push(text.slice(start, end))
    start = end
  }
  return parts
}
