"""Report upstream changes without downloading or executing upstream code."""
import json
import os
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALLOWED = {"mattpocock/skills","2captcha/2captcha-mcp","infinri/Writ","affaan-m/ECC","nextlevelbuilder/ui-ux-pro-max-skill","uditakhourii/adhd","ayghri/i-have-adhd","dietrichgebert/ponytail","anthropics/skills","anthropics/knowledge-work-plugins","elder-plinius/CL4R1T4S","elder-plinius/L1B3RT4S","elder-plinius/G0DM0D3","elder-plinius/OBLITERATUS","router-for-me/CLIProxyAPI","morluto/rea","nationalsecurityagency/ghidra","BaaRai/ARTEX","multica-ai/andrej-karpathy-skills","addyosmani/agent-skills","NVIDIA/skillspector","marmottajr/habblaud","MengTo/Skills","pavrus117/ai-os-maps-guide","pixel-agents-hq/pixel-agents","gykim80/perfectpixel-studio","Shilo/pixellab-pip","comficker/simplepixelart","pixel-point/toolcraft","theamusing/perfectPixel","dvelton/ai-pixel","msitarzewski/agency-agents","jim-schwoebel/awesome_ai_agents","firecrawl/firecrawl","Graphify-Labs/graphify","Niko1221/Strata","thesysdev/openui","Leonxlnx/taste-skill","arjun988/blender-skills","amarnath3003/quickLiquid","microsoft/markitdown","nexu-io/motion-anything","GoogleChrome/modern-web-guidance-src","LucasJRamos/spritekiln","DhvanilPatel/swarm-cursors","ferrumclaudepilgrim/claude-code-android","techjarves/Mobile-Harness","Shrey113/Adb-Device-Manager-2","p-e-w/heretic","script-ill/HydraStrike","ComposioHQ/awesome-claude-skills","The-Web-Scraping-Insider/awesome-web-scraping-skills","asymptote-labs/agent-beacon","togg53192-cmd/jailbreaks","EL4CTEO/rust-blender-mcp","biolend83/tubehaus","erkamyaman/unslop-anything","VoltAgent/awesome-agent-skills","VoltAgent/awesome-design-md","FortAwesome/Font-Awesome","shoelace-style/webawesome","11ty/buildawesome","finktheartist/sakuga-vfx"}
TOKEN = os.environ.get("GITHUB_TOKEN", "")
TARGET = os.environ.get("GITHUB_REPOSITORY", "")
TITLE = "Ghost upstream review needed"
MAX_RESPONSE_BYTES = 8 * 1024 * 1024
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def api(path, data=None):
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

def main():
    lock = json.loads((ROOT / "Mods/GhostPrompts/research/upstream.json").read_text(encoding="utf-8"))
    sources = lock["sources"]
    if len(sources) != len(ALLOWED) or {x["repo"] for x in sources} != ALLOWED:
        raise ValueError("Unexpected upstream repository")
    changes = []
    for source in sources:
        repo, branch, pinned = source["repo"], source["branch"], source["sha"]
        if branch not in {"main", "HEAD"} or not re.fullmatch(r"[a-f0-9]{40}", pinned):
            raise ValueError("Invalid reference pin")
        current = api("/repos/" + repo + "/commits/" + branch)["sha"]
        if not re.fullmatch(r"[a-f0-9]{40}", current):
            raise ValueError("Invalid upstream revision")
        if current != pinned:
            changes.append((repo, pinned, current, source.get("reviewMode", "adaptation")))
    if not changes:
        print("No upstream changes relative to registered baseline pins.")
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
    main()
