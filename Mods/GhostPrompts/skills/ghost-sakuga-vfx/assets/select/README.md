# Select Dropdown

A dropdown that slices open along the seam with a katana crescent, fans out on smear frames, and claps shut with a smoke ring.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/select/
```

`?embed=1` hides the heading and hint.

## Use it

`select.js` is the whole component: one file, no dependencies.

```html
<script src="select.js"></script>
<sakuga-select placeholder="Choose model"><option value="flash">Flash</option><option value="pro">Pro</option><option value="ultra">Ultra</option></sakuga-select>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/select
```

| attribute | what it sets | default |
|---|---|---|
| `placeholder` | Placeholder label before a choice is picked | Choose… |
| `value` | Currently selected option value |  |

- **Event:** listens on `change`.
- **Sound effects:** シュパッ! seam slash, パタパタ cascade, パチン! snap pick.
