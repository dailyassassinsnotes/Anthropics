# Flash-Step Segmented Bar

A segmented control whose pill dashes across three Shunpo flat-lavender afterimages and skids into place with brake dust.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/segmented/
```

`?embed=1` hides the heading and hint.

## Use it

`segmented.js` is the whole component: one file, no dependencies.

```html
<script src="segmented.js"></script>
<sakuga-segmented options="All,FX,Genga,UI"></sakuga-segmented>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/segmented
```

| attribute | what it sets | default |
|---|---|---|
| `options` | Comma-separated segment labels | All,FX,Genga,UI |
| `value` | Active segment label | first option |

- **Event:** listens on `change`.
- **Sound effects:** シュンッ! flash-step dash, キュッ! skid-brake dust.
