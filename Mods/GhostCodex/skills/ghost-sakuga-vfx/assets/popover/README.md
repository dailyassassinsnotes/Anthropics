# Ninja-Scroll Popover

An action popover that parts seam smoke into a lockstep 3D cylindrical scroll unfurl and rolls smoothly back up into a hollow smoke ring.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/popover/
```

`?embed=1` hides the heading and hint.

## Use it

`popover.js` is the whole component: one file, no dependencies.

```html
<script src="popover.js"></script>
<sakuga-popover label="Actions"></sakuga-popover>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/popover
```

| attribute | what it sets | default |
|---|---|---|
| `label` | Trigger button label | Actions |

- **Event:** listens on `action`.
- **Sound effects:** ポン seam puff, シュルル! scroll unfurl, シュッ! roll-up smoke ring.
