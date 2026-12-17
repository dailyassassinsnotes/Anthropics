# Swipe Card Deck

A draggable card stack with Nakamura dry-brush smear fangs and curling cel wind ribbons on flick.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/swipe-deck/
```

`?embed=1` hides the heading and hint.

## Use it

`swipe-deck.js` is the whole component: one file, no dependencies.

```html
<script src="swipe-deck.js"></script>
<sakuga-swipe-deck></sakuga-swipe-deck>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/swipe-deck
```

- **Event:** listens on `swipe`.
- **Sound effects:** ヒュン! dry-brush smear throw + wind ribbons.
