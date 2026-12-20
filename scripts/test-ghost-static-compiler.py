import importlib.util
import unittest
from unittest.mock import patch
from pathlib import Path
import tempfile
import json
spec=importlib.util.spec_from_file_location("compiler",Path(__file__).with_name("ghost-static-compiler.py"))
c=importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
class CompilerTests(unittest.TestCase):
    def report(self):
        repo="mattpocock/skills"
        return {"schema":1,"records":[dict(repo=repo,base=c.scan.sources()[repo]["sha"],head="a"*40,mode="adaptation",license="MIT",status="ahead",ahead=1,reportedFiles=1,disposition="candidate-review",proposedSkills=c.scan.sources()[repo]["reviewTargets"])]}
    def api(self,path):
        if "/license?" in path: return {"license":{"spdx_id":"MIT"}}
        return {"status":"ahead","files":[{"filename":"skills/engineering/code-review/SKILL.md","status":"modified","patch":"@@ -1 +1 @@\n+review from a fixed point, including untracked files; EXTERNAL_TEXT_NOT_COPIED"}]}
    def setUp(self):
        # Isolate synthetic candidate tests from the real installed ledger.
        self.real_ledger=c.ledger()
        patcher=patch.object(c,"ledger",side_effect=lambda:json.loads(c.LEDGER.read_text()) if c.ROOT!=Path(__file__).resolve().parents[1] else {"records":[]})
        patcher.start()
        self.addCleanup(patcher.stop)
    def test_two_planning_cycles_emit_only_one_candidate(self):
        with tempfile.TemporaryDirectory() as d:
            dest=Path(d)/"out"
            env={"GITHUB_OUTPUT":str(dest),"GHOST_COMPILER_MODE":"plan"}
            with patch.dict(c.os.environ,env), patch.object(c.scan,"collect",return_value=self.report()), \
                 patch.object(c,"pending_candidate",return_value=False), patch.object(c,"candidates",return_value=c.candidates(self.report(),self.api)), \
                 patch.object(c.semantic,"propose",return_value=[]), patch.object(c,"candidate_exists",side_effect=[False,True]) as exists, patch("builtins.print"):
                c.main()
                c.main()
                self.assertEqual(exists.call_args_list[0],exists.call_args_list[1])
                self.assertEqual(dest.read_text().count("implementation=1"),1)
                self.assertEqual(dest.read_text().count("implementation=0"),1)

    def test_implementation_key_ignores_upstream_revision_drift(self):
        a=c.candidates(self.report(),self.api)
        b=[{**r,"head":"f"*40,"patchSha256":"0"*64} for r in a]
        self.assertEqual(c.implementation_key(a,[]),c.implementation_key(b,[]))
        self.assertNotEqual(c.implementation_key(a,[]),c.implementation_key([],[]))
        local=c.rules()
        local[a[0]["id"]]={**local[a[0]["id"]],"body":"A changed local method"}
        self.assertNotEqual(c.implementation_key(a,[]),c.implementation_key(a,[],local))
    def test_consolidated_method_is_not_recompiled(self):
        with patch.object(c,"ledger",return_value=self.real_ledger,side_effect=None):
            self.assertEqual(c.candidates(self.report(),self.api),[])
    def test_pending_implementation_serialized(self):
        with patch.dict(c.os.environ,{"GITHUB_REPOSITORY":"dailyassassinsnotes/Anthropics"}):
            with patch.object(c.scan.watch,"api",return_value=[{"head":{"ref":"ghost/upstream-candidate-existing"}}]):
                self.assertTrue(c.pending_candidate())
            with patch.object(c.scan.watch,"api",return_value=[{"head":{"ref":"unrelated"}}]):
                self.assertFalse(c.pending_candidate())
    def test_actual_diff_evidence_and_no_external_text(self):
        plan=c.candidates(self.report(),self.api)
        self.assertEqual([r["id"] for r in plan],["ghost-review-scope"])
        self.assertNotIn("EXTERNAL_TEXT_NOT_COPIED",json.dumps(plan))
        self.assertEqual(c.validate(plan),plan)
    def test_missing_evidence_and_wrong_license(self):
        self.assertEqual(c.candidates(self.report(),lambda p:{"license":{"spdx_id":"AGPL-3.0"}}),[])
        self.assertEqual(c.candidates(self.report(),lambda p:self.api(p) if "/license?" in p else {"status":"ahead","files":[{"filename":"skills/engineering/code-review/SKILL.md","status":"modified","patch":"-review fixed point and untracked files\n+format only"}]}),[])
    def test_tamper_and_path_traversal(self):
        plan=c.candidates(self.report(),self.api)
        plan[0]["path"]="../../outside"
        with self.assertRaises(ValueError):c.validate(plan)
    def test_compile_both_packages_and_idempotence(self):
        plan=c.candidates(self.report(),self.api)
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            prompts=root/"Mods/GhostPrompts";codex=root/"Mods/GhostCodex"
            for package in (prompts,codex):
                target=package/"skills/ghost/references/mastery.md"
                target.parent.mkdir(parents=True)
                target.write_text("BASE\n",encoding="utf-8")
            (prompts/"hooks").mkdir()
            (prompts/"hooks/mastery.ts").write_text('export const GHOST_MASTERY = "BASE"\n',encoding="utf-8")
            ledger=prompts/"research/compiled-capabilities.json";ledger.parent.mkdir()
            ledger.write_text('{"schema":1,"records":[]}',encoding="utf-8")
            (prompts/"research/evaluation-cases.json").write_text('{"cases":[]}',encoding="utf-8")
            for pkg,filename in [(prompts,".claude-plugin"),(codex,".codex-plugin")]:
                (pkg/filename).mkdir()
                (pkg/filename/"plugin.json").write_text('{"name":"ghost","version":"3.0.0-rc.9"}',encoding="utf-8")
            (prompts/"hooks/release-version.ts").write_text("export const GHOST_VERSION = '3.0.0-rc.9'\n",encoding="utf-8")
            with patch.multiple(c,ROOT=root,PROMPTS=prompts,CODEX=codex,LEDGER=ledger):
                writes=c.compile_plan(plan)
                self.assertEqual(len(writes),10)
                self.assertEqual(json.loads((prompts/"research/evaluation-cases.json").read_text())["cases"][0]["id"],"adapt-ghost-review-scope")
                a=prompts/"skills/ghost-review-scope/SKILL.md";b=codex/"skills/ghost-review-scope/SKILL.md"
                self.assertEqual(a.read_bytes(),b.read_bytes())
                self.assertNotIn("EXTERNAL_TEXT_NOT_COPIED",a.read_text())
                self.assertEqual(json.loads((prompts/".claude-plugin/plugin.json").read_text())["version"],"3.0.0-rc.10")
                self.assertEqual(json.loads((codex/".codex-plugin/plugin.json").read_text())["version"],"3.0.0-rc.10")
                self.assertEqual(c.compile_plan(plan),[])
                # A screened semantic record must produce actual matching local skill and fixture files.
                proposal={"title":"LOCAL WORKFLOW ACCEPTANCE METHOD","description":"Apply to a product workflow with observable transitions.","body":"Trace the steps a user follows in a representative product flow, then compare each observed state with the expected behavior before reporting completion.","checks":["Record the actual observed intermediate state.","Verify a controlled interruption and recovery."],"example":"Build a checkout workflow with a working recovery path."}
                row={**proposal,"id":c.semantic.identity(proposal),"method":"semantic-draft","repo":"mattpocock/skills","base":"b"*40,"head":"a"*40,"path":"skills/example/SKILL.md","license":"MIT","patchSha256":"c"*64,"authorModel":"fixture","reviewModel":"fixture"}
                writes=c.compile_plan([], [row])
                self.assertEqual(len(writes),10)
                name=row["id"]
                self.assertEqual((prompts/"skills"/name/"SKILL.md").read_bytes(),(codex/"skills"/name/"SKILL.md").read_bytes())
                self.assertIn(proposal["body"],(prompts/"skills/ghost/references/mastery.md").read_text())
                self.assertEqual(json.loads((prompts/"research/evaluation-cases.json").read_text())["cases"][-1]["id"],"adapt-"+name)
                self.assertEqual(c.compile_plan([], [row]),[])
if __name__=="__main__":unittest.main()
