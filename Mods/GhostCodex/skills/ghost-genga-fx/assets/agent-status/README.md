# AI Agent Status

A live AI agent status pill cycling from thinking aura to Kutsuna lightning tool calls, streaming speed-lines, and sparkle done.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/agent-status/
```

`?embed=1` hides the heading and hint.

## Use it

`agent-status.js` is the whole component: one file, no dependencies.

```html
<script src="agent-status.js"></script>
<sakuga-agent-status state="idle"></sakuga-agent-status>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/agent-status
```

| attribute | what it sets | default |
|---|---|---|
| `state` | idle | thinking | tool | streaming | done | idle |

- **Event:** listens on `statechange`.
- **Sound effects:** ゴゴゴゴ thinking, バチッ! tool call, シュババ streaming, キラッ! done.
