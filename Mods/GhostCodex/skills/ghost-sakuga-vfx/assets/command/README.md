# Command Palette

A ⌘K command palette that pops open with manga focus lines, slices across rows, and executes with a starburst.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/command/
```

`?embed=1` hides the heading and hint.

## Use it

`command.js` is the whole component: one file, no dependencies.

```html
<script src="command.js"></script>
<sakuga-command></sakuga-command>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/command
```

- **Event:** listens on `execute`.
- **Sound effects:** バシッ! on open, スパッ! on select, ドン! on execute.
