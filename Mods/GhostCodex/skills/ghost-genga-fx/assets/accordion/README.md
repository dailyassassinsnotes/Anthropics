# Cape-Whip Accordion

A folding accordion that cracks open with a cape-whip unfold and twin curling wind ribbons, then claps crisply shut.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/accordion/
```

`?embed=1` hides the heading and hint.

## Use it

`accordion.js` is the whole component: one file, no dependencies.

```html
<script src="accordion.js"></script>
<sakuga-accordion heading="Tool trace · 3 steps"></sakuga-accordion>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/accordion
```

| attribute | what it sets | default |
|---|---|---|
| `heading` | Header label text | Details |
| `open` | Starts expanded when present | off |

- **Event:** listens on `toggle`.
- **Sound effects:** シュッ! crack open, バサッ! cape unfold, パチン! snap shut.
