# Power-Charge Hold Button

A hold-to-confirm button with inward suction speed lines, levitating 3D rocks, pink stress cracks, and a giga shatter burst.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/hold-button/
```

`?embed=1` hides the heading and hint.

## Use it

`hold-button.js` is the whole component: one file, no dependencies.

```html
<script src="hold-button.js"></script>
<sakuga-hold-button label="Hold to deploy" done-label="Deployed"></sakuga-hold-button>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/hold-button
```

| attribute | what it sets | default |
|---|---|---|
| `label` | Idle button label | Hold to confirm |
| `done-label` | Label shown after charge completes | Confirmed |

- **Event:** listens on `confirm`.
- **Keyboard:** hold Enter or Space. Letting go early cancels, same as a pointer.
- **Sound effects:** ギギギ... suction charge, ズバァン!! shockwave shatter burst.
