"""Local capability coverage ledger and bounded review queue; never fetches or executes a source."""
import argparse
import collections
import hashlib
import importlib.util
import json
import re
import subprocess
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
def pin_id(url):
    match = re.fullmatch(r"https://(?:(?:id|www)\.)?pinterest\.com/pin/([1-9][0-9]{11,19})/?", url.strip(), re.ASCII | re.I)
    if not match:
        raise ValueError("Expected an HTTPS pin permalink without credentials, queries or redirects")
    return "pin-" + match[1]

def visual_queue(root, extra=None):
    """Local metadata only. Imported links can never authorize network access."""
    rows = []
    for row in read(root, RESEARCH + "/website-sources.json")["sources"]:
        if not row["id"].startswith("pin-") and "pinterest.com" not in row["url"].lower():
            continue
        key = pin_id(row["url"])
        if (key != row["id"] or row["enabled"] is not False or row["mode"] != "manual-review-only"
                or row["category"] not in ("visual", "animation-vfx-3d")):
            raise ValueError("Unexpected reference identity, category or access policy")
        rows.append(row)
    known = {item["id"] for item in rows}
    if extra is not None:
        if not extra.is_file() or extra.stat().st_size > 65536:
            raise ValueError("Expected a small local link list")
        for url in extra.read_text(encoding="utf-8-sig").splitlines():
            if not url.strip():
                continue
            key = pin_id(url)
            if key not in known:
                rows.append({"id":key, "url":"https://id.pinterest.com/pin/"+key[4:]+"/",
                             "category":"pending", "mode":"manual-review-only", "enabled":False,
                             "status":"discovered", "licenseHash":None})
                known.add(key)
    return unique_rows(rows)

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
    completed = reviewed_bundles(root)
    for url, rec in reviewed_urls.items():
        rows.append({"id":stable_id("skill-url",url),"kind":"skill-directory-url",
            "source":url,"state":rec["state"],"owner":rec["owner"],"adapted":True,
            "completeBundleReview":url in completed})
    return unique_rows(rows)
def pending_review(rows):
    # An implemented method or fully read entrypoint does not close its linked bundle review.
    return [row for row in rows if row.get("completeBundleReview") is not True]
HISTORY = "c82a0f99caedbfd66c7b211f175c9bd74b5eed70"
CATALOG_TREE = "cdb2603dd9eba2d9eb3ee3fa2f9022c756b9e650"

def reviewed_bundles(root):
    """Bind completion to an independently reviewed tree, file list and entry evidence."""
    ledger = read(root, RESEARCH + "/catalog-bundle-reviews.json")
    evidence = read(root, RESEARCH + "/reference-review-evidence.json")["records"]
    done = set()
    for bundle in ledger["bundles"]:
        prefix = bundle["directory"] + "/"
        rec, = [r for r in evidence if r["path"] == prefix+"SKILL.md"]
        files = bundle["files"]
        expected = "https://officialskills.sh/"+ledger["repo"]+"/"+bundle["directory"].removeprefix("skills/")
        if (rec["source"] != expected or ledger["repo"] != rec["repo"] or ledger["revision"] != rec["revision"]
                or bundle["license"] != rec["license"] or files.get(rec["licensePath"]) != rec["licenseBlob"]
                or files.get(rec["path"]) != rec["blob"] or rec["source"] in done
                or bundle["review"] != "individually-reviewed" or not bundle["assessment"]):
            raise ValueError("Review evidence mismatch")
        # Rebuild the Git tree from the recorded file identities without retrieving any content.
        def tree(directory):
            entries = {}
            for path, sha in files.items():
                if not path.startswith(directory):
                    continue
                name, sep, rest = path[len(directory):].partition("/")
                if name in ("", ".", "..") or len(sha) != 40:
                    raise ValueError("Invalid bundle file")
                if sep:
                    entries[name+"/"] = b"40000 " + name.encode() + b"\0" + tree(directory+name+"/")
                else:
                    mode = b"100755 " if path in bundle.get("executableFiles", []) else b"100644 "
                    entries[name] = mode + name.encode() + b"\0" + bytes.fromhex(sha)
            body = b"".join(entries[k] for k in sorted(entries))
            return hashlib.sha1(b"tree %d\0" % len(body) + body).digest()
        if not all(k.startswith(prefix) for k in files) or tree(prefix).hex() != bundle["tree"]:
            raise ValueError("Incomplete publisher bundle")
        done.add(rec["source"])
    return done

def catalog_queue(root):
    """Reconcile the exact retired catalog in memory. Never execute historical scripts."""
    directory = RESEARCH + "/reference-library"
    def git(*args):
        return subprocess.check_output(["git", "--no-replace-objects", *args], cwd=root)
    if git("rev-parse", HISTORY+":"+directory).decode().strip() != CATALOG_TREE:
        raise ValueError("History mismatch")
    def load(name):
        return json.loads(git("cat-file", "blob", CATALOG_TREE+":"+name))
    prov = read(root, RESEARCH+"/catalog-provenance.json")
    skill, design = load("manifest.json")["sources"]
    for src, pin in zip([skill,design],prov["sources"],strict=True):
        if any(src[k] != pin[k] for k in ("repo","revision","readmeBlob")):
            raise ValueError("Catalog source mismatch")
    urls = collections.defaultdict(list)
    for shard in skill["shards"]:
        data = load(shard["file"])
        if len(data) != shard["rows"]:
            raise ValueError("Shard mismatch")
        for line,label,url in data:
            urls[url].append(dict(line=line,label=label))
    if len(urls)!=skill["uniqueUrls"] or sum(map(len,urls.values()))!=skill["rows"]:
        raise ValueError("Catalog URL count mismatch")
    # Reconstruct the frozen state first. New reviews are a separate overlay.
    initial = prov["retiredQueue"]["entrypointSources"]
    if len(set(initial)) != prov["retiredQueue"]["entrypointReviews"]:
        raise ValueError("Invalid retirement evidence")
    evidence = {r["source"]:r for r in queue(root) if r["kind"]=="skill-directory-url" and r["source"] in initial}
    rows = []
    for url, aliases in urls.items():
        rec = evidence.get(url)
        rows.append(dict(id=stable_id("skill-url",url),kind="skill-directory-url",source=url,
            aliases=aliases,state=rec["state"] if rec else "indexed-only",owner=rec["owner"] if rec else None,
            adapted=bool(rec),completeBundleReview=False))
    data = load(design["file"])
    for path,blob,size in data["repositoryFiles"]:
        rows.append(dict(id=stable_id("design-file",design["repo"],design["revision"],path,blob),
            kind="design-file-path",source=design["repo"],path=path,blob=blob,
            state="rights-review-required",owner=None,adapted=False))
    for line,label,url in data["websiteLinks"]:
        rows.append(dict(id=stable_id("design-listing",line,url),kind="design-listing-url",
            source=url,label=label,state="rights-review-required",owner=None,adapted=False))
    rows = unique_rows(rows)
    if stable_id(rows) != prov["retiredQueue"]["snapshot"]:
        raise ValueError("Retired queue hash mismatch")
    done = reviewed_bundles(root)
    if not done.issubset(urls):
        raise ValueError("Unknown retired source")
    return [row for row in rows if row["source"] not in done]

def retirement_status(root):
    # The catalog folder is retired; unreviewed links stay pending and re-derivable from the watched pins.
    prov = read(root, RESEARCH + "/catalog-provenance.json")
    rows = [r for r in queue(root) if r["kind"] != "pinned-file-group"]
    return {"retired":True,"status":prov["status"],"retiredDate":prov["retiredDate"],
        "retiredQueue":prov["retiredQueue"],
        "reviewedPublisherBundles":len(reviewed_bundles(root)),
        "remainingCatalogReviews":prov["retiredQueue"]["pendingBundleReviews"]-len(reviewed_bundles(root)),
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
def resume_page(rows,limit,checkpoint):
    """A saved response is a cursor, never evidence of an individual review."""
    saved=json.loads(checkpoint.read_text(encoding="utf-8"))
    if not isinstance(saved,dict) or saved.get("snapshot")!=stable_id(rows):
        raise ValueError("Snapshot changed; reconcile before resuming")
    if "nextCursor" not in saved:
        raise ValueError("Missing checkpoint cursor")
    if saved["nextCursor"] is None:
        return {"snapshot":saved["snapshot"],"items":[],"nextCursor":None}
    return page(rows,limit,saved["nextCursor"],saved["snapshot"])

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
    registry=read(root,RESEARCH+"/upstream.json")["sources"]
    lifecycle=[{"repo":r["repo"],"pin":r["sha"],"mode":r["reviewMode"],
        "scope":r.get("revisionScope"),**{key:r.get(key) for key in
        ("lastObservedRevision","lastReviewedRevision","lastImplementedRevision","lastValidatedRevision")}}
        for r in registry]
    return {"revisionEvidence":lifecycle,"nativeSkills":result["skillsPerHost"],"nativeEntries":native,"exactDuplicates":result["exactDuplicates"],
        "lexicalOverlapCandidates":result["possibleOverlap"],"declaredOwnershipGroups":contracts["overlapReview"],
        "unclassifiedNativeSkills":sorted(ids-set(ownership)),"sourceInventoryByKind":by_kind,
        "upstreamRepositories":len(registry),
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
    parser.add_argument("--visual-references",action="store_true",help="Page manual reference metadata with no network access")
    parser.add_argument("--pin-list",type=Path,help="Include local one-URL-per-line discoveries without changing the registry")
    parser.add_argument("--catalog",action="store_true",help="Page retired metadata from local Git history only")
    parser.add_argument("--resume",type=Path,help="Resume a saved page from the same immutable snapshot")
    parser.add_argument("--save-page",type=Path,help="Create a new local page checkpoint without overwriting")
    args=parser.parse_args()
    if (args.resume or args.save_page) and args.batch is None:
        parser.error("Checkpoint options require --batch")
    if args.resume and (args.snapshot or args.after):
        parser.error("Choose a checkpoint or a manual cursor")
    if args.pin_list and not args.visual_references:
        parser.error("--pin-list requires --visual-references")
    if args.visual_references and (args.batch is None or args.catalog):
        parser.error("--visual-references requires --batch and a separate queue from --catalog")
    if args.catalog and args.batch is None:
        parser.error("--catalog requires --batch")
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
        if args.visual_references:
            pending=visual_queue(args.root,args.pin_list)
        else:
            pending=catalog_queue(args.root) if args.catalog else pending_review(queue(args.root))
        result=resume_page(pending,args.batch,args.resume) if args.resume else page(pending,args.batch,args.after,args.snapshot)
        if args.save_page:
            with args.save_page.open("x",encoding="utf-8") as stream:
                json.dump(result,stream,ensure_ascii=False)
    print(json.dumps(result,indent=2,ensure_ascii=False))
if __name__=="__main__":
    main()
