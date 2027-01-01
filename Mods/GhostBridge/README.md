# Ghost Bridge — local prompt studio (3.0 beta candidate)

One-button prompt improvement using ChatGPT plan (official local open-source Sign in with ChatGPT), OpenAI Responses API key, or Anthropic Messages API key. Separate account authorization; no private provider endpoints, token relay, or Claude subscription-token access. Optional explicitly selected fallback and cross-provider review are limited to two model requests. Nothing is submitted to another chat or executed automatically.

## Run

Node.js 22 or newer. From the repository root run `node Mods/GhostBridge/server.mjs`, then open `http://127.0.0.1:4175`. Select Continue with ChatGPT to approve plan usage in OpenAI's browser flow. Choose a model from the account catalog. Or securely configure `OPENAI_API_KEY` + `GHOST_OPENAI_MODEL` and/or `ANTHROPIC_API_KEY` + `GHOST_ANTHROPIC_MODEL` in your own environment before starting the service. API usage is billed separately. ChatGPT plan availability and model entitlements depend on your account.

Use the native Claude Code and Codex sign-in flows for their respective project sessions; install shared skills with `node scripts/install-ghost-project.mjs PATH_TO_PROJECT`. Ghost Bridge does not replace the native Codex agent runtime or its composer. It does not proxy arbitrary API traffic or forward credentials between hosts.

OAuth uses a loopback callback, fresh PKCE/state/nonce, issuer and signed identity verification, explicit plan scopes, an account catalog, serialized renewal and best-effort revocation. Only host ID and registration metadata are saved under `~/.ghost-bridge/registration.json`; access, refresh and ID tokens remain in process memory. On restart select the saved account and sign in again. To revoke access after a crash, use ChatGPT settings. Never expose this local server over the network. Sign out before stopping. A native Claude subscription is not an external API credential.

Tests: `node --test Mods/GhostBridge/*.test.mjs`. Tests use fake HTTP responses and locally signed identities; real account login and runtime host integration require a separate live smoke test.

## Two Claude authentication paths

**Official API:** configure `ANTHROPIC_API_KEY` and `GHOST_ANTHROPIC_MODEL`. The new Verify Claude API connection control checks the official Models endpoint without generating text or exposing the key. A successful lookup verifies model access, not actual inference or billing.

**Native Claude Code subscription:** install the official native Claude Code executable first. From the Ghost repo, run `node scripts/ghost-claude.mjs login` and complete Anthropic's own browser sign-in. Run `node scripts/ghost-claude.mjs status` to view the native status, or `node scripts/ghost-claude.mjs logout` to sign out. Run `node scripts/ghost-claude.mjs open PATH_TO_PROJECT` to install shared skills without overwriting and start the interactive native client in that directory. The native Ghost button uses the host model after the plugin is installed. Existing native credentials and billing configuration are not changed by the launcher. Verify your chosen plan in the native client. Windows requires the native `claude.exe` on PATH. No headless proxy, subscription token import, or custom OAuth callback is used.

## Provider management center

Original local dashboard with explicit account, model-access and native CLI status. Claude Code is checked at standalone startup and on Refresh status using the native `claude auth status --json` command (native `claude.exe` on Windows). Only allowlisted status, auth method and known plan labels are returned, not raw CLI output or credentials. Native login remains separate from the selectable inference providers. Official API checks use read-only model endpoints on explicit request; configured keys do not imply valid access or successful generation. The dashboard has no remote management, token import, third-party proxy dependency or fabricated usage figures. Checks are snapshots; refresh after changing login. Codex editor mode avoids probing native Claude automatically.

## Management workspace RC.7

Independent multi-page Ghost interface with dark/light theme, dashboard counters, account registrations, OAuth, real routing controls, memory-only API configuration, local activity, packaged skills, and verified model summary. `GHOST_MANAGEMENT_KEY` (16–1024 characters) enables a local login gate with an expiring HttpOnly SameSite session, rate limiting and Lock. Without it, existing loopback-only behavior is retained. No management key, API key, prompt, response or raw error body is recorded by activity tracking. API configuration is process-local, never written to disk; existing environment variables are reloaded at restart. The activity counts rewrite submissions, including validation failures, not token usage or individual provider calls. Quota links point to official dashboards; numerical subscription quota, native credential import/export, round-robin, third-party plugin loading, arbitrary proxy endpoints and protocol translation are not implemented. No CLIProxyAPI process or dependency is required.

System Info can refresh official API model catalogs from fixed provider endpoints with bounded pagination. Catalog membership does not guarantee text generation. Quota Management shows numeric request/token rate-window headers reported by the most recent official API inference response with timestamp and missing values explicitly labelled. No subscription balance or quota estimation. Changing API configuration invalidates snapshots.

## RC.8 reference-aligned interface

Reworks the original Ghost management UI to follow the supplied management-console screenshot proportions: split matrix login, compact collapsible icon sidebar, icon toolbar, large dashboard hero, provider and account cards, route tier, quota panels, log tabs, configuration tabs and system model chips. Prompt Studio is a dedicated page at `#/prompt-studio`; legacy hashes still work and Codex editor authorization fragments are preserved. No copied frontend, logos, dependencies or proxy code. Visual reference alignment is not a pixel-identical guarantee; unsupported services are not represented as functioning controls.

## RC.9 screenshot refinement

Adds a real modal provider drawer with existing official API configuration endpoint, compact OAuth tiles, filtered credential cards with provider-level recent rewrite counts, quota filters, compact route tiers, log export, configuration search and diagnostics, and grouped reported model catalogs. Keeps native Claude authentication separate from Bridge inference. Unconfigured records can be shown explicitly. No imported credentials, fake quotas, unsupported gateway policy, or new third-party provider adapters. The drawer clears unsaved keys when closed; settings remain process-local. Prompt Studio and native editor sessions retain their previous behavior.

## RC.12 functional refinement

Integrates the screenshot refinement with the independent reference SVG implementation. Activity viewer adds combined provider, outcome, route and text filters, reset, filtered JSON export, and opt-in local auto-refresh every five seconds only while the logs view is active and the document is visible. No paid provider requests are generated by auto-refresh. The provider drawer clears unsaved API key input synchronously on cancel and explicit close. This is equivalent activity-management behavior for Ghost's local sanitized rewrite events; CLIProxyAPI raw HTTP request/error files, multi-credential gateway routing and proxy-specific configuration are not asserted as supported.

## Prompt Studio qualification refinement

Twelve allowlisted optimization profiles apply to both official API providers and the ChatGPT plan route, including authorized fallback and critique. Profile text is authored locally and cannot override the user's intent. Successful rewrites support original/optimized comparison and ten-entry in-tab history with explicit restore and clear. No disk or browser storage; no history in native Codex editor mode. Clear on management login expiry, and on native editor completion. Comparisons use plain text and character counts, not quality scores. Attachments, durable collections, full semantic diff and gateway-specific functionality remain separate requirements.

## Management activity and configuration refinement

Activity pages now support 5/25/50/100 rows, newest/oldest/slowest ordering, page reset on filters and clamping when events disappear. Filtered export still includes all matching records, not just the page. Redacted configuration can be exported from the source tab; it excludes keys and tokens and is not a gateway import. Browser qualification includes six viewport dimensions, including the five requested reference sizes. This is not a screenshot comparison against the running reference.

## Optional local text gateway

Disabled by default. Set GHOST_GATEWAY_ENABLED=1, a dedicated GHOST_GATEWAY_TOKEN of at least 32 characters, and GHOST_GATEWAY_CONFIG JSON with pools [{id,provider,keyEnv}] and aliases [{id,pool,model}]. Each keyEnv must be a dedicated GHOST_POOL_KEY_* environment variable containing an authorized official API credential. Example: {"pools":[{"id":"team-a","provider":"openai","keyEnv":"GHOST_POOL_KEY_A"}],"aliases":[{"id":"writer","pool":"team-a","model":"YOUR_APPROVED_MODEL"}]}. Use the local token (Bearer or x-api-key) for GET /v1/models, POST /v1/chat/completions or POST /v1/messages. No browser Origin or cookies; loopback only. Explicit aliases never rotate credentials, retry a denied request, or bypass rate limits. No subscription credentials, streaming, tools, images, arbitrary URLs or unsupported parameter translation. Non-streaming text subset only; usage reflects reported provider counts. Policies are startup-only and displayed redacted in Network Configuration. These endpoints are separate from Ghost rewrite and are not full CLIProxyAPI compatibility.

Prompt collections require GHOST_MANAGEMENT_KEY and explicit save confirmation. They persist as unencrypted JSON in ~/.ghost-collections, up to 50 entries and 2 MB. Text attachments support five UTF-8 files and 48 KB; require transmission consent, are held only in memory, and are not supported in native Codex editor mode. Do not store sensitive content; secret detection is heuristic, not comprehensive.

## Original SVG and project review

In Prompt Studio, expand Visual Asset Studio. Choose a built-in concept or enter an action and metaphor under Design a custom concept. The local button renders built-ins or your JSON offline. Suggest geometry sends the concept, count and normalized style only after explicit consent to the configured provider. It makes one generation attempt. Inspect the editable arrays, silhouette, color roles and both toolbar strips. Six alternatives are the default. A successful structural check says nothing about whether a person recognizes the intended action.

Selection and export approval are separate. Copy project recipe exports bounded JSON, with a fresh revision for each generation. Store it outside the site. The normal SVG clipboard action keeps the inline currentColor output. When an SVG is loaded as a standalone image, it cannot inherit a button's text color. Enable the standalone recipe option for a fixed root color rule on sites using CSS color-scheme. Review both schemes in context. The browser toolbar is always simulated.

### Offline single-file workflow

Run from the repository root with a trusted local checkout, Node 22+ and an existing SVG. Supply project-relative file names with forward slashes. Prepare a private output directory outside the project. The preview command requires a locally installed Playwright with Chromium. It reads only the named HTML, SVG, CSS, fonts and supported images. Supply each additional resource explicitly. The preview uses an isolated origin, blocked external requests, no scripts, no service workers and no session cookies. Use a static HTML snapshot with an img that resolves to the target. Scripts, app hydration, inline SVG replacement and CSS background icons are outside this workflow.

```sh
node Mods/GhostBridge/project-preview.mjs SITE home.html icons/lookup.svg RECIPE.json OUTPUT theme.css fonts/ui.woff2
node Mods/GhostBridge/project-asset.mjs inspect SITE icons/lookup.svg RECIPE.json
```

Review the generated screenshots and inspection.json with the project owner. Check the actual title, focus, first visible matching image, adjacent labels and overflow. Viewport widths are 390 and 1440 px. Peak contrast estimates the strongest raster pixel against a flat opaque background. It cannot establish accessibility compliance. Treat null estimates or missing styles as requiring manual review.

Compare the proposed SVG, exact project path, before and after digests, candidate revision and approval digest. Only use the following command after explicit approval of that specific change. The digest binds a revision, it does not authenticate a person. A new recipe, selection, project or file invalidates it. Close concurrent writers first.

```sh
node Mods/GhostBridge/project-asset.mjs apply SITE icons/lookup.svg RECIPE.json APPROVED_DIGEST OUTPUT/backup.json
node Mods/GhostBridge/project-asset.mjs undo SITE icons/lookup.svg OUTPUT/backup.json APPROVED_DIGEST
```

Apply writes an exclusive backup outside the project, rechecks the existing file and replaces only that path by same-directory rename. It checks bytes after writing. Verify the running product separately. Undo refuses to overwrite subsequent edits. The programmatic apply function accepts a synchronous validation callback and conditionally restores the original on failure. No project file endpoint is exposed through the HTTP server. Keep backups private. Avoid untrusted writable directories and concurrent filesystem changes.

Stop on the main Ghost action aborts the browser request and signals cancellation to the provider transport. Work already accepted by a provider can still incur charges.

## 3D Puppet Studio

Open Prompt Studio → 3D Puppet Studio. Choose a silhouette, pose it with five expression sliders and rotate the preview. Approve the current export, then download the GLB. Changing a shape, design or fit invalidates approval. View rotation is inspection only. The exported glTF 2.0 file contains an indexed mesh with vertex colours and morph targets in metres. No automatic playback, account or upload is involved.

Optional fitting accepts a permitted, aligned 3:1 PNG or JPEG. Select the pane order and mark both pupils, both mouth corners, upper and lower lip centres and chin for each view. Correct a point with Undo. Use arrows with Shift for coarse movement and Enter to mark. Review the four bounded ratios before using them. Reference images are decoded locally and discarded on fit, replacement or clear. The result is an approximate toy character. It cannot recover an individual's likeness, textures, dentition or unseen depth.

For offline generation see the installed ghost-technical-art skill. For a repeatable round trip run the command below from the repository root, with Node available to Blender and a new output path. This background test generates its own fixtures and resets the Blender scene. Never run it inside a working scene.

```sh
blender -b --factory-startup --disable-autoexec -t 4 --python-exit-code 1 -P scripts/qa-ghost-puppet.py -- /tmp/ghost-puppet-new
```

## Motion Graphics Studio and read-only metrics

Open Prompt Studio → Motion Graphics Studio. Choose a sample composition or expand Local metrics and permissions. Select an authorized snapshot, check the mapping and approve the fields for local use. Each page contains up to six rows with a two-second shot per row. Keep one composition or rotate through the styles. Use Play, pause or seek. Reduced motion starts at the designated still and disables playback. Inspect edited JSON before approving the current downloads. Editing inputs, replacing the snapshot, paging or changing compositions invalidates export approval. Nothing is written into a target project.

The browser exports an editable scene and a six-frame SVG sheet. To preview a saved scene, select a card, replace its scene JSON and check the revision. Node 22+ can also render locally from the repository root. Use new output filenames.

```sh
renderer=Mods/GhostCodex/skills/ghost-motion-direction/scripts/render.mjs
node "$renderer" demo scene.json
node "$renderer" check scene.json
node "$renderer" still scene.json poster.svg
node "$renderer" sheet scene.json sheet.svg
node "$renderer" video scene.json study.mp4
```

For the Claude package substitute GhostPrompts for GhostCodex. Use the downloaded JSON instead of generating a demo when applicable. MP4 export needs FFmpeg with librsvg, libx264 and ffprobe. Append `--sound` only for synthesized cues. The vector scene uses a 1200 × 675 viewBox, streamed time in whole frames and a 1280 × 720 encoded output. Allow space for temporary SVG frames. The exporter caps intermediate SVG at 64 MiB and does not replace files. Fonts may vary by system.

Scene schema 1 supports 24, 25, 30 or 60 fps, at most 30 seconds or 900 frames, 96 layers and 24 audio cues. Tracks use [local frame, value, arrival easing]. Available curves are linear, soft, land and hold. Layers are active from in through out−1. Use x, y, turn, scale, alpha or reveal. Only built-in vector primitives can be drawn. Numeric interpolation is decorative and is disabled for generated measurements. Captions may need manual fit and contrast review. There is no footage ingestion, external font loading or user script execution.

### Local adapter

The bundled synthetic example has one version and three mapped fields. Replace these with a small de-identified, approved export. Always create a separate mapping that lists **only** the intended destinations. The sample permits all four modes for testing. A mapping is a declaration by the file owner, not an authentication system. Use trusted file permissions and approved clients. Never offer an unreviewed export to an AI client.

```sh
cd Mods/GhostCodex/skills/ghost-connector-contract/scripts
node read-metrics.mjs cli demo-map.json demo-rows.json '{"limit":2}'
```

- Snapshot format is an object containing version and rows. Supply a string ID, a short display label and a bounded integer via fields in the mapping. One UTF-8 file of up to 1 MiB and 2,000 rows is supported. Keys use literal column names. No data discovery, credentials, remote calls or writes.
- Use a returned nextCursor as the cursor on the next call. Queries only accept cursor and limit (1–50). A revision is bound to the approved projection, mapping and destination. Reopen after edits. Each process reads a snapshot once.
- For a manually configured stdio MCP client use the same arguments with mcp instead of cli and absolute file paths. Protocol 2025-11-25 exposes only list_metrics. Client access is equivalent to permission to see every mapped row. Use only with explicit consent for that client.
- For ephemeral REST use rest instead of cli. A private JSON line on stdout supplies the loopback URL and a short-lived bearer token. Keep that line out of logs, prompts and history. The endpoint accepts authenticated GET /metrics with optional cursor and limit. It refuses browser origins. Stop the process to revoke access. Listener lifetime is 15 minutes. No network service starts on plugin installation.
- Browser preview requires the preview destination. The local file stays inside the page. Generated scenes contain the approved display labels and values. Check these before distributing a download.

### Visual Reference Lab

Open Prompt Studio → Motion Graphics Studio → Visual Reference Lab. Choose one local PNG, JPEG, MP4 or WebM (32 MiB maximum, browser codec support required). Confirm permission, analyze, inspect the estimates and use the study to regenerate designs. Clearing an active study or revoking permission resets the design and export approval. Save reviewed edits first. The Lab uses its own control, separate from provider attachments. It has no remote URL field, and sends no reference to a model or server.

Choose Artwork only under Composition for original studies without counters, labels or audio. Enter a variation from 1 to 999999. The same input and number regenerate the same tracks in either package. This mode also works without reference media, using local palettes. Switching the variation clears prior approval.

For both plugin packages use the same commands from the corresponding skills directory. Use a fresh output directory. The Node decoder requires FFmpeg with the fd protocol. Only local PNG, JPEG and MP4 inputs are supported by this command.

```sh
node ghost-reference-direction/scripts/analyze-media.mjs --authorized clip.mp4 > report.json
# After reviewing the report
node ghost-motion-direction/scripts/render.mjs study report.json designs.json
# Or render six independent compositions without metrics
node ghost-motion-direction/scripts/render.mjs art report.json artwork.json 27
node ghost-motion-direction/scripts/render.mjs sheet designs.json overview.svg
# After reviewing the scene
node ghost-motion-direction/scripts/render.mjs video designs.json preview.mp4
```

Video sampling covers up to the first 12 seconds. The 64 × 40 grid measures relative placement. The estimated edge center describes contrast, not subject identity. Transparent pixels contribute less weight. Cuts, fades, occlusion and independent motion can confuse translation estimates. Short events may be missed. Playback uses original paths, synthetic timing and editable layers. Review label fit, contrast and motion at destination size. No target site is changed.

### Local animation and mesh checks

In Motion Graphics Studio, open a composition, choose the GIF width, review the sample count, approve, then select Download GIF. A width change or scene edit clears the previous approval. Cancel GIF stops preparation without replacing your scene. A GIF is silent, with one pass and a shared palette. For a still alternative use the SVG sheet. Sampling uses up to 15 frames per second, 32 MiB of raw RGB and 16 MiB of encoded data. A long or wide scene can lose brief events. Use the original MP4 workflow for smooth playback. Browser and command line rasterizers may use different fonts.

From either native package's skills directory, with Node 22+ and FFmpeg with librsvg and ffprobe for GIF export, run these commands on authorized local files. Output must be new.

```sh
node ghost-motion-direction/scripts/render.mjs gif approved.json preview.gif 480
node ghost-technical-art/scripts/export-puppet.mjs --check puppet.glb
```

The GIF command decodes the result before copying it to the destination. The puppet exporter compares the generated binary against the approved mesh, morphs and weights. A separate check on an existing Ghost puppet can confirm internal consistency only. It cannot attest to the original design, external importer compatibility or the presence of a skeletal rig.
