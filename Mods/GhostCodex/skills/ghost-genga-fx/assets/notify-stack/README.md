# Itano Notification Stack

A toast stack where incoming alerts swoop in on corkscrew contrails and Clear All launches every card into tip-aligned Yoshinari bursts.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/notify-stack/
```

`?embed=1` hides the heading and hint.

## Use it

`notify-stack.js` is the whole component: one file, no dependencies.

```html
<script src="notify-stack.js"></script>
<sakuga-notify-stack></sakuga-notify-stack>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/notify-stack
```

- **Event:** listens on `clear`.
- **Sound effects:** ヒュルル! incoming swoop, シュババ missile launch, ボンッ!! mid-air bursts.
