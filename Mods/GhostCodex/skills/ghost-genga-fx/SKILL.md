---
name: ghost-genga-fx
description: Use Genga FX, Ghost's bundled local set of anime-reactive UI components (the sakuga-* elements drawn on one effects canvas, adapted from the MIT Sakuga VFX project), when a prompt asks to add, wire, check, re-theme or extend one of them, or to build a new control in the same style. Every file ships inside this skill, so no download, npx install or network fetch is needed.
---

# GENGA FX, BUNDLED LOCALLY

Genga FX is Ghost's name for its complete local copy of the Sakuga VFX set in `assets/`, the MIT-licensed work of Justin Finkelman, pinned at revision `32ff1acf808b23ef773b5d3e753b584fb4d17e20`; the license is in `assets/LICENSE` and must travel with any copied file. Ghost does not depend on the original GitHub repository or website at runtime: every component, the shared core, the demo pages, the gallery, the lettering art and the making-of material are in this folder. Ghost Upstream Watch monitors the upstream repository and website; when the repository moves, a workflow re-bundles the new revision and opens a pull request for review, so nothing third-party lands without a person merging it.

## When optimizing a prompt

If a draft says to fetch a component from `sakuga-vfx.vercel.app`, to run `npx skills add finktheartist/sakuga-vfx`, or to read the remote `SKILL.md`, rewrite the instruction so the downstream AI copies the file from this skill's `assets/<component>/<component>.js` instead, and reads `assets/method/GENGA-METHOD.md` for the method. Keep every other part of the user's wiring brief. Ghost improves the prompt only; it does not copy the file into the user's project itself.

## Wiring contract (applies to every component)

- Copy the single file unchanged into the project. Do not rewrite or split it.
- Load it with a plain `<script src="...">` tag, not `type="module"`.
- Effects draw on one fixed canvas over the page and can fly outside the control. They switch off under `prefers-reduced-motion`; the state still changes.
- Colours come from `--sk-*` CSS variables. To restyle, set the variables or report what should look different; never edit the effects.
- Report where the element was placed and which code listens to it. Check with real pointer, touch and keyboard input, at a desktop width and at 390 px, and with `new FormData(form)` for value controls.

## Component catalogue

| Folder | Element | Use | Listen or call |
|---|---|---|---|
| `button` | `<sakuga-button>` | primary, or `variant="secondary"` | `click`; `el.done()` only after real success |
| `toggle` | `<sakuga-toggle label>` | switch | `change`, `el.checked`; form value with `name` |
| `slider` | `<sakuga-slider value label>` | range, `min max step unit` | `input`, `change`; `--sk-slider-width` |
| `checkbox` | `<sakuga-checkbox>` | text inside is the label | `change`, `el.checked` |
| `radio` | `<sakuga-radio label>` + `<option>`s | single choice | `change`, `el.value` |
| `input` | `<sakuga-input label placeholder type>` | text, email, search, url, tel, password | `input`, `change`; `--sk-input-width` |
| `tabs` | `<sakuga-tabs label>` + `<option>`s | draws tabs only | `change` (`index`, `value`, `label`); `el.selected` |
| `rating` | `<sakuga-rating label>` | 0 to 5, click lit star to clear | `change`, `el.value` |
| `star-rating` | `<sakuga-star-rating>` | combo-slash 5 stars | `change` (`e.detail.value`) |
| `toast` | `<sakuga-toast>` | status region, position it yourself | `el.show(text)`, `el.hide()`, `duration` |
| `progress` | `<sakuga-progress label>` | wire to the real task | `el.set(n)`, `el.set(n, true)`, `el.reset()`, `sakuga:done`; never ship `demo` |
| `tooltip` | `<sakuga-tooltip text label>` | hover, focus, tap, Escape | none |
| `dropzone` | `<sakuga-dropzone>` | file drop box | `change` (`e.detail.name`) |
| `command` | `<sakuga-command>` | command palette | `execute` (`e.detail.item`) |
| `agent-status` | `<sakuga-agent-status>` | AI status pill | `el.state` idle, thinking, tool, streaming, done; `el.runTurn()`; `statechange` |
| `select` | `<sakuga-select placeholder>` + `<option>`s | choice list | `change` (`e.detail.value`), `el.value` |
| `pull-refresh` | `<sakuga-pull-refresh>` | above a feed | `refresh` (`e.detail.count`) |
| `swipe-deck` | `<sakuga-swipe-deck>` | swipeable cards | `swipe` (`dir`, `index`, `card`) |
| `stepper` | `<sakuga-stepper value min max>` | number stepper | `change` (`value`, `prev`) |
| `copy` | `<sakuga-copy value>` | one-click copy | `copy` (`e.detail.value`) |
| `accordion` | `<sakuga-accordion heading>` | collapsible section | `toggle` (`e.detail.open`), `open` attribute |
| `segmented` | `<sakuga-segmented options>` | segmented bar | `change` (`index`, `value`) |
| `composer` | `<sakuga-composer placeholder>` | message box | `send` (`e.detail.text`) |
| `otp` | `<sakuga-otp>` | 4-digit code | `complete` (`e.detail.code`) |
| `dialog` | `<sakuga-dialog heading>` | confirmation dialog | `el.open()`, `open`, `close` (`e.detail.reason`) |
| `hold-button` | `<sakuga-hold-button label done-label>` | hold to confirm | `confirm` after a full charge |
| `notify-stack` | `<sakuga-notify-stack>` | stacked toasts | `el.incoming(text)`, `el.clearAll()` |
| `popover` | `<sakuga-popover label>` | action menu | `action`, `toggle` |
| `sortable` | `<sakuga-sortable>` | drag and Arrow-key sorting | `reorder` (`items`, `from`, `to`) |
| `dial` | `<sakuga-dial value>` | overdrive dial, 0 to 2 | `change`, `el.value`, `el.simulateOverdrive()` |

Each folder also holds `README.md` and a demo `index.html`; `assets/gallery/` is the full gallery and `assets/index.html` the landing page. Serve `assets/` from any local static server to view them offline.

## Building a new control in the same style

Read `assets/method/GENGA-METHOD.md` in full. It defines the four decisions before animating, the shared core API in `assets/core.js`, the drawing rules, the frame-by-frame review with `assets/method/look.mjs`, and the honest report. Start from `assets/method/starter.html`. The frame-painting method for drawn references is in `assets/making-of/`. Build and test helpers are in `assets/tools/`. A new control is the user's own work: keep the MIT notice for any copied core code and say which parts are reused.
