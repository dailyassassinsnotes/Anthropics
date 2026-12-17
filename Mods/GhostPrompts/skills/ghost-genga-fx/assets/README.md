# Sakuga VFX

Ordinary UI controls that react like anime. At rest they are plain. Use one and it squashes and overshoots on springs, and throws drawn effects around itself: smoke puffs, impact bursts, 3D Yutapon debris cubes, Itano corkscrew contrails, crystal chips, slashes, splashes and smoke rings, with 38 brushed manga sound-effect words (ドン!, カチッ, ズザッ, ドゴォン!!, ズバァン!!, ドドド!!). No characters, just the way a key animator would sell a hit.

Every effect is drawn in code on one canvas over the page. The lettering was painted and potrace-traced to vector paths, and the toggle is 43 painted frames; both live inside the component files, so there is nothing else to fetch. No dependencies, no build step for you, MIT licensed.

## New in v2 (19 controls)

| | element | what happens |
|---|---|---|
| [Dropzone](dropzone/) | `<sakuga-dropzone>` | Levitating 3D rocks and ゴゴゴゴ on hover; wide-angle Yutapon 3D cubes and ドゴォン!! crater slam on drop. |
| [Command Palette](command/) | `<sakuga-command>` | Pops open with manga focus lines (バシッ!), slices across rows with a 360° wrapping crescent (スパッ!), executes with a starburst (ドン!). |
| [AI Agent Status](agent-status/) | `<sakuga-agent-status>` | Cycles through thinking aura + pebbles (ゴゴゴゴ), Kutsuna tool-call lightning (バチッ!), streaming speed lines (シュババ), and sparkle done (キラッ!). |
| [Select](select/) | `<sakuga-select>` | Slices the seam open with a katana crescent (シュパッ!), fans options out on smear frames (パタパタ), claps shut with a smoke ring (パチン!). |
| [Pull-to-Refresh](pull-refresh/) | `<sakuga-pull-refresh>` | Stretches the card into one elastic liquid silhouette on downward drag; snaps back with surrounding liquid splash plumes (バシャッ!). |
| [Swipe Deck](swipe-deck/) | `<sakuga-swipe-deck>` | Draggable stack with Nakamura dry-brush smear fangs, curling two-tone wind ribbons, and ヒュン! on throw. |
| [Stepper](stepper/) | `<sakuga-stepper>` | Digits launch on stepped flat-lavender afterimage echoes flanked by vertical motion lines and カチャッ!. |
| [Copy Pill](copy/) | `<sakuga-copy>` | Pinches aim brackets into a 2-frame B&W impact flash starburst (カシャッ!) with diagonal slash rays and 3D cubes. |
| [Accordion](accordion/) | `<sakuga-accordion>` | Spins chevron & cracks seam (シュッ!), cape-whips open with twin curling wind ribbons (バサッ!), snaps crisply shut (パチン!). |
| [Segmented Bar](segmented/) | `<sakuga-segmented>` | Active pill Shunpo dashes across three flat-lavender afterimages (シュンッ!) into a tilted skid-brake dust cloud (キュッ!). |
| [AI Composer](composer/) | `<sakuga-composer>` | Keystroke pulses (カタカタ), then Enter/↑ ignites the send orb into a vertical cel exhaust rocket launch (ドーン!!) and rising smoke ring. |
| [OTP Combo](otp/) | `<sakuga-otp>` | 4-digit PIN lock with escalating stamp hits (カッ!), lightning links (バチッ!), and a full-row combo finisher (ドン!). |
| [Modal Dialog](dialog/) | `<sakuga-dialog>` | Sky-drops on a vertical smear (ヒュン!) into a towering Yoshinari smoke crater (ズドン!) and dismisses upward as a unified 3D blade vortex (シュッ!). |
| [Hold-to-Confirm](hold-button/) | `<sakuga-hold-button>` | Press & hold for inward suction speed lines & levitating 3D rocks (ギギギ...), pink stress cracks, and a giga shatter burst (ズバァン!!). |
| [Combo Star Rating](star-rating/) | `<sakuga-star-rating>` | Hover wind charge, click for a chained hot-pink Z-slash (シャキン!), and 5 stars for a Gainax cross-nova gleam (キラァン!!). |
| [Itano Notification Stack](notify-stack/) | `<sakuga-notify-stack>` | Incoming alerts swoop pixel-exact into slot 0 on corkscrew contrails (ヒュルル!); Clear All launches every card into tip-aligned Yoshinari bursts (シュババ → ボンッ!!). |
| [Ninja-Scroll Popover](popover/) | `<sakuga-popover>` | Parting seam smoke (ポン) into a 60fps lockstep 3D cylindrical scroll unfurl (シュルル!) and S-curve roll-up vanish into a hollow smoke ring (シュッ!). |
| [Mecha-Lock Sortable](sortable/) | `<sakuga-sortable>` | Direct pointer drag-and-drop sorting (+ Arrow keys) with 3D lift (フワッ), live hot-pink target brackets, hop-smearing siblings, and twin exhaust lock slam (ガチャン!!). |
| [Overdrive Dial](dial/) | `<sakuga-dial>` | Draggable dial whose needle shakes harder with live sparks, lightning, and a filling redline arc as RPM climbs (ビュン! → ブォン!!), detonating a big Overdrive burst (ドドド!!) and roaring redline shake at MAX. |

## Classic collection (12 controls)

| | element | what happens |
|---|---|---|
| [Button](button/) | `<sakuga-button>` | Press and it squashes flat. Let go and it inverts for one frame, a burst goes off behind it, clouds roll off the corners and ドン! lands. `done()` puts a check on it. The secondary variant is a small squash and three wedges. |
| [Toggle](toggle/) | `<sakuga-toggle>` | A drawn animation: the knob smears across, slams into the end and throws up a splash, and the track floods and settles. |
| [Slider](slider/) | `<sakuga-slider>` | The thumb stretches into a teardrop and lags on a spring. Drag fast and cumulus rolls up behind it; let go and a crescent flies on ahead. |
| [Checkbox](checkbox/) | `<sakuga-checkbox>` | Two crescents swing round the box, crystals fly, the tick draws itself, ズザッ in dotted letters. |
| [Radio](radio/) | `<sakuga-radio>` | The dot springs in, a fan of wedges, two puffs and a hollow ポン. |
| [Input](input/) | `<sakuga-input>` | Every key kicks up dust where the caret is. |
| [Tabs](tabs/) | `<sakuga-tabs>` | The raised tab slides, stretching, and lands with wedges and a puff. |
| [Progress](progress/) | `<sakuga-progress>` | A storm cloud rides the leading edge, pebbles lift off the ground, ゴゴゴゴ; at the end a burst, ドン! and a check. |
| [Rating](rating/) | `<sakuga-rating>` | Stars pop in one after another; five gets a burst. |
| [Toast](toast/) | `<sakuga-toast>` | Streaks in as a smear, lands in dust with ズザッ, leaves by shrinking. |
| [Tooltip](tooltip/) | `<sakuga-tooltip>` | The hint springs out like a speech bubble with puffs and カチッ. |

## The look

White paper, two-tone effects (white, lavender and a violet line), pink accents, and an impact burst on every confirm. The controls' colours are `--sk-*` CSS variables (`--sk-ink`, `--sk-card`, `--sk-pri`, `--sk-acc` and so on), and a page's own `:root { --sk-acc: ... }` wins over the defaults.

## Try them

Live: https://sakuga-vfx.vercel.app

Or run it yourself:

```sh
python3 -m http.server 8000     # from this folder
# open http://localhost:8000/
```

That opens the gallery, with all thirty-one live.

## Use one

Each is a single file that defines an element. Install it with the shadcn CLI, which puts the file in `public/sakuga-vfx/`:

```sh
npx shadcn add finktheartist/sakuga-vfx/dial
npx shadcn add finktheartist/sakuga-vfx/sortable
npx shadcn add finktheartist/sakuga-vfx/popover
npx shadcn add finktheartist/sakuga-vfx/button
# ...all 30 standalone components in registry.json
```

Or copy the file into your project by hand. Then load it with a plain script tag and use its element:

```html
<script src="dial.js"></script>
<sakuga-dial value="0.4"></sakuga-dial>

<script src="sortable.js"></script>
<sakuga-sortable></sakuga-sortable>

<script src="button.js"></script>
<sakuga-button>Confirm</sakuga-button>
```

Each folder's README lists the attributes, properties and events. The form-associated classic controls (toggle, slider, checkbox, radio, input, rating) work inside a `<form>` like native ones.

**How the files share.** Each file carries a copy of the shared v2 core with only the katakana lettering paths that component uses. The first file loaded initializes `window.SakugaFX` and subsequent files automatically register their words into it (`registerWords`), so any mix of components in any order shares one canvas and one animation loop.

For agents, [llms.txt](llms.txt) lists every file and what it is. In the gallery each control has its install line and a "Copy a prompt for your agent" button; the prompt points a coding agent at the real file and tells it to wire it in, not redraw it.

## Make your own

`skills/sakuga-vfx/` is the workflow these were made by, written as a skill for a coding agent. Install it with:

```sh
npx skills add finktheartist/sakuga-vfx
```

Or copy the folder into your agent's skills folder by hand (for Claude Code, `~/.claude/skills/`). It has four files:

- `SKILL.md` is the workflow and the rules.
- `core.js` is the shared v2 core (all 38 traced katakana words + all v1 & v2 FX primitives).
- `starter.html` is the smallest whole example, a like button.
- `look.mjs` stops the clock, steps a reaction to chosen moments and saves the frames side by side.

[making-of/](making-of/) documents how the painted parts were made.

## Working on this repo

- `core.js` is the source of the shared v2 core. After editing it, run `node tools/build.mjs`, which stamps it (with per-component word tree-shaking) into all 30 component files and copies the full core into the skill. `node tools/build.mjs --check` exits 1 if any file is out of date.
- `node tools/test.mjs http://localhost:8000/gallery/` drives controls with real touch/pointer/key events at phone width, verifies all 30 custom elements, form values, and zero sideways scroll, and exits 1 on a failure.
- `node tools/shot.mjs URL OUT W H SCALE` takes a full-page screenshot.

## Limits

- **Checked in headless Chromium,** with real touch, pointer, and key events plus frame-by-frame sheets.
- **The effects canvas sits on top of everything,** at the highest z-index, and ignores the pointer.
- **Effects behind a control are drawn inside it** and can be clipped by an ancestor with `overflow: hidden`.
- **Reduced motion** turns every effect off; the springs and state changes stay.

## License

MIT. See [LICENSE](LICENSE).
