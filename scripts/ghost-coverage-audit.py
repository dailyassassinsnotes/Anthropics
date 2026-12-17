"""Local capability coverage ledger and bounded review queue; never fetches or executes a source."""
import argparse
import collections
import hashlib
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = "Mods/GhostPrompts/research"
def read(root, path):
    return json.loads((root / path).read_text(encoding="utf-8"))
def stable_id(*values):
    return hashlib.sha256(json.dumps(values, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
def unique_rows(rows):
    by_id = {}
    for row in rows:
        key = row["id"]
        if key in by_id and by_id[key] != row:
            raise ValueError("Conflicting item identity: " + key)
        by_id[key] = row
    return sorted(by_id.values(), key=lambda row: row["id"])
def queue(root):
    inv = read(root, RESEARCH + "/capability-inventory.json")
    upstream = read(root, RESEARCH + "/upstream.json")["sources"]
    batch = read(root, RESEARCH + "/capability-batch-dec08-02.json")
    overlay = {(row["sourceId"], row["blob"]): row for row in batch["records"]}
    if len(overlay) != len(batch["records"]):
        raise ValueError("Duplicate batch evidence")
    matched = set()
    rows = []
    for source in inv["records"]:
        source_id = source["id"]
        repo = upstream[int(source_id[1:])-1]["repo"]
        for f in source.get("files", []):
            key = (source_id, f["blob"])
            reviewed = overlay.get(key)
            if reviewed:
                if source["revision"] != batch["revision"] or reviewed["path"] not in f["paths"]:
                    raise ValueError("Review evidence does not match pinned file")
                matched.add(key)
            rows.append({"id":stable_id("git",repo,source["revision"],f["blob"]),
                "kind":"pinned-file-group","source":repo,"revision":source["revision"],
                "blob":f["blob"],"paths":f["paths"],
                "state":reviewed["review"] if reviewed else f["status"],
                "owner":reviewed["owner"] if reviewed else None,
                "adapted":bool(reviewed),"completeBundleReview":False})
    if matched != set(overlay):
        raise ValueError("Unmatched review records")
    # The per-link catalog snapshot is retired; both catalogs stay pinned in the upstream watch.
    prov = read(root, RESEARCH + "/catalog-provenance.json")
    watched = {(x["repo"], x["sha"]) for x in upstream if x.get("reviewMode") == "metadata-only"}
    if prov["status"] != "retired-to-upstream-watch" or not all((x["repo"], x["revision"]) in watched for x in prov["sources"]):
        raise ValueError("Retired catalog is not pinned in the upstream watch")
    evidence = read(root, RESEARCH + "/reference-review-evidence.json")["records"]
    reviewed_urls = {}
    fixtures = {x["id"] for x in read(root, RESEARCH + "/evaluation-cases.json")["cases"]}
    for rec in evidence:
        url = rec["source"]
        if url in reviewed_urls or rec["state"] != "entrypoint-reviewed" or rec["completeBundleReview"] is not False:
            raise ValueError("Unmatched, duplicate or overclaimed entrypoint evidence")
        if not all(len(rec[k]) == 40 and all(c in "0123456789abcdef" for c in rec[k]) for k in ("revision","blob","licenseBlob")):
            raise ValueError("Invalid review revision or blob")
        if rec["fixture"] not in fixtures or not any(x["repo"] == rec["repo"] for x in upstream):
            raise ValueError("Missing review fixture or registered publisher")
        owner = rec["owner"]
        if not owner.startswith("ghost-") or not owner.replace("-","").isalnum():
            raise ValueError("Invalid skill owner")
        a = (root / "Mods/GhostPrompts/skills" / owner / "SKILL.md").read_text(encoding="utf-8")
        b = (root / "Mods/GhostCodex/skills" / owner / "SKILL.md").read_text(encoding="utf-8")
        if a != b or "## " + rec["section"] not in a.splitlines():
            raise ValueError("Missing or mismatched local adaptation")
        reviewed_urls[url] = rec
    for url, rec in reviewed_urls.items():
        rows.append({"id":stable_id("skill-url",url),"kind":"skill-directory-url",
            "source":url,"state":rec["state"],"owner":rec["owner"],"adapted":True,
            "completeBundleReview":False})
    return unique_rows(rows)
def pending_review(rows):
    # An implemented method or fully read entrypoint does not close its linked bundle review.
    return [row for row in rows if row.get("completeBundleReview") is not True]
def retirement_status(root):
    # The catalog folder is retired; unreviewed links stay pending and re-derivable from the watched pins.
    prov = read(root, RESEARCH + "/catalog-provenance.json")
    rows = [r for r in queue(root) if r["kind"] != "pinned-file-group"]
    return {"retired":True,"status":prov["status"],"retiredDate":prov["retiredDate"],
        "retiredQueue":prov["retiredQueue"],
        "watchedSources":[{"repo":x["repo"],"revision":x["revision"]} for x in prov["sources"]],
        "entrypointReviews":sum(r["state"]=="entrypoint-reviewed" for r in rows),
        "pending":["individual bundle review of linked catalog entries",
                   "live qualification after retirement"],
        "directoryRetained":(root / RESEARCH / "reference-library").is_dir()}

def page(rows, limit=200, after=None, snapshot=None):
    if not 1 <= limit <= 200:
        raise ValueError("Batch size must be 1..200")
    fingerprint = stable_id(rows)
    if after is not None:
        if snapshot != fingerprint:
            raise ValueError("Snapshot changed; reconcile before resuming")
        keys=[row["id"] for row in rows]
        if after not in keys:
            raise ValueError("Unknown cursor")
        start=keys.index(after)+1
    else:
        start=0
    selected=rows[start:start+limit]
    return {"snapshot":fingerprint,"items":selected,"nextCursor":selected[-1]["id"] if selected and start+len(selected)<len(rows) else None}
def audit(root):
    spec=importlib.util.spec_from_file_location("quality",root/"scripts/ghost-skill-quality.py")
    quality=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(quality)
    result=quality.audit(root)
    skills=quality.catalog(root/"Mods/GhostPrompts")
    contracts=read(root,RESEARCH+"/native-skill-ownership.json")
    ownership=contracts["owners"]
    if len(set(ownership.values())) != len(ownership):
        raise ValueError("Duplicate declared capability owner")
    ids={s["id"] for s in skills}
    if not set(ownership).issubset(ids):
        raise ValueError("Stale capability ownership record")
    rows=queue(root)
    by_kind={}
    for kind in sorted({r["kind"] for r in rows}):
        by_kind[kind]=dict(collections.Counter(r["state"] for r in rows if r["kind"]==kind))
    native=[{"id":s["id"],"description":s["description"],"ownerKey":ownership.get(s["id"]),
        "bodySha256":hashlib.sha256(s["body"].encode()).hexdigest(),"bodyChars":len(s["body"])} for s in skills]
    return {"nativeSkills":result["skillsPerHost"],"nativeEntries":native,"exactDuplicates":result["exactDuplicates"],
        "lexicalOverlapCandidates":result["possibleOverlap"],"declaredOwnershipGroups":contracts["overlapReview"],
        "unclassifiedNativeSkills":sorted(ids-set(ownership)),"sourceInventoryByKind":by_kind,
        "upstreamRepositories":len(read(root,RESEARCH+"/upstream.json")["sources"]),
        "queueRecords":len(rows),"queueSnapshot":stable_id(rows),
        "limitations":["Declared owner uniqueness and lexical overlap are not semantic equivalence proof.",
        "Queue categories overlap across catalogs; do not sum them as distinct skills.",
        "Coverage is limited to existing snapshots; complete discovery and individual bundle review remain pending."]}
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=Path,default=ROOT)
    parser.add_argument("--batch",type=int)
    parser.add_argument("--retirement-check",action="store_true")
    parser.add_argument("--after")
    parser.add_argument("--snapshot")
    args=parser.parse_args()
    if args.retirement_check:
        if args.batch is not None or args.after or args.snapshot:
            parser.error("Retirement check cannot be combined with pagination")
        print(json.dumps(retirement_status(args.root),indent=2))
        return
    if args.batch is None:
        if args.after or args.snapshot:
            parser.error("Cursor requires --batch")
        result=audit(args.root)
    else:
        pending=pending_review(queue(args.root))
        result=page(pending,args.batch,args.after,args.snapshot)
    print(json.dumps(result,indent=2,ensure_ascii=False))
if __name__=="__main__":
    main()
