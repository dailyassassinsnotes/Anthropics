"""Local-only Ghost skill admission and overlap screening; not semantic proof."""
import argparse
import json
import re
from pathlib import Path
from itertools import combinations

ROOT=Path(__file__).resolve().parents[1]
MIN_BODY=201
MAX_LINES=500
MAX_DESCRIPTION=1536
# Generic execution boundary wording must not cause unrelated skills to look identical.
BOILERPLATE=re.compile(r"^(?:For (?:prompt improvement|prompt rewriting|prompt optimization|direct authorized work|separately authorized work)|When (?:optimizing|rewriting) a prompt|For direct execution)[^\n]*$",re.I|re.M)
def tokens(text):
    text=BOILERPLATE.sub("",text)
    return re.findall(r"[a-z0-9]+",text.casefold())
def grams(text):
    w=tokens(text)
    return {tuple(w[i:i+3]) for i in range(max(0,len(w)-2))}
def overlap(a,b):
    x,y=grams(a),grams(b)
    if min(len(x),len(y))<12: return 0.0,0.0
    common=len(x&y)
    return common/len(x|y),common/min(len(x),len(y))
def is_duplicate(a,b):
    x,y=tokens(a),tokens(b)
    if x and x==y: return True
    j,c=overlap(a,b)
    return j>=0.55 or c>=0.85
def parse_skill(path):
    if path.is_symlink() or path.parent.is_symlink():raise ValueError("Symlink skill: "+path.parent.name)
    text=path.read_text(encoding="utf-8")
    parts=text.split("---\n",2)
    if len(parts)!=3 or parts[0]:raise ValueError("Invalid skill frontmatter: "+path.parent.name)
    name=re.search(r"^name: (ghost(?:-[a-z0-9-]+)?)$",parts[1],re.M)
    desc=re.search(r"^description: (.+)$",parts[1],re.M)
    if not name or name[1]!=path.parent.name or not desc:raise ValueError("Invalid skill metadata: "+path.parent.name)
    description=desc[1].strip().strip('"').strip("'")
    if not description or len(description)>MAX_DESCRIPTION:raise ValueError("Invalid description size: "+path.parent.name)
    body=parts[2].strip()
    prose="\n".join(l for l in body.splitlines() if not l.startswith("#"))
    if len(prose.strip())<MIN_BODY:raise ValueError("Skill instructions must exceed 200 characters: "+path.parent.name)
    if len(text.splitlines())>=MAX_LINES:raise ValueError("Move long references out of SKILL.md: "+path.parent.name)
    return {"id":name[1],"description":description,"body":body}
def catalog(root):
    return [parse_skill(p) for p in sorted((root/"skills").glob("*/SKILL.md"))]
def check_candidate(body,description,existing):
    if not isinstance(body,str) or len(body.strip())<MIN_BODY or not isinstance(description,str) or not description.strip() or len(description)>MAX_DESCRIPTION or "\n" in description:
        raise ValueError("Candidate skill lacks a useful method or valid trigger description")
    for other in existing:
        if is_duplicate(body,other["body"]) or tokens(description)==tokens(other["description"]):
            # Block publication. A maintainer must decide whether to strengthen the
            # canonical skill, retain distinct methods or reject the proposed duplicate.
            raise ValueError("Potential duplicate; review and merge into "+other["id"])
def audit(root):
    a=catalog(root/"Mods/GhostPrompts")
    b=catalog(root/"Mods/GhostCodex")
    if a!=b:raise ValueError("Native skill metadata/body mismatch")
    if len({x["id"] for x in a})!=len(a):raise ValueError("Duplicate skill ID")
    similar=[]
    for x,y in combinations(a,2):
        if tokens(x["body"])==tokens(y["body"]):raise ValueError("Exact duplicate skill bodies: "+x["id"]+" and "+y["id"])
        j,c=overlap(x["body"],y["body"])
        if j>=0.55 or c>=0.85:similar.append({"a":x["id"],"b":y["id"],"jaccard":round(j,3),"containment":round(c,3),"status":"review-required"})
    return {"skillsPerHost":len(a),"exactDuplicates":0,"possibleOverlap":similar,"scope":"Normalized three-word phrase overlap is a screening heuristic, not semantic equivalence."}
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=Path,default=ROOT)
    args=parser.parse_args()
    print(json.dumps(audit(args.root),indent=2))
