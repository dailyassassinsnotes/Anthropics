# Mecha-Lock Sortable List

A direct drag-and-drop sortable list with 3D lift, live-tracking hot-pink target brackets, hop-smearing siblings, and a mecha exhaust lock slam.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/sortable/
```

`?embed=1` hides the heading and hint.

## Use it

`sortable.js` is the whole component: one file, no dependencies.

```html
<script src="sortable.js"></script>
<sakuga-sortable></sakuga-sortable>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/sortable
```

- **Event:** listens on `reorder`.
- **Sound effects:** フワッ 3D lift, ガチャン!! mecha exhaust slot slam.
