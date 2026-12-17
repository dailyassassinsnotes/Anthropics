# Pull-to-Refresh

A feed header that stretches into one elastic liquid silhouette when pulled down, snapping back with surrounding water splashes.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/pull-refresh/
```

`?embed=1` hides the heading and hint.

## Use it

`pull-refresh.js` is the whole component: one file, no dependencies.

```html
<script src="pull-refresh.js"></script>
<sakuga-pull-refresh></sakuga-pull-refresh>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/pull-refresh
```

- **Event:** listens on `refresh`.
- **Sound effects:** バシャッ! surrounding liquid splash burst on release.
