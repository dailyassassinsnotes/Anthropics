# Impact Copy Pill

A copy-to-clipboard pill that snaps into a 2-frame B&W impact flash starburst with diagonal slashes and 3D cubes.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/copy/
```

`?embed=1` hides the heading and hint.

## Use it

`copy.js` is the whole component: one file, no dependencies.

```html
<script src="copy.js"></script>
<sakuga-copy value="npm i sakuga-vfx"></sakuga-copy>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/copy
```

| attribute | what it sets | default |
|---|---|---|
| `value` | Text copied to clipboard | npm i sakuga-vfx |
| `label` | Optional display text (defaults to value) | value |

- **Event:** listens on `copy`.
- **Sound effects:** カシャッ! shutter impact flash + pink starburst.
