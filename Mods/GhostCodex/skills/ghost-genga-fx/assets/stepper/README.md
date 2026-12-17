# Kinetic Stepper

A numeric counter whose digits launch upward or downward on stepped flat-lavender afterimage echoes and motion lines.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/stepper/
```

`?embed=1` hides the heading and hint.

## Use it

`stepper.js` is the whole component: one file, no dependencies.

```html
<script src="stepper.js"></script>
<sakuga-stepper value="4" min="0" max="99"></sakuga-stepper>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/stepper
```

| attribute | what it sets | default |
|---|---|---|
| `value` | Initial numeric value | 4 |
| `min` | Minimum value | 0 |
| `max` | Maximum value | 99 |

- **Event:** listens on `change`.
- **Sound effects:** カチャッ! crisp mechanical click + afterimage roll.
