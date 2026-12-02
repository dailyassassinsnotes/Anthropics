"""Report upstream changes without downloading or executing upstream code."""
import json
import os
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALLOWED = {"mattpocock/skills", "infinri/Writ", "affaan-m/ECC"}
TOKEN = os.environ.get("GITHUB_TOKEN", "")
TARGET = os.environ.get("GITHUB_REPOSITORY", "")
TITLE = "Ghost upstream review needed"

def api(path, data=None):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "ghost-upstream-review", "X-GitHub-Api-Version": "2022-11-28"}
    if TOKEN:
        headers["Authorization"] = "Bearer " + TOKEN
    request = urllib.request.Request("https://api.github.com" + path, headers=headers,
                                     data=None if data is None else json.dumps(data).encode(),
                                     method="GET" if data is None else "POST")
    if data is not None:
        request.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)

def main():
    lock = json.loads((ROOT / "Mods/GhostPrompts/research/upstream.json").read_text(encoding="utf-8"))
    sources = lock["sources"]
    if len(sources) != 3 or {x["repo"] for x in sources} != ALLOWED:
        raise ValueError("Unexpected upstream repository")
    changes = []
    for source in sources:
        repo, branch, pinned = source["repo"], source["branch"], source["sha"]
        if branch != "main" or not re.fullmatch(r"[a-f0-9]{40}", pinned):
            raise ValueError("Invalid reference pin")
        current = api("/repos/" + repo + "/commits/main")["sha"]
        if not re.fullmatch(r"[a-f0-9]{40}", current):
            raise ValueError("Invalid upstream revision")
        if current != pinned:
            changes.append((repo, pinned, current))
    if not changes:
        print("No upstream changes relative to reviewed pins.")
        return
    lines = ["Upstream references have changed. Review the diffs, licensing, relevance, security and regression impact before writing an original adaptation.", ""]
    for repo, old, new in changes:
        lines.append(f"- [{repo}: {old[:12]} → {new[:12]}](https://github.com/{repo}/compare/{old}...{new})")
    lines.extend(["", "No upstream code was downloaded or executed. Do not advance reviewed pins until the review is complete. Implement changes on a review branch, run regression tests, and obtain maintainer approval."])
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
                marker = "<!-- ghost-revisions:" + ",".join(new for _, _, new in changes) + " -->"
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
    main()
