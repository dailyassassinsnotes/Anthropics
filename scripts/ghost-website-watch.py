"""Development-only website validator monitor. No page bodies, credentials or runtime imports."""
import argparse
import datetime
import json
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from pathlib import Path

REGISTRY = Path(__file__).resolve().parents[1] / "Mods/GhostPrompts/research/website-sources.json"
# Trust policy is separate from the editable source list. A new origin requires
# a reviewed code change; adding a disabled record never enables network access.
APPROVED_ENDPOINTS = frozenset((
    "https://officialskills.sh/", "https://getdesign.md/", "https://getdesign.md/license",
    "https://wahooart.com/", "https://wahooart.com/en/artists/top100/",
    "https://sakuga-vfx.vercel.app/", "https://sakuga-vfx.vercel.app/gallery/",
    "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6",
    "https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6",
    "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6",
    "https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback/reference/categories"
))
def item_policy(tier, operation, rights, revision, license_hash):
    """Classify reviewed rights for one item. No permission to fetch or import."""
    if tier not in ("Free","Premium","Pro","Pro+") or operation not in ("fetch","store","adapt","distribute"):
        raise ValueError("Unknown tier or operation")
    if not isinstance(rights,dict) or rights.get("tier")!=tier or rights.get("individualReview") is not True:
        return "restricted"
    if not revision or not license_hash or rights.get("revision")!=revision or rights.get("licenseHash")!=license_hash:
        return "manual-review-only"
    if tier!="Free" and rights.get("entitled") is not True:
        return "restricted"
    if not isinstance(rights.get("permissions"),dict) or rights["permissions"].get(operation) is not True:
        return "restricted"
    return "license-verified"

def load_sources(path=REGISTRY):
    config=json.loads(path.read_text(encoding="utf-8"))
    if config.get("schema") != 1 or not isinstance(config.get("sources"),list) or len(config["sources"])>100:
        raise ValueError("Invalid website registry")
    ids=set()
    urls=set()
    enabled=[]
    for row in config["sources"]:
        identifier=row.get("id")
        url=row.get("url")
        if not isinstance(identifier,str) or not identifier or identifier in ids or not isinstance(url,str) or url in urls or type(row.get("enabled")) is not bool:
            raise ValueError("Invalid or duplicate website source")
        if not row["enabled"] and row.get("mode")!="manual-review-only":
            raise ValueError("Disabled endpoints must remain manual")
        ids.add(identifier)
        urls.add(url)
        if row["enabled"]:
            if row.get("mode")!="metadata-only" or url not in APPROVED_ENDPOINTS:
                raise ValueError("Unapproved enabled endpoint")
            enabled.append(url)
    return tuple(enabled)
SOURCES=load_sources()
AGENT="GhostResearchMetadata/1.0"
MAX_ROBOTS_BYTES=262144
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None
def request(url, method):
    opener=urllib.request.build_opener(NoRedirect(),urllib.request.ProxyHandler({}))
    return opener.open(urllib.request.Request(url,method=method,headers={"User-Agent":AGENT}),timeout=10)
def observe(url, fetch=request):
    if url not in SOURCES:
        raise ValueError("Unapproved URL")
    origin=urllib.parse.urlsplit(url)
    robots_url=urllib.parse.urlunsplit((origin.scheme,origin.netloc,"/robots.txt","",""))
    try:
        with fetch(robots_url,"GET") as response:
            data=response.read(MAX_ROBOTS_BYTES+1)
            if len(data)>MAX_ROBOTS_BYTES:
                return {"url":url,"state":"robots-unverified"}
            text=data.decode("utf-8-sig")
            # HTML or an unrecognizable proxy error is not a robots policy.
            lines=[line.split("#",1)[0].strip() for line in text.splitlines()]
            if any(line and ":" not in line for line in lines) or any("<" in line for line in lines) or not any(line.lower().startswith("user-agent:") for line in lines):
                return {"url":url,"state":"robots-unverified"}
            rules=urllib.robotparser.RobotFileParser()
            rules.parse(text.splitlines())
            if not rules.can_fetch(AGENT,url):
                return {"url":url,"state":"robots-disallowed"}
    except (OSError,ValueError,UnicodeError):
        return {"url":url,"state":"robots-unverified"}
    try:
        with fetch(url,"HEAD") as response:
            headers=response.headers
            # Validators are opaque data; bound size and never interpret them as instructions.
            validators={key:headers[key][:512] for key in ("ETag","Last-Modified") if headers.get(key)}
            if not validators:
                return {"url":url,"state":"no-validator"}
            return {"url":url,"state":"observed","validators":validators}
    except (OSError,ValueError):
        return {"url":url,"state":"unavailable"}
def compare(current,previous):
    old={row["url"]:row for row in previous}
    result=[]
    for row in current:
        prior=old.get(row["url"])
        if row["state"]!="observed":
            decision="unverified"
        elif not prior or prior.get("state")!="observed":
            decision="baseline-observed"
        elif prior.get("validators")!=row.get("validators"):
            decision="review-required"
        else:
            decision="validators-unchanged"
        result.append({**row,"comparison":decision})
    return result
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--review-items",type=Path,help="Check a local rights evidence batch without making network requests")
    parser.add_argument("--baseline",type=Path)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    if args.review_items:
        if args.baseline or args.review_items.stat().st_size>1048576:
            parser.error("Use an isolated rights batch up to 1 MiB")
        records=json.loads(args.review_items.read_text(encoding="utf-8"))
        if not isinstance(records,list) or not 1<=len(records)<=200:
            parser.error("Supply 1–200 item decisions")
        decisions=[]
        seen=set()
        for item in records:
            identifier=item["id"]
            operation=item["operation"]
            if not isinstance(identifier,str) or not 1<=len(identifier)<=160 or (identifier,operation) in seen:
                raise ValueError("Invalid or duplicate item decision")
            seen.add((identifier,operation))
            rights=item.get("rights")
            if isinstance(rights,dict) and rights.get("id")!=identifier:
                rights=None
            state=item_policy(item["tier"],operation,rights,item.get("revision"),item.get("licenseHash"))
            decisions.append(dict(id=identifier,operation=operation,state=state))
        with args.output.open("x",encoding="utf-8") as stream:
            json.dump({"scope":"Local evidence consistency only. No acquisition.","decisions":decisions},stream,indent=2)
        return
    previous=[]
    if args.baseline and args.baseline.is_file():
        previous=json.loads(args.baseline.read_text(encoding="utf-8"))["records"]
    report={"schema":1,"observedAt":datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "scope":"HTTP HEAD validators only after robots verification; no catalogue content, no exhaustive coverage and no auto-import.",
        "records":compare([observe(url) for url in SOURCES],previous)}
    args.output.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,indent=2))
if __name__=="__main__":
    main()
