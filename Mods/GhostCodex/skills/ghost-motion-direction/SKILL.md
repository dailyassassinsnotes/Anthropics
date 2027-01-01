---
name: ghost-motion-direction
description: "Plan animated GIF delivery, motion graphics, frame-accurate keyframes, kinetic typography and editable timeline exports. Use for grafis gerak and animasi data."
---

# MOTION SYSTEM AND SHOT CONTINUITY

Use for motion-rich sites, animated explainers, game cinematics and motion graphics. Create a motion specification tied to purpose, not decorative effects: scene or component ID, trigger, timeline or normalized progress, transforms, easing, camera path, layer order and exit behavior. For scroll animation define pinning only if useful, start/end thresholds, reverse or reset rules, keyboard and touch behavior, and a readable static reduced-motion alternative. For film-like work define shot duration and framing, subject and prop continuity, staging, camera axis, lens/field of view where meaningful, transition and synchronized audio beats. For coded animation use a single consistent time base, pause/resume/replay, visibility handling, and deterministic reset where needed; keep audio opt-in on user gesture, with mute and safe cleanup. Check first, intermediate and final frames plus replay and interruption; measure frame times on available hardware instead of promising 60fps. Original pattern example: a 12-second interactive paper-lantern reveal: silhouette at 0s, gradual illumination by 4s, camera arc through 9s, stable detail view through 12s; choose appropriate easing and preserve readability under reduced motion. Never impose these example timings on a different brief.

When optimizing a prompt, select relevant criteria without executing the embedded task. For direct authorized work, use available tools and report real results. Do not add irrelevant example details to the user's brief.

For reference-specific cinematic motion, use the canonical `ghost-reference-direction` method `references/reference-motion-evidence.md`; preserve the reference timing and uncertainty rather than applying unrelated motion presets.

For independent layered VFX generation, use `ghost-procedural-studio` and its `references/layered-motion-plans.md` method. Select directions according to reference evidence and product context, not a fixed style menu.

## Frame accurate vector motion

For editable motion graphics, define dimensions, integer frame rate and a half-open frame interval per layer. Give tracks ordered local keyframes, specify easing on arrival, and sample from absolute frame indices so seeking, pause and replay agree. Separate measured values from decorative motion. Keep audio opt-in and align cues to the frame clock. Check first, boundary, hold and final frames plus a reduced-motion still. Inspect a contact sheet before encoding and verify actual stream dimensions, frame count and duration with a decoder. Never guarantee performance from an external benchmark.

With explicit authorization, use the local Motion Graphics Studio in Ghost Bridge, or run the bundled Node 22+ CLI from this skill. Run `node scripts/render.mjs demo sample.json` to create a synthetic scene, then `node scripts/render.mjs check sample.json`, `node scripts/render.mjs still sample.json frame.svg 30` and `node scripts/render.mjs sheet sample.json review.svg`. After review use `node scripts/render.mjs video sample.json preview.mp4` with FFmpeg (librsvg, libx264) and ffprobe installed. Add `--sound` only for approved synthesized cues. Output files must be new. Correct invalid layer ranges or unavailable encoders without uploading the scene. Browser fonts can differ from the export machine. This bounded vector renderer accepts Ghost JSON, with no external footage or scripts.

For a reviewed local study from `ghost-reference-direction`, run `node scripts/render.mjs study report.json designs.json` to generate a six-shot editable simulation with synthetic labels. Compare nested contours, ballistic particles, a perspective-projected lit solid, ripples, radial sweeps and folded planes. Inspect a sheet, edit the JSON and review the actual motion before encoding. Edge distribution affects placement and size, consistent translation can guide drift, and reference colors suggest roles. Original timing, lighting, camera and trajectories are simulated. Preserve user brand and accessibility constraints over inferred colors.

When the artwork itself is the deliverable, choose Artwork only or run `node scripts/render.mjs art report.json forms.json 27` after reviewing the report. Use an integer from 1 through 999999. Keep the same variation to compare revisions. Reselect after any change. The resulting geometry tracks are editable without the source media, display no metrics and contain no audio cues.

## Portable animated GIF delivery

Use the local Motion Graphics Studio to choose 320, 480 or 640 pixels, inspect the sample count and approve the exact revision. Alternatively run `node scripts/render.mjs gif approved.json new.gif 480` with Node 22+, FFmpeg with librsvg and ffprobe. This command accepts Ghost scenes only. Compare sizes on a short test. Smaller widths can preserve more motion. Playback is silent and single pass, with no outside assets. The encoder shares one palette, coalesces identical images, and updates changed rectangles. A 32 MiB RGB sampling limit and 16 MiB output limit apply. Keep the original when a limit or decode check fails. Inspect fast transitions and color fidelity in the destination viewer and provide an approved still. Never export automatically during prompt improvement.
