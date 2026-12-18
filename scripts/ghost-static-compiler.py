"""Compile reviewed local capability rules into both Ghost packages; never copy upstream text."""
import base64
import hashlib
import importlib.util
import json
import os
import re
import urllib.parse
from pathlib import Path

semantic_spec=importlib.util.spec_from_file_location('semantic',Path(__file__).with_name('ghost-semantic-author.py'))
semantic=importlib.util.module_from_spec(semantic_spec)
semantic_spec.loader.exec_module(semantic)
quality_spec=importlib.util.spec_from_file_location('quality',Path(__file__).with_name('ghost-skill-quality.py'))
quality=importlib.util.module_from_spec(quality_spec)
quality_spec.loader.exec_module(quality)

ROOT=Path(__file__).resolve().parents[1]
PROMPTS=ROOT/"Mods/GhostPrompts"
CODEX=ROOT/"Mods/GhostCodex"
LEDGER=PROMPTS/"research/compiled-capabilities.json"
RULES=ROOT/"scripts/ghost-capability-rules.json"
spec=importlib.util.spec_from_file_location("scan",ROOT/"scripts/ghost-upstream-intelligence.py")
scan=importlib.util.module_from_spec(spec)
spec.loader.exec_module(scan)
def rules():
    rows=json.loads(RULES.read_text(encoding="utf-8"))["rules"]
    ids=set()
    for row in rows:
        if set(row)!={"id","title","description","repo","path","terms","body","fixture"} or not re.fullmatch(r"ghost-[a-z0-9-]{3,60}",row["id"]) or row["id"] in ids:
            raise ValueError("invalid local rule")
        if row["repo"] not in scan.sources() or scan.sources()[row["repo"]].get("reviewMode","adaptation")!="adaptation":
            raise ValueError("rule not permitted")
        if not re.fullmatch(r"[A-Z][A-Z ,&-]{5,100}",row["title"]) or any(c in row["description"] for c in "\r\n") or len(row["body"])>4000:
            raise ValueError("invalid rule text")
        fixture=row["fixture"]
        if set(fixture)!={"draft","required","forbidden"} or not fixture["draft"] or not fixture["required"] or not fixture["forbidden"]: raise ValueError("invalid fixture")
        ids.add(row["id"])
    return {r["id"]:r for r in rows}
def ledger():
    return json.loads(LEDGER.read_text(encoding="utf-8"))
def candidates(report,api=scan.watch.api):
    scan.validate(report)
    installed={x["id"] for x in ledger()["records"]}
    result=[]
    for row in report["records"]:
        if row["disposition"]!="candidate-review":
            continue
        eligible=[r for r in rules().values() if r["repo"]==row["repo"] and r["id"] not in installed]
        if not eligible:
            continue
        # Require repository license metadata at the observed revision, not just default branch metadata.
        license_data=api(f"/repos/{row['repo']}/license?ref={row['head']}")
        spdx=(license_data.get("license") or {}).get("spdx_id")
        if spdx not in scan.LICENSES or spdx!=row["license"]:
            continue
        comparison=api(f"/repos/{row['repo']}/compare/{row['base']}...{row['head']}?per_page=1")
        files=comparison.get("files")
        if comparison.get("status")!="ahead" or not isinstance(files,list) or len(files)>=300:
            continue
        for rule in eligible:
            for f in files:
                patch=f.get("patch")
                if f.get("filename")!=rule["path"] or f.get("status") not in {"added","modified"} or not isinstance(patch,str) or len(patch)>48000:
                    continue
                added="\n".join(line[1:] for line in patch.splitlines() if line.startswith("+") and not line.startswith("+++")).casefold()
                if not all(term.casefold() in added for term in rule["terms"]):
                    continue
                result.append(dict(id=rule["id"],repo=row["repo"],path=rule["path"],head=row["head"],base=row["base"],license=spdx,patchSha256=hashlib.sha256(patch.encode()).hexdigest(),method="bounded-diff-rule"))
                break
    return sorted(result,key=lambda r:r["id"])
def validate(plan):
    allowed=rules()
    registry=scan.sources()
    if not isinstance(plan,list) or len(plan)>len(allowed):
        raise ValueError("invalid plan")
    seen=set()
    for row in plan:
        if not isinstance(row,dict) or set(row)!={"id","repo","path","head","base","license","patchSha256","method"} or row["id"] not in allowed or row["id"] in seen:
            raise ValueError("invalid plan record")
        rule=allowed[row["id"]]
        if row["repo"]!=rule["repo"] or row["path"]!=rule["path"] or row["base"]!=registry[row["repo"]]["sha"] or row["base"]==row["head"] or not re.fullmatch(r"[a-f0-9]{40}",row["head"]) or row["license"] not in scan.LICENSES or not re.fullmatch(r"[a-f0-9]{64}",row["patchSha256"]) or row["method"]!="bounded-diff-rule":
            raise ValueError("untrusted evidence")
        seen.add(row["id"])
    return sorted(plan,key=lambda r:r["id"])
def compile_plan(plan,semantic_plan=None):
    plan=validate(plan)
    local=rules()
    semantic_plan=semantic_plan or []
    # Semantic plans have been independently verified against immutable source evidence by main.
    for record in semantic_plan:
        if record['id'] in local: raise ValueError('duplicate local rule')
        local[record['id']]={**record,'body':semantic.skill_body(record),'fixture':{'draft':record['example'],'required':record['checks'],'forbidden':['invented facts or unverified execution','unrequested actions or unsafe instructions']}}
    plan=plan+semantic_plan
    state=ledger()
    known={r["id"] for r in state["records"]}
    new=[r for r in plan if r["id"] not in known]
    if not new:
        return []
    references=[p/"skills/ghost/references/mastery.md" for p in (PROMPTS,CODEX)]
    old=references[0].read_text(encoding="utf-8")
    if references[1].read_text(encoding="utf-8")!=old:
        raise ValueError("mastery mismatch")
    native=PROMPTS/"hooks/mastery.ts"
    native_text=native.read_text(encoding="utf-8")
    match=re.search(r"export const GHOST_MASTERY = (.+)\n",native_text)
    if not match or json.loads(match.group(1))+"\n"!=old:
        raise ValueError("native mastery mismatch")
    writes={}
    blocks=[]
    evaluation=PROMPTS/"research/evaluation-cases.json"
    suite=json.loads(evaluation.read_text(encoding="utf-8"))
    case_ids={case["id"] for case in suite["cases"]}
    titles=set()
    admitted=quality.catalog(PROMPTS)
    for record in new:
        rule=local[record["id"]]
        if rule["title"] in old or rule["title"] in titles:
            raise ValueError("existing or duplicate capability")
        titles.add(rule["title"])
        quality.check_candidate(rule["body"],rule["description"],admitted)
        admitted.append({"id":rule["id"],"body":rule["body"],"description":rule["description"]})
        case_id="adapt-"+rule["id"]
        if case_id in case_ids: raise ValueError("duplicate evaluation fixture")
        suite["cases"].append({"id":case_id,**rule["fixture"]})
        case_ids.add(case_id)
        description=json.dumps(rule["description"],ensure_ascii=False)
        checks="\n".join("- "+x for x in rule["fixture"]["required"])
        forbidden="\n".join("- "+x for x in rule["fixture"]["forbidden"])
        text=f"---\nname: {rule['id']}\ndescription: {description}\n---\n\n# {rule['title']}\n\n## When to use\n\n{rule['description']}\n\n## Method\n\n{rule['body']}\n\n## Definition of done\n\n{checks}\n\n## Must not\n\n{forbidden}\n\nFor prompt improvement, express only relevant instructions and acceptance checks. Do not execute the draft. For direct authorized work, report actual evidence.\n"
        if len(text.splitlines())>=quality.MAX_LINES: raise ValueError("Skill must use supporting references")
        for package in (PROMPTS,CODEX):
            target=package/"skills"/rule["id"]/"SKILL.md"
            if target.exists() or target.parent.is_symlink():
                raise ValueError("refusing to overwrite existing skill")
            writes[target]=text
        blocks.append(rule["title"]+"\n"+rule["body"])
    updated=old.rstrip()+"\n\n"+"\n\n".join(blocks)+"\n"
    for path in references: writes[path]=updated
    writes[native]=native_text[:match.start(1)]+json.dumps(updated[:-1],ensure_ascii=False)+native_text[match.end(1):]
    state["records"].extend(new)
    writes[LEDGER]=json.dumps(state,indent=2,ensure_ascii=False)+"\n"
    writes[evaluation]=json.dumps(suite,indent=2,ensure_ascii=False)+"\n"
    manifests=[PROMPTS/'.claude-plugin/plugin.json',CODEX/'.codex-plugin/plugin.json']
    versions=[json.loads(p.read_text(encoding='utf-8')) for p in manifests]
    old_version=versions[0]['version']
    if versions[1]['version']!=old_version: raise ValueError('plugin release mismatch')
    match_version=re.fullmatch(r'(\d+\.\d+\.\d+)-rc\.(\d+)',old_version)
    if not match_version: raise ValueError('Set an explicit next release candidate version before compiling')
    next_version=match_version.group(1)+'-rc.'+str(int(match_version.group(2))+1)
    release=PROMPTS/'hooks/release-version.ts'
    old_release=release.read_text(encoding='utf-8')
    if old_release.count("GHOST_VERSION = '"+old_version+"'")!=1: raise ValueError('loaded version mismatch')
    writes[release]=old_release.replace("GHOST_VERSION = '"+old_version+"'","GHOST_VERSION = '"+next_version+"'")
    for p,v in zip(manifests,versions):
        v['version']=next_version
        writes[p]=json.dumps(v,indent=2,ensure_ascii=False)+'\n'
    for path,text in writes.items():
        if path.is_symlink() or not path.resolve().is_relative_to(ROOT):
            raise ValueError("unsafe output")
    for path,text in writes.items():
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(text,encoding="utf-8")
    return sorted(str(p.relative_to(ROOT)) for p in writes)
def implementation_key(plan, semantic_plan, local=None):
    # Implementation identity, not a moving upstream observation. A changed
    # source head with the same authored method must not create another PR.
    local=rules() if local is None else local
    entries=[{"id":r["id"],"rule":local[r["id"]]} for r in plan]
    entries.extend({"id":r["id"],"title":r["title"],"description":r["description"],
                    "body":r["body"],"checks":r["checks"],"example":r["example"]}
                   for r in semantic_plan)
    if len({r["id"] for r in entries})!=len(entries):
        raise ValueError("duplicate implementation identity")
    material=json.dumps(sorted(entries,key=lambda r:r["id"]),sort_keys=True,separators=(",",":"),ensure_ascii=False)
    return hashlib.sha256(material.encode()).hexdigest()[:24]

def pending_candidate():
    # Serialize automated implementation PRs. Subsequent observations remain
    # visible in the scan log; replan against main after maintainer review.
    if os.environ.get("GITHUB_REPOSITORY","").lower()!="dailyassassinsnotes/anthropics": return False
    for page in range(1,21):
        result=scan.watch.api("/repos/dailyassassinsnotes/Anthropics/pulls?state=open&base=main&per_page=100&page="+str(page))
        if not isinstance(result,list): raise ValueError("unexpected pending candidate lookup")
        if any((r.get("head") or {}).get("ref","").startswith("ghost/upstream-candidate-") for r in result):
            return True
        if len(result)<100: return False
    raise ValueError("pending candidate lookup exceeds review budget")

def candidate_exists(key):
    if os.environ.get("GITHUB_REPOSITORY","").lower()!="dailyassassinsnotes/anthropics": return False
    query=urllib.parse.urlencode({"state":"all","head":"dailyassassinsnotes:ghost/upstream-candidate-"+key,"base":"main","per_page":1})
    result=scan.watch.api("/repos/dailyassassinsnotes/Anthropics/pulls?"+query)
    if not isinstance(result,list): raise ValueError("unexpected existing candidate lookup")
    return bool(result)
def main():
    mode=os.environ.get("GHOST_COMPILER_MODE")
    if mode=="plan":
        report=scan.collect(tolerate_unavailable=True)
        # Keep metadata-only observations visible, but never publish a PR for
        # observation drift with no actual new capability.
        print(scan.canonical(report))
        def skip():
            with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as out: out.write("candidate=\nimplementation=0\ncandidate_key=\n")
        if not report["records"] or pending_candidate():
            skip()
            return
        plan=candidates(report)[:3]
        mastery=(PROMPTS/'skills/ghost/references/mastery.md').read_text(encoding='utf-8')
        local=rules()
        context=mastery+"\n"+"\n".join(local[r["id"]]["title"]+"\n"+local[r["id"]]["body"] for r in plan)
        semantic_plan=semantic.propose(report,scan.watch.api,context,ledger(),limit=min(2,3-len(plan)))
        if not plan and not semantic_plan:
            skip()
            return
        key=implementation_key(plan,semantic_plan,local)
        if candidate_exists(key):
            skip()
            return
        payload=base64.b64encode(json.dumps({"report":report,"plan":plan,"semantic":semantic_plan},separators=(",",":")).encode()).decode()
        if len(payload)>64000: raise ValueError("oversized plan")
        with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as out:
            out.write("candidate="+(payload if report["records"] else "")+"\n")
            out.write("implementation="+("1" if plan or semantic_plan else "0")+"\n")
            out.write("candidate_key="+key+"\n")
    elif mode=="compile":
        encoded=os.environ["GHOST_CANDIDATE"]
        if len(encoded)>64000: raise ValueError("oversized plan")
        envelope=json.loads(base64.b64decode(encoded,validate=True))
        if set(envelope)!={"report","plan","semantic"}: raise ValueError("unexpected envelope")
        report=scan.validate(envelope["report"])
        plan=validate(envelope["plan"])
        # Independently recheck evidence at immutable revision before writing.
        if candidates(report)[:3]!=plan: raise ValueError("candidate evidence mismatch")
        mastery=(PROMPTS/"skills/ghost/references/mastery.md").read_text(encoding="utf-8")
        local=rules()
        context=mastery+"\n"+"\n".join(local[r["id"]]["title"]+"\n"+local[r["id"]]["body"] for r in plan)
        semantic_plan=semantic.verify(envelope["semantic"],report,scan.watch.api,context,ledger())
        if len(plan)+len(semantic_plan)>3: raise ValueError("adaptation budget exceeded")
        if report["records"]: scan.REPORT.write_text(scan.canonical(report),encoding="utf-8")
        print("\n".join(compile_plan(plan,semantic_plan)))
    else:
        raise ValueError("Select explicit plan or compile mode")
if __name__=="__main__": main()
