# Combo-Chain OTP

A 4-digit PIN/OTP input where every digit escalates a combo chain with lightning links into a full-row finisher.

One of thirty standalone custom-element files in this repo — zero dependencies, shared fixed effects canvas, respects `prefers-reduced-motion`, themed via `--sk-*` CSS variables.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/otp/
```

`?embed=1` hides the heading and hint.

## Use it

`otp.js` is the whole component: one file, no dependencies.

```html
<script src="otp.js"></script>
<sakuga-otp></sakuga-otp>
```

Or install via the shadcn CLI:

```sh
npx shadcn add finktheartist/sakuga-vfx/otp
```

- **Event:** listens on `complete`.
- **Sound effects:** カッ! stamp hits, バチッ! lightning links, ドン! 4-hit finisher.
