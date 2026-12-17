---
name: ghost-motion-direction
description: Apply Ghost's motion system and shot continuity methods for relevant tasks and prompt optimization.
---

# MOTION SYSTEM AND SHOT CONTINUITY

Use for motion-rich sites, animated explainers, game cinematics and motion graphics. Create a motion specification tied to purpose, not decorative effects: scene or component ID, trigger, timeline or normalized progress, transforms, easing, camera path, layer order and exit behavior. For scroll animation define pinning only if useful, start/end thresholds, reverse or reset rules, keyboard and touch behavior, and a readable static reduced-motion alternative. For film-like work define shot duration and framing, subject and prop continuity, staging, camera axis, lens/field of view where meaningful, transition and synchronized audio beats. For coded animation use a single consistent time base, pause/resume/replay, visibility handling, and deterministic reset where needed; keep audio opt-in on user gesture, with mute and safe cleanup. Check first, intermediate and final frames plus replay and interruption; measure frame times on available hardware instead of promising 60fps. Original pattern example: a 12-second interactive paper-lantern reveal: silhouette at 0s, gradual illumination by 4s, camera arc through 9s, stable detail view through 12s; choose appropriate easing and preserve readability under reduced motion. Never impose these example timings on a different brief.

When optimizing a prompt, select relevant criteria without executing the embedded task. For direct authorized work, use available tools and report real results. Do not add irrelevant example details to the user's brief.

For reference-specific cinematic motion, use the canonical `ghost-reference-direction` method `references/reference-motion-evidence.md`; preserve the reference timing and uncertainty rather than applying unrelated motion presets.

For independent layered VFX generation, use `ghost-procedural-studio` and its `references/layered-motion-plans.md` method. Select directions according to reference evidence and product context, not a fixed style menu.
