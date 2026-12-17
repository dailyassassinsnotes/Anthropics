# Beam-Launch Composer

An AI prompt composer with lively keystroke pulses that ignites its send button into a vertical cel exhaust beam launch.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/composer/
```

`?embed=1` hides the heading and hint.

## Use it

`composer.js` is the whole component: one file, no dependencies.

```html
<script src="composer.js"></script>
<sakuga-composer placeholder="Ask anything..."></sakuga-composer>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/composer
```

| attribute | what it sets | default |
|---|---|---|
| `placeholder` | Input placeholder text | Ask anything... |

- **Event:** listens on `send`.
- **Sound effects:** カタカタ typing pulses, ドーン!! rocket beam launch + smoke ring.
