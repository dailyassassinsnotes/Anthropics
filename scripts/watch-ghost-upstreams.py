"""Report upstream changes without downloading or executing upstream code."""
import argparse
import json
import os
import re
import urllib.request
import urllib.error
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "Mods/GhostPrompts/research/upstream.json"
SLUG = re.compile(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}")
REVISION = re.compile("[a-f0-9]{40}")

def registry(path=REGISTRY):
    # Only the reviewed registry on main controls discovery. The transport
    # remains fixed to api.github.com and never follows a redirect.
    rows = json.loads(path.read_text(encoding="utf-8"))["sources"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= 128:
        raise ValueError("Invalid registry size")
    seen = set()
    for row in rows:
        repo = row["repo"]
        names = {repo, row.get("canonicalRepo", repo)}
        for name in names:
            if not SLUG.fullmatch(name) or ".." in name or name.lower() in seen:
                raise ValueError("Unsafe or duplicate repository")
        seen.update(n.lower() for n in names)
        if "canonicalRepo" in row and (type(row.get("githubId")) is not int or row["githubId"] <= 0):
            raise ValueError("Missing repository identity")
        if row["branch"] not in {"main", "HEAD"} or row.get("reviewMode") not in {"metadata-only", "defensive-only", "adaptation"}:
            raise ValueError("Invalid branch or mode")
        targets = row.get("reviewTargets", [])
        if not isinstance(targets, list) or len(targets) > 12 or (targets and row["reviewMode"] != "adaptation"):
            raise ValueError("Invalid review scope")
        for target in targets:
            if (not isinstance(target, str) or not re.fullmatch(r"ghost-[a-z0-9-]{3,60}", target)
                    or targets.count(target) != 1):
                raise ValueError("Invalid or duplicate skill target")
            paths = [ROOT/"Mods"/host/"skills"/target/"SKILL.md" for host in ("GhostPrompts", "GhostCodex")]
            if not all(path.is_file() for path in paths) or paths[0].read_bytes() != paths[1].read_bytes():
                raise ValueError("Review target must exist and match on both hosts")
        for key in ("sha", "lastObservedRevision", "lastReviewedRevision", "lastImplementedRevision", "lastValidatedRevision"):
            if key in row and not REVISION.fullmatch(row[key]):
                raise ValueError("Invalid revision")
        if "sha" not in row:
            raise ValueError("Missing pin")
    return rows

def endpoint(row):
    return row.get("canonicalRepo", row["repo"])

def head(row, fetch):
    name = endpoint(row)
    if "canonicalRepo" in row:
        meta = fetch("/repos/" + name)
        if meta.get("id") != row["githubId"] or meta.get("full_name") != name:
            raise ValueError("Repository identity changed")
    sha = fetch("/repos/" + name + "/commits/" + row["branch"])["sha"]
    if not isinstance(sha, str) or not REVISION.fullmatch(sha):
        raise ValueError("Invalid observed SHA")
    return sha

TOKEN = os.environ.get("GITHUB_TOKEN", "")
TARGET = os.environ.get("GITHUB_REPOSITORY", "")
TITLE = "Ghost upstream review needed"
MAX_RESPONSE_BYTES = 8 * 1024 * 1024
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def api(path, data=None):
    # Retry reads only. Never replay issue writes or auth failures.
    for attempt in range(3):
        try:
            return _request(path, data)
        except urllib.error.HTTPError as exc:
            if data is not None or attempt == 2 or exc.code not in {429, 500, 502, 503, 504}:
                raise
            delay = exc.headers.get("Retry-After") if exc.headers else None
            if delay and (not delay.isdecimal() or int(delay) > 10):
                raise
            time.sleep(int(delay) if delay else 2 ** attempt)
        except (TimeoutError, urllib.error.URLError):
            if data is not None or attempt == 2:
                raise
            time.sleep(2 ** attempt)

def _request(path, data=None):
    if not isinstance(path,str) or not path.startswith("/repos/") or any(c in path for c in "\r\n\\"):
        raise ValueError("Invalid GitHub API path")
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "ghost-upstream-review", "X-GitHub-Api-Version": "2022-11-28"}
    if TOKEN:
        headers["Authorization"] = "Bearer " + TOKEN
    request = urllib.request.Request("https://api.github.com" + path, headers=headers,
                                     data=None if data is None else json.dumps(data).encode(),
                                     method="GET" if data is None else "POST")
    if data is not None:
        request.add_header("Content-Type", "application/json")
    with urllib.request.build_opener(NoRedirect).open(request, timeout=30) as response:
        raw = response.read(MAX_RESPONSE_BYTES + 1)
    if len(raw) > MAX_RESPONSE_BYTES:
        raise ValueError("Upstream response exceeds review budget; manual review required")
    return json.loads(raw)

def pending_genga(fetch=api):
    """One same-repository Genga review at a time, even if HEAD moves again."""
    repo = "dailyassassinsnotes/Anthropics"
    for page in range(1, 21):
        pulls = fetch(f"/repos/{repo}/pulls?state=open&base=main&per_page=100&page={page}")
        if not isinstance(pulls, list) or len(pulls) > 100:
            raise ValueError("Unexpected pull request page")
        for pull in pulls:
            head = pull["head"]
            origin = head["repo"]
            if (origin and origin["full_name"].casefold() == repo.casefold()
                    and re.fullmatch(r"ghost/genga-sync-[0-9a-f]{12}", head["ref"])):
                return True
        if len(pulls) < 100:
            return False
    raise ValueError("Pull request review budget exhausted")


def main():
    sources = registry()
    changes = []
    unavailable = []
    for source in sources:
        repo, pinned = source["repo"], source["sha"]
        try:
            current = head(source, api)
        except (OSError, ValueError, KeyError) as exc:
            unavailable.append(repo)
            print(f"Unavailable {repo} ({type(exc).__name__})")
            continue
        if current != pinned:
            changes.append((repo, pinned, current, source.get("reviewMode", "adaptation")))
    if not changes:
        print("Partial scan. No change among available references." if unavailable else "No upstream changes relative to registered baseline pins.")
        return
    lines = ["Upstream references have changed. Review the diffs, licensing, relevance, security and regression impact before writing an original adaptation.", ""]
    for repo, old, new, mode in changes:
        lines.append(f"- [{repo}: {old[:12]} → {new[:12]}](https://github.com/{repo}/compare/{old}...{new}) — {mode}")
    lines.extend(["", "No upstream code was downloaded or executed. For defensive-only sources review metadata and benign defensive implications; do not import leaked prompts, bypass instructions or safeguard-removal code. Observed baselines are not reviewed pins. Do not advance reviewed pins until the review is complete. Implement changes on a review branch, run regression tests, and obtain maintainer approval."])
    body = "\n".join(lines)
    print(body)
    if os.environ.get("GHOST_OPEN_REVIEW_ISSUE") != "1":
        return
    if TARGET.lower() != "dailyassassinsnotes/anthropics" or not TOKEN:
        raise RuntimeError("Issue publication requires the approved target repository and workflow token")
    # Paginate to avoid creating duplicate review issues.
    page = 1
    while True:
        issues = api(f"/repos/{TARGET}/issues?state=open&per_page=100&page={page}")
        for issue in issues:
            if "pull_request" not in issue and issue.get("title") == TITLE:
                if issue.get("body") == body:
                    print("Identical review already open.")
                    return
                # A stable SHA marker prevents repeated comments for an already-reported revision.
                marker = "<!-- ghost-revisions:" + ",".join(new for _, _, new, _ in changes) + " -->"
                comments_page = 1
                while True:
                    comments = api(f"/repos/{TARGET}/issues/{issue['number']}/comments?per_page=100&page={comments_page}")
                    if any(marker in (comment.get("body") or "") for comment in comments):
                        print("These revisions already reported.")
                        return
                    if len(comments) < 100:
                        break
                    comments_page += 1
                api(f"/repos/{TARGET}/issues/{issue['number']}/comments", {"body": body + "\n\n" + marker})
                return
        if len(issues) < 100:
            break
        page += 1
    api("/repos/" + TARGET + "/issues", {"title": TITLE, "body": body})

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--pending-genga", action="store_true")
    if parser.parse_args().pending_genga:
        print(int(pending_genga()))
    else:
        main()
