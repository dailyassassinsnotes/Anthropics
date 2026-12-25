# Toggle

A switch whose flip is a drawn animation, not a simulation. Turn it on and the knob smears across the track with a torn tail, slams into the end and throws up a splash crown, and the track floods, sloshes and settles with a glint. Turn it off and the knob smears back the other way while the water drains out.

It is all code: no images, no video. Every part of the drawing (the torn smear, the crown of water, the curling wave, the drops, カチッ!) is a set of hand-placed poses, inked with a line that swells and lifts like a pen, and drawn 30 times a second. The poses were measured from 43 painted frames, which the first version played as a sprite sheet.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/toggle/
```

## Use it

```html
<script src="toggle.js"></script>
<sakuga-toggle label="Notifications"></sakuga-toggle>
<sakuga-toggle label="Dark mode" checked name="dark"></sakuga-toggle>
```

```js
el.addEventListener('change', () => console.log(el.checked));
el.checked = true;    // from code: jumps to the end, no animation
el.flip();            // from code, with the animation
```

| attribute | what it sets | default |
|---|---|---|
| `label` | what a screen reader calls it | Toggle |
| `checked` | on | off |
| `name`, `value` | sent with its form when on, like a checkbox | value `on` |
| `disabled` | can't be flipped | off |

- **It is a `role="switch"` button** inside a shadow root, so Space and Enter flip it and `aria-checked` follows.
- **It takes more room than it looks.** The switch is 108 by 54 pixels, but the drawing is 150 by 162 and the splash rises above it, so the element has a margin of 89 pixels above, 20 below and 21 at the sides (at the default size). Override `margin` if you know your layout has the room.
- **Only a person flipping it plays the drawing.** Setting `checked` from code goes straight to the end.
- **It can be interrupted.** Pressing starts the wind-up under your finger. Click again before the knob lands and it turns round; click after and the leftover splash shrinks away behind it.
- **It takes the page's colours.** `--sk-ink`, `--sk-track`, `--sk-pri`, `--sk-soft`, `--sk-acc` and `--sk-card` all reach the drawing, and the line colour is worked out from `--sk-pri`. With a light `--sk-ink` it is inked light, for a dark page.
- **It can be any size.** Set `--sk-toggle-w` (108px by default) and the drawing and its margin scale with it, and stay sharp.

## How it is drawn

- **Poses.** `CROWN`, `WAVE`, `SMEAR` and the other tables at the top of `toggle.js` hold the outline of each shape at its key moments, always with the same number of points in the same order. `key()` runs a smooth curve through time from one to the next, so a finger of water that was rising keeps rising.
- **Line.** `trace()` runs a curve through a pose's points, `ink()` draws it with a width that changes along the way and lifts off in places, and all the ink goes down before the white. Where two waters touch, there is no line between them.
- **Time.** It draws 30 times a second whatever the screen does, and stops drawing at rest.

[making-of/](../making-of/README.md#5-the-toggle-redrawn-in-code) has the painted frames, how they were made, and the two versions side by side.

## Limits

- **The splash is one drawing.** The drops and the tips of the crown vary a little from flip to flip, but it is the same splash.
- **Reduced motion** skips to the end.
