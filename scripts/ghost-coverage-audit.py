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
    refroot = RESEARCH + "/reference-library/"
    manifest = read(root, refroot + "manifest.json")
    skill_index, design_index = manifest["sources"]
    urls = collections.defaultdict(list)
    for shard in skill_index["shards"]:
        data = read(root, refroot+shard["file"])
        if len(data) != shard["rows"]:
            raise ValueError("Catalog shard count mismatch")
        for line,label,url in data:
            urls[url].append({"line":line,"label":label})
    if len(urls) != skill_index["uniqueUrls"] or sum(map(len,urls.values())) != skill_index["rows"]:
        raise ValueError("Skill catalog reconciliation failed")
    evidence = read(root, RESEARCH + "/reference-review-evidence.json")["records"]
    reviewed_urls = {}
    fixtures = {x["id"] for x in read(root, RESEARCH + "/evaluation-cases.json")["cases"]}
    for rec in evidence:
        url = rec["source"]
        if url not in urls or url in reviewed_urls or rec["state"] != "entrypoint-reviewed" or rec["completeBundleReview"] is not False:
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
    for url, aliases in urls.items():
        rec = reviewed_urls.get(url)
        rows.append({"id":stable_id("skill-url",url),"kind":"skill-directory-url",
            "source":url,"aliases":aliases,"state":rec["state"] if rec else "indexed-only",
            "owner":rec["owner"] if rec else None,"adapted":bool(rec),
            "completeBundleReview":False})
    design = read(root, refroot+design_index["file"])
    if len(design["repositoryFiles"]) != design_index["repositoryFiles"] or len(design["websiteLinks"]) != design_index["websiteLinks"]:
        raise ValueError("Design index reconciliation failed")
    for path,blob,size in design["repositoryFiles"]:
        rows.append({"id":stable_id("design-file",design_index["repo"],design_index["revision"],path,blob),
            "kind":"design-file-path","source":design_index["repo"],"path":path,"blob":blob,
            "state":"rights-review-required","owner":None,"adapted":False})
    for line,label,url in design["websiteLinks"]:
        rows.append({"id":stable_id("design-listing",line,url),"kind":"design-listing-url",
            "source":url,"label":label,"state":"rights-review-required","owner":None,"adapted":False})
    return unique_rows(rows)
def pending_review(rows):
    # An implemented method or fully read entrypoint does not close its linked bundle review.
    return [row for row in rows if row.get("completeBundleReview") is not True]
def retirement_status(root):
    # Conservative preflight only: an empty queue alone cannot prove website
    # discovery, rights, runtime parity or release qualification.
    rows = [r for r in queue(root) if r["kind"] != "pinned-file-group"]
    pending = pending_review(rows)
    return {"ready":False,"scope":"existing reference catalog snapshots only",
        "catalogRecords":len(rows),"pendingBundleReviews":len(pending),
        "entrypointReviews":sum(r["state"]=="entrypoint-reviewed" for r in rows),
        "snapshot":stable_id(rows),
        "blockers":["complete authorized discovery not established",
                    "individual bundle review and validation incomplete",
                    "provenance and CI migration not qualified",
                    "maintainer-approved exclusions and post-retirement qualification not established"],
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
