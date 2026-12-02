# Reference research

Ghost is independently authored. The public repositories listed in `upstream.json` were reviewed at the pinned revisions for conceptual inspiration. Their README and license files were inspected; this is not a full implementation audit. All three publish an MIT license at those revisions. No upstream source, skill text, binaries or branding are bundled or installed. Any future reuse of code or substantial text requires license and attribution review.

The watcher only detects revision changes and opens a review item. Human-reviewed adaptations and regression checks must precede merging or releasing changes. Never execute upstream repository contents automatically.

A scheduled GitHub Actions workflow checks the pinned commits daily (02:17 UTC), with a manual trigger. After the workflow is present on the default branch and enabled, it creates or updates a review issue only when upstream has changed. It never edits code, merges or updates pins automatically. For a read-only local check, run `python3 scripts/watch-ghost-upstreams.py` from the repository root.
