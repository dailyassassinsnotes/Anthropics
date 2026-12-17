# Ground-Slam Dialog

A modal dialog that sky-drops on a vertical smear into a Yoshinari smoke crater and zips away as a unified 3D blade.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/dialog/
```

`?embed=1` hides the heading and hint.

## Use it

`dialog.js` is the whole component: one file, no dependencies.

```html
<script src="dialog.js"></script>
<sakuga-dialog heading="Deploy release?"></sakuga-dialog>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/dialog
```

| attribute | what it sets | default |
|---|---|---|
| `heading` | Dialog title text | Confirm action? |
| `open` | Opens dialog when present | off |

- **Event:** listens on `close`.
- **Sound effects:** ヒュン! sky-drop, ズドン! crater slam, シュッ! 3D blade zip-up.
