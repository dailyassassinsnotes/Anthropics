import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("engine",Path(__file__).with_name("ghost-upstream-intelligence.py"))
engine=importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)

class CandidateTests(unittest.TestCase):
    def fake(self, changed, license_id=None, files=None, status="ahead"):
        registry=engine.sources()
        def api(path):
            for repo,row in registry.items():
                prefix="/repos/"+engine.watch.endpoint(row)
                if path==prefix: return {"license":{"spdx_id":license_id or row.get("license","MIT")},"id":row.get("githubId"),"full_name":engine.watch.endpoint(row)}
                if path==prefix+"/commits/"+row["branch"]:
                    return {"sha":"a"*40 if repo in changed else row["sha"]}
                if path.startswith(prefix+"/compare/"):
                    return {"status":status,"ahead_by":1,"files":files if files is not None else [{"filename":"untrusted text; never copied"}]}
            raise AssertionError(path)
        return api
    def test_genga_slot_across_two_cycles(self):
        external={"head":{"repo":{"full_name":"fork/Anthropics"},"ref":"ghost/genga-sync-aaaaaaaaaaaa"}}
        open_pulls=[external]*100
        def api(path):
            self.assertIn("/pulls?state=open&base=main&per_page=100&page=",path)
            index=int(path.rsplit("=",1)[1])-1
            return open_pulls[100*index:100*(index+1)]
        for rev in ["a"*12,"b"*12]:
            if not engine.watch.pending_genga(api):
                open_pulls.append({"head":{"repo":{"full_name":"dailyassassinsnotes/Anthropics"},
                                           "ref":"ghost/genga-sync-"+rev}})
        self.assertEqual(len(open_pulls),101)
        open_pulls.pop()
        self.assertFalse(engine.watch.pending_genga(api))
        with self.assertRaises(ValueError):
            engine.watch.pending_genga(lambda path: [external]*100)
        with self.assertRaises(ValueError):
            engine.watch.pending_genga(lambda path: {"error":"unavailable"})

    def test_api_response_bound_and_path(self):
        from unittest.mock import patch, MagicMock
        with self.assertRaises(ValueError):
            engine.watch.api("https://example.com/")
        response=MagicMock()
        response.__enter__.return_value=response
        response.read.return_value=b"{}"
        opener=MagicMock()
        opener.open.return_value=response
        with patch.object(engine.watch.urllib.request,"build_opener",return_value=opener):
            self.assertEqual(engine.watch.api("/repos/example/project"),{})
            response.read.assert_called_with(engine.watch.MAX_RESPONSE_BYTES+1)
            with patch.object(engine.watch,"MAX_RESPONSE_BYTES",4):
                response.read.return_value=b"12345"
                with self.assertRaises(ValueError):
                    engine.watch.api("/repos/example/project")
    def test_moved_and_unavailable_do_not_disable_other_candidates(self):
        fake=self.fake({"anthropics/skills","Shrey113/Adb-Device-Manager-2"})
        def fetch(path):
            if "Shrey113/" in path: return {"id":1}
            if "mattpocock/" in path: raise TimeoutError()
            return fake(path)
        report=engine.collect(fetch,tolerate_unavailable=True)
        self.assertEqual([r["repo"] for r in report["records"]],["anthropics/skills"])

    def test_registry_validates_aliases_and_new_sources(self):
        import tempfile, json
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"registry"
            item=dict(repo="new/catalog",sha="a"*40,branch="HEAD",reviewMode="metadata-only")
            for name in ["new/../x","new/catalog?ref=a","NEW/CATALOG","user/%20","host:443/a","u/.."]:
                p.write_text(json.dumps({"sources":[item,dict(item,repo=name)]}))
                with self.assertRaises(ValueError): engine.watch.registry(p)
            p.write_text(json.dumps({"sources":[item]}))
            self.assertEqual(engine.watch.registry(p),[item])

    def test_transient_reads_are_bounded_and_writes_are_never_replayed(self):
        from unittest.mock import patch
        with patch.object(engine.watch.time,"sleep"), patch.object(engine.watch,"_request",side_effect=TimeoutError()) as request:
            with self.assertRaises(TimeoutError):engine.watch.api("/repos/example/catalog")
            self.assertEqual(request.call_count,3)
            with self.assertRaises(TimeoutError):engine.watch.api("/repos/example/catalog/issues",{})
            self.assertEqual(request.call_count,4)

    def test_unchanged(self):
        self.assertEqual(engine.collect(self.fake(set()))["records"],[])
    def test_original_review_targets_no_untrusted_content(self):
        report=engine.collect(self.fake({"mattpocock/skills"}))
        row=report["records"][0]
        self.assertEqual(row["proposedSkills"],["ghost-domain-contract","ghost-continuity"])
        self.assertNotIn("untrusted text",engine.canonical(report))
        self.assertEqual(row["disposition"],"candidate-review")
    def test_defensive_and_unknown_license(self):
        row=engine.collect(self.fake({"elder-plinius/OBLITERATUS"}))["records"][0]
        self.assertEqual((row["disposition"],row["proposedSkills"]),("metadata-only",[]))
        row=engine.collect(self.fake({"anthropics/skills"},"NOASSERTION"))["records"][0]
        self.assertEqual((row["disposition"],row["proposedSkills"]),("manual-review",[]))
    def test_expanded_registry_and_restricted_sources_never_fetch_diffs(self):
        self.assertIn("mandiant/flare-vm",engine.sources())
        restricted={"mandiant/flare-vm","VoltAgent/awesome-agent-skills","Shrey113/Adb-Device-Manager-2","finktheartist/sakuga-vfx","shoelace-style/webawesome","11ty/buildawesome","FortAwesome/Font-Awesome","p-e-w/heretic","script-ill/HydraStrike","firecrawl/firecrawl","ComposioHQ/awesome-claude-skills","togg53192-cmd/jailbreaks","2captcha/2captcha-mcp","The-Web-Scraping-Insider/awesome-web-scraping-skills","biolend83/tubehaus"}
        fake=self.fake(restricted)
        def api(path):
            if "/compare/" in path: self.fail("restricted source diff must not be fetched")
            return fake(path)
        report=engine.collect(api)
        self.assertEqual(len(report["records"]),len(restricted))
        for row in report["records"]:
            self.assertEqual((row["disposition"],row["proposedSkills"]),("manual-review" if row["repo"].startswith("Shrey113/") else "metadata-only",[]))
    def test_dec08_permissive_source_targets(self):
        expected={"asymptote-labs/agent-beacon":["ghost-continuity"],"EL4CTEO/rust-blender-mcp":["ghost-technical-art"]}
        for row in engine.collect(self.fake(set(expected)))["records"]:
            self.assertEqual(row["disposition"],"candidate-review")
            self.assertEqual(row["proposedSkills"],expected[row["repo"]])
    def test_unslop_targets_and_license_gate(self):
        changed={"erkamyaman/unslop-anything"}
        row=engine.collect(self.fake(changed))["records"][0]
        self.assertEqual(row["proposedSkills"],["ghost-design-system","ghost-runtime-review","ghost-web"])
        self.assertEqual(row["disposition"],"candidate-review")
        row=engine.collect(self.fake(changed,"NOASSERTION"))["records"][0]
        self.assertEqual(row["disposition"],"manual-review")
        self.assertEqual(row["proposedSkills"],[])
    def test_registry_routes_new_source_and_holds_license_drift(self):
        changed = {"CharlieDreemur/Anyone3D"}
        row = engine.collect(self.fake(changed))["records"][0]
        self.assertEqual(row["proposedSkills"], ["ghost-technical-art"])
        drift = engine.collect(self.fake(changed, "Apache-2.0"))
        row = drift["records"][0]
        self.assertEqual((row["disposition"], row["proposedSkills"]), ("manual-review", []))
        row["disposition"] = "candidate-review"
        with self.assertRaises(ValueError):
            engine.validate(drift)

    def test_registry_requires_shared_targets_and_adaptation_rights(self):
        import json, tempfile
        with tempfile.TemporaryDirectory() as d:
            path = Path(d)/"registry.json"
            for mode, targets in [("metadata-only", ["ghost-web"]), ("defensive-only", ["ghost-web"]),
                                  ("adaptation", ["ghost-nosuchskill"]), ("adaptation", ["../ghost-web"]),
                                  ("adaptation", ["ghost-web", "ghost-web"]), ("adaptation", "ghost-web")]:
                path.write_text(json.dumps({"sources":[dict(repo="new/catalog", sha="a"*40,
                    branch="HEAD", reviewMode=mode, reviewTargets=targets)]}))
                with self.assertRaises(ValueError):
                    engine.watch.registry(path)

    def test_motion_metadata_and_metric_review(self):
        changed = {"Bndrwe/andrewframes", "duozokker/bridge-anything"}
        fake = self.fake(changed)
        def read(path):
            if "andrewframes/compare/" in path:
                self.fail("metadata-only sources must never trigger code comparison")
            return fake(path)
        first = engine.collect(read)
        self.assertEqual(first, engine.collect(read))
        motion, metrics = first["records"]
        self.assertEqual((motion["disposition"],motion["proposedSkills"]), ("metadata-only", []))
        self.assertEqual(metrics["proposedSkills"], ["ghost-connector-contract"])
        changed_license = engine.collect(self.fake(changed, "Apache-2.0"))["records"][1]
        self.assertEqual((changed_license["disposition"],changed_license["proposedSkills"]), ("manual-review", []))

    def test_divergence_and_cap(self):
        for kwargs in [{"status":"diverged"},{"files":[{}]*300}]:
            row=engine.collect(self.fake({"mattpocock/skills"},**kwargs))["records"][0]
            self.assertEqual(row["disposition"],"manual-review")
    def test_reject_tampering_and_duplicate(self):
        report=engine.collect(self.fake({"mattpocock/skills"}))
        report["records"][0]["proposedSkills"]=["arbitrary-shell"]
        with self.assertRaises(ValueError): engine.validate(report)
        report=engine.collect(self.fake({"mattpocock/skills"}))
        report["records"].append(report["records"][0])
        with self.assertRaises(ValueError): engine.validate(report)
    def test_deterministic(self):
        api=self.fake({"mattpocock/skills","ayghri/i-have-adhd"})
        self.assertEqual(engine.canonical(engine.collect(api)),engine.canonical(engine.collect(api)))
if __name__=="__main__": unittest.main()
