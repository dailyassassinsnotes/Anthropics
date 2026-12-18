"""Create a deterministic, inert upstream review candidate. Never import upstream code."""
import argparse
import base64
import importlib.util
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "Mods/GhostPrompts/research/upstream.json"
REPORT = ROOT / "Mods/GhostPrompts/research/upstream-candidate.json"
spec = importlib.util.spec_from_file_location("ghost_watch", ROOT / "scripts/watch-ghost-upstreams.py")
watch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(watch)
SHA = re.compile(r"[a-f0-9]{40}")
SPDX = re.compile(r"[A-Za-z0-9.+-]{1,64}")
STATUSES = {"ahead", "behind", "diverged", "identical", "unknown"}
LICENSES = {"MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC"}
TARGETS = {
    "erkamyaman/unslop-anything": ["ghost-design-system","ghost-runtime-review","ghost-web"],
    "asymptote-labs/agent-beacon": ["ghost-continuity"],
    "EL4CTEO/rust-blender-mcp": ["ghost-technical-art"],
    "mattpocock/skills": ["ghost-domain-contract", "ghost-continuity"],
    "nextlevelbuilder/ui-ux-pro-max-skill": ["ghost-design-system"],
    "anthropics/skills": ["ghost-connector-contract"],
    "ayghri/i-have-adhd": ["ghost-continuity"],
    "addyosmani/agent-skills": ["ghost-runtime-review"],
    "anthropics/knowledge-work-plugins": ["ghost-knowledge-work"],
}
def sources():
    return {x["repo"]: x for x in watch.registry(REGISTRY)}

def classification(repo, mode, license_id, status, count, moved=False):
    if mode in {"defensive-only", "metadata-only"} or repo == "router-for-me/CLIProxyAPI":
        return "metadata-only", []
    if moved or status != "ahead" or count >= 300 or license_id not in LICENSES:
        return "manual-review", []
    return "candidate-review", TARGETS.get(repo, [])

def collect(api=watch.api, *, tolerate_unavailable=False):
    records = []
    for repo, row in sorted(sources().items()):
        name = watch.endpoint(row)
        mode = row["reviewMode"]
        try:
            current = watch.head(row, api)
            if current == row["sha"]:
                continue
            restricted = mode != "adaptation" or repo == "router-for-me/CLIProxyAPI" or name != repo
            comparison = {} if restricted else api(f"/repos/{name}/compare/{row['sha']}...{current}?per_page=1")
            meta = api(f"/repos/{name}")
        except (OSError, KeyError, ValueError) as exc:
            if not tolerate_unavailable:
                raise
            print(f"::warning::Unavailable {repo} ({type(exc).__name__}). Review manually.", file=sys.stderr)
            continue
        license_id = (meta.get("license") or {}).get("spdx_id")
        if not isinstance(license_id, str) or not SPDX.fullmatch(license_id):
            license_id = "UNKNOWN"
        status = comparison.get("status", "unknown")
        if status not in STATUSES:
            status = "unknown"
        files = comparison.get("files")
        count = len(files) if isinstance(files, list) else 300
        ahead = comparison.get("ahead_by", 0)
        disposition, targets = classification(repo, mode, license_id, status, count, name != repo)
        records.append(dict(repo=repo, base=row["sha"], head=current, mode=mode, license=license_id,
                            status=status, ahead=ahead, reportedFiles=count, disposition=disposition, proposedSkills=targets))
    result = {"schema": 1, "records": records}
    validate(result)
    return result

def validate(report):
    registry = sources()
    if type(report) is not dict or set(report) != {"schema", "records"} or type(report["schema"]) is not int or report["schema"] != 1 or type(report["records"]) is not list:
        raise ValueError("Bad report")
    seen = set()
    fields = {"repo","base","head","mode","license","status","ahead","reportedFiles","disposition","proposedSkills"}
    for row in report["records"]:
        if type(row) is not dict or set(row) != fields:
            raise ValueError("Unexpected candidate fields")
        repo = row["repo"]
        if not isinstance(repo, str) or repo not in registry or repo in seen:
            raise ValueError("Invalid candidate repository")
        seen.add(repo)
        source = registry[repo]
        if row["base"] != source["sha"] or row["head"] == row["base"] or not isinstance(row["head"], str) or not SHA.fullmatch(row["head"]) or row["mode"] != source.get("reviewMode", "adaptation"):
            raise ValueError("Invalid candidate revision")
        if not isinstance(row["license"], str) or not SPDX.fullmatch(row["license"]) or row["status"] not in STATUSES:
            raise ValueError("Invalid metadata")
        for key, maximum in (("ahead", 10000000), ("reportedFiles", 300)):
            if type(row[key]) is not int or not 0 <= row[key] <= maximum:
                raise ValueError("Invalid bounded count")
        expected, skills = classification(repo,row["mode"],row["license"],row["status"],row["reportedFiles"],watch.endpoint(source)!=repo)
        if row["disposition"] != expected or row["proposedSkills"] != skills:
            raise ValueError("Candidate classification mismatch")
    if [r["repo"] for r in report["records"]] != sorted(seen):
        raise ValueError("Noncanonical candidate order")
    return report

def canonical(report):
    return json.dumps(validate(report), indent=2, sort_keys=True, ensure_ascii=True) + "\n"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", action="store_true", help="Emit bounded base64 candidate to GitHub Actions output")
    parser.add_argument("--from-env", action="store_true", help="Validate and write candidate from GHOST_CANDIDATE")
    args = parser.parse_args()
    if args.from_env:
        encoded = os.environ["GHOST_CANDIDATE"]
        if len(encoded) > 64000:
            raise ValueError("Oversized candidate")
        report = validate(json.loads(base64.b64decode(encoded, validate=True)))
        if report["records"]:
            REPORT.write_text(canonical(report), encoding="utf-8")
        return
    report = collect(tolerate_unavailable=True)
    print(canonical(report), end="")
    if args.output:
        encoded = base64.b64encode(canonical(report).encode()).decode("ascii") if report["records"] else ""
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
            output.write("candidate=" + encoded + "\n")
if __name__ == "__main__":
    main()
