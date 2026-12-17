# Combo-Slash Star Rating

A 5-star combo rating pill with wind-charge hover, a chained hot-pink Z-slash across stars, and a Gainax cross-nova gleam on 5.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/star-rating/
```

`?embed=1` hides the heading and hint.

## Use it

`star-rating.js` is the whole component: one file, no dependencies.

```html
<script src="star-rating.js"></script>
<sakuga-star-rating value="0"></sakuga-star-rating>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/star-rating
```

| attribute | what it sets | default |
|---|---|---|
| `value` | Selected star count (0–5) | 0 |

- **Event:** listens on `change`.
- **Sound effects:** シャキン! Z-slash chain, キラァン!! 5-star cross-nova.
