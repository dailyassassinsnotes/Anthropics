# Dropzone

A file dropzone with levitating 3D rocks on hover and a Yutapon crater slam on drop.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/dropzone/
```

`?embed=1` hides the heading and hint.

## Use it

`dropzone.js` is the whole component: one file, no dependencies.

```html
<script src="dropzone.js"></script>
<sakuga-dropzone></sakuga-dropzone>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/dropzone
```

| attribute | what it sets | default |
|---|---|---|
| `label` | Prompt shown inside the drop box | Drop file here |
| `accept` | File input accept filter | any |

- **Event:** listens on `change`.
- **Sound effects:** ゴゴゴゴ on drag-over, ドゴォン!! on drop.
