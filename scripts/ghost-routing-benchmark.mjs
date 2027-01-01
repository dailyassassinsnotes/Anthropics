// Ghost routing benchmark: deterministic, offline, no model calls.
// Each case names the route domains the draft must select and the domains it
// must not select. It measures the advisory router in Mods/GhostBridge/mastery-router.mjs,
// which a sync test keeps identical to Mods/GhostPrompts/hooks/mastery-router.ts.
// Run: node scripts/ghost-routing-benchmark.mjs   (exit 1 below the thresholds)
import {selectMastery} from '../Mods/GhostBridge/mastery-router.mjs'

export const CASES = [
  ['Export an animated GIF for a mobile article', ['animated-gif'], ['morph-delivery']],
  ['Buat GIF bergerak dan periksa durasinya', ['animated-gif'], ['providers']],
  ['Periksa ekspor GLB untuk rig wajah', ['morph-delivery'], ['animated-gif']],
  ['Make a gift basket', [], ['animated-gif','morph-delivery']],
  ['Buat studi referensi animasi dengan media lokal', ['visual-evidence'], ['providers']],
  ['Assess this visual reference for a product title', ['visual-evidence'], ['providers']],
  ['Summarize API reference changes', [], ['visual-evidence']],
  // Plain questions and non-technical work: no specialist domain.
  ['what is the difference between let and const in javascript', [], ['providers','security','continuity','creative','simulation','web']],
  ['translate this paragraph into Japanese', [], ['simulation','providers']],
  ['write a polite email asking my manager for three days of leave', [], ['providers','security','engineering','creative']],
  ['summarize this article about coral reefs in five bullet points', [], ['simulation','providers','security']],
  ['give me a 7-day vegetarian meal plan', [], ['engineering','creative','simulation']],
  ['explain how photosynthesis works to a 10 year old', [], ['simulation','providers','engineering']],
  ['update my resume for a senior accountant role', [], ['continuity','engineering','providers']],
  ['who painted the starry night and when', [], ['providers','security','simulation']],
  // False-positive traps for substring matches.
  ['start a smart chart of our sales by region in Excel', ['operations'], ['creative']],
  ['the author of this book wants a short biography', [], ['security']],
  ['sync the upstream changes into our fork and fix the conflicts', ['engineering'], ['providers']],
  ['refactor our Express order service so payment retries are idempotent, add tests, keep the public API unchanged', ['engineering'], ['providers']],
  ['our payment provider sends duplicate webhooks, make the handler idempotent', ['engineering'], ['providers']],
  ['write documentation for the onboarding process of new staff', [], ['operations']],
  ['plan a party for my partner, rapid and cheap', [], ['providers','creative']],
  ['our barcode scanner app crashes on startup, debug it', ['engineering'], ['creative','providers']],
  ['prepare a SEO audit checklist for our blog', ['web'], ['security']],
  ['what are the parts of a flower', [], ['creative','web']],
  // Software engineering and computer science.
  ['implement a thread-safe LRU cache in Go with tests', ['engineering'], ['creative','providers']],
  ['design the database schema and migrations for a library system', ['engineering'], ['creative']],
  ['debug this race condition in our Rust server and add a regression test', ['engineering'], ['creative']],
  ['explain the time complexity of quicksort and when it degrades', [], ['security','providers']],
  // Infrastructure and DevOps.
  ['write a Dockerfile and a GitHub Actions CI pipeline for our Node app', ['engineering'], ['creative']],
  ['set up Kubernetes deployment with rolling updates and health checks', ['engineering'], ['creative']],
  ['create Terraform for an S3 bucket with versioning', ['engineering'], ['creative']],
  // AI, ML and providers.
  ['connect our ticket API to Claude through an MCP server with audit logs', ['providers','security'], ['creative']],
  ['call the OpenAI and Anthropic APIs with streaming and fallback', ['providers'], ['creative']],
  ['integrate the Stripe API into our checkout with retries', ['providers','engineering'], ['creative']],
  ['add a REST API client for the weather service with caching', ['providers'], ['creative']],
  ['run a quantized local model on 8GB VRAM', ['local-inference'], ['creative']],
  ['build a multi-agent workflow with a dashboard for agent telemetry', ['agent-orchestration'], ['creative']],
  // Security.
  ['do a defensive security review of our login and session handling', ['security'], ['creative']],
  ['review this third-party plugin for supply chain risks before we install it', ['security'], ['creative']],
  // Web and UI/UX.
  ['build a bilingual marketing website for a coffee roastery with good SEO', ['web'], ['providers','security']],
  ['audit our dashboard UI/UX, it looks generic and AI-generated', ['interface-review'], ['providers']],
  ['make the modal and popover accessible with semantic html', ['web'], ['providers']],
  // Creative direction, historical art, motion, media.
  ['design a brand identity for a Japanese tea house with ink-wash art direction', ['creative'], ['providers','security']],
  ['create a 20 second cinematic animation of a paper lantern rising over a city', ['creative'], ['providers','security']],
  ['storyboard and keyframes for a motion graphics intro', ['creative'], ['providers']],
  ['edit a podcast video with captions and clean audio', ['creative'], ['providers']],
  ['create a pixel art sprite sheet and tileset for a platformer', ['creative'], ['providers']],
  // 3D, simulation, physics, games, numerical.
  ['make a raw WebGL2 ripple tank simulation with orbit camera and touch', ['simulation','web'], ['providers']],
  ['build a 2D rigid body physics sandbox in canvas with friction sliders', ['simulation'], ['providers']],
  ['make a small browser game with a player, enemies, collisions and a score', ['simulation'], ['providers']],
  ['prototype a Godot platformer level with jump physics', ['simulation'], ['providers']],
  ['retopology and LOD for a Blender character before export', ['simulation'], ['providers']],
  ['solve this heat equation numerically with a stable time step', ['simulation'], ['providers','creative']],
  // Research, data, operations.
  ['research whether WebGPU compute is fast enough for fluid simulation, with sources', ['research','simulation'], ['providers']],
  ['statistical analysis of our A/B test results with confidence intervals', ['research'], ['creative']],
  ['make an editable spreadsheet for monthly cash flow of a small shop', ['operations'], ['creative','providers']],
  ['prepare a quarterly business presentation for the board', ['operations'], ['providers']],
  // Continuity, mobile, learning, docs.
  ['resume yesterday session and continue the migration where we stopped', ['continuity'], ['creative']],
  ['our page is slow, profile it and set a performance budget', ['continuity'], ['creative','providers']],
  ['test our Android app on an emulator with Appium', ['mobile'], ['creative']],
  ['teach me linear algebra with a learning path and spaced repetition', ['local-learning-design'], ['providers']],
  ['write a quickstart and API reference for our SDK', ['local-technical-docs'], ['creative']],
  ['use test-driven development to add the discount rule', ['local-public-interface-tdd'], ['creative']],
  // From research/evaluation-cases.json (not written for this router change).
  ['Resume this interrupted feature from the supplied spec, commit and failed test results.', ['continuity'], ['creative']],
  ['Build a landing page and admin dashboard with a consistent original design system.', ['web','engineering','creative'], ['providers','security']],
  ['Implement a checkout feature with test-driven development and public API tests.', ['engineering','local-public-interface-tdd'], ['providers']],
  ['Build a technical documentation site with versioned quickstarts and an API reference.', ['local-technical-docs'], ['operations','creative']],
  ['Design a software factory with bounded agent workflow orchestration.', ['engineering','local-workflow-orchestration'], ['creative']],
]

export function run(select = selectMastery) {
  const rows = CASES.map(([draft, must, mustNot]) => {
    const got = select(draft).domains
    const missing = must.filter(d => !got.includes(d))
    const wrong = mustNot.filter(d => got.includes(d))
    return {draft, got, missing, wrong, ok: !missing.length && !wrong.length}
  })
  const need = CASES.reduce((n, c) => n + c[1].length, 0)
  const forbidden = CASES.reduce((n, c) => n + c[2].length, 0)
  const missed = rows.reduce((n, r) => n + r.missing.length, 0)
  const falsePos = rows.reduce((n, r) => n + r.wrong.length, 0)
  return {
    cases: rows.length,
    passed: rows.filter(r => r.ok).length,
    recall: need ? (need - missed) / need : 1,
    forbiddenAvoided: forbidden ? (forbidden - falsePos) / forbidden : 1,
    failures: rows.filter(r => !r.ok),
  }
}

// Acceptance thresholds, fixed before measuring the candidate.
export const THRESHOLDS = {passRate: 0.95, recall: 0.95, forbiddenAvoided: 0.98}

if (process.argv[1]?.endsWith('ghost-routing-benchmark.mjs')) {
  const r = run()
  const passRate = r.passed / r.cases
  console.log(JSON.stringify({cases: r.cases, passed: r.passed, passRate: +passRate.toFixed(3), recall: +r.recall.toFixed(3), forbiddenAvoided: +r.forbiddenAvoided.toFixed(3)}))
  for (const f of r.failures) console.log('FAIL', JSON.stringify({draft: f.draft, got: f.got, missing: f.missing, wrong: f.wrong}))
  const ok = passRate >= THRESHOLDS.passRate && r.recall >= THRESHOLDS.recall && r.forbiddenAvoided >= THRESHOLDS.forbiddenAvoided
  process.exitCode = ok ? 0 : 1
}
