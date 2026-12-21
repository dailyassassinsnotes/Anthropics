import importlib.util
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("coverage",ROOT/"scripts/ghost-coverage-audit.py")
coverage=importlib.util.module_from_spec(spec)
spec.loader.exec_module(coverage)
class CoverageTests(unittest.TestCase):
    def test_manual_media_checkpoint(self):
        import tempfile
        import json
        rows=coverage.visual_queue(ROOT)
        self.assertGreaterEqual(len(rows),22)
        self.assertTrue(all(not row["enabled"] and row["mode"]=="manual-review-only" for row in rows))
        with tempfile.TemporaryDirectory() as folder:
            links=Path(folder)/"links"
            links.write_text(rows[0]["url"].replace("id.","www.")+"\nhttps://pinterest.com/pin/12345678901234567/\n"*2)
            expanded=coverage.visual_queue(ROOT,links)
            self.assertEqual(len(expanded),len(rows)+1)
            self.assertEqual(next(x for x in expanded if x["id"]=="pin-12345678901234567")["status"],"discovered")
            checkpoint=Path(folder)/"page"
            first=coverage.page(expanded,9)
            checkpoint.write_text(json.dumps(first))
            self.assertEqual(first["items"]+coverage.resume_page(expanded,200,checkpoint)["items"],expanded)
            expanded[0]["licenseHash"]="changed"
            with self.assertRaisesRegex(ValueError,"Snapshot changed"):
                coverage.resume_page(expanded,5,checkpoint)
        for url in ["https://pinterest.com@other.test/pin/123456789012/",
                    "http://pinterest.com/pin/123456789012/",rows[0]["url"]+"?redirect=other"]:
            with self.assertRaises(ValueError):
                coverage.pin_id(url)

    def test_replay_when_history_available(self):
        import subprocess
        if subprocess.run(["git","cat-file","-e",coverage.HISTORY],cwd=ROOT,capture_output=True).returncode:
            self.skipTest("Shallow clone without retired snapshot")
        rows=coverage.catalog_queue(ROOT)
        self.assertEqual(len(rows),coverage.retirement_status(ROOT)["remainingCatalogReviews"])
        self.assertEqual(len(set(r["id"] for r in rows)),len(rows))
        self.assertFalse({r["source"] for r in rows} & coverage.reviewed_bundles(ROOT))
        self.assertEqual(sum(len(r.get("aliases",[]))-1 for r in rows if "aliases" in r),5)
        self.assertFalse((ROOT/coverage.RESEARCH/"reference-library").exists())

    def test_reject_partial_tree(self):
        from unittest.mock import patch
        read=coverage.read
        def partial(root,path):
            obj=read(root,path)
            if path.endswith("catalog-bundle-reviews.json"):
                obj["bundles"][1]["files"].pop("skills/webapp-testing/examples/console_logging.py")
            return obj
        with patch.object(coverage,"read",partial), self.assertRaises(ValueError):
            coverage.reviewed_bundles(ROOT)

    def test_checkpoint_after_interruption_and_after_exhaustion(self):
        import tempfile,json
        rows=[{"id":str(n)} for n in range(3)]
        with tempfile.TemporaryDirectory() as d:
            saved=Path(d)/"page.json"
            saved.write_text(json.dumps(coverage.page(rows,2)))
            last=coverage.resume_page(rows,2,saved)
            self.assertEqual(last["items"],rows[2:])
            with self.assertRaises(ValueError):coverage.resume_page(rows[:-1],2,saved)
            saved.write_text(json.dumps(last))
            self.assertEqual(coverage.resume_page(rows,2,saved)["items"],[])

    def test_batch_resume(self):
        rows=[{"id":str(i).zfill(4)} for i in range(451)]
        first=coverage.page(rows,200)
        second=coverage.page(rows,200,first["nextCursor"],first["snapshot"])
        third=coverage.page(rows,200,second["nextCursor"],second["snapshot"])
        self.assertEqual(first["items"]+second["items"]+third["items"],rows)
        self.assertIsNone(third["nextCursor"])
        with self.assertRaises(ValueError):
            coverage.page(rows+[{"id":"new"}],200,first["nextCursor"],first["snapshot"])
        with self.assertRaises(ValueError):
            coverage.page(rows,201)
    def test_partial_review_stays_in_queue(self):
        rows=[{"state":"pending"},{"state":"excerpt-reviewed","adapted":True,"completeBundleReview":False},{"state":"entrypoint-reviewed","adapted":True,"completeBundleReview":False},{"state":"complete","completeBundleReview":True}]
        self.assertEqual(coverage.pending_review(rows),rows[:3])
    def test_conflicting_identity(self):
        with self.assertRaises(ValueError):
            coverage.unique_rows([{"id":"a","state":"pending"},{"id":"a","state":"reviewed"}])
    def test_repository_reconciliation(self):
        report=coverage.audit(ROOT)
        self.assertGreaterEqual(report["nativeSkills"],50)
        self.assertEqual(report["exactDuplicates"],0)
        self.assertEqual(len(report["nativeEntries"]),report["nativeSkills"])
        self.assertEqual(report["sourceInventoryByKind"]["skill-directory-url"]["entrypoint-reviewed"],len(coverage.read(ROOT,coverage.RESEARCH+"/reference-review-evidence.json")["records"]))
        self.assertNotIn("design-file-path",report["sourceInventoryByKind"])
        batch=coverage.read(ROOT,coverage.RESEARCH+"/capability-batch-dec08-02.json")
        self.assertEqual(sum(row["adapted"] for row in coverage.queue(ROOT) if row["kind"]=="pinned-file-group"),len(batch["records"]))
    def test_catalog_retired_to_upstream_watch(self):
        result=coverage.retirement_status(ROOT)
        self.assertTrue(result["retired"])
        self.assertFalse(result["directoryRetained"])
        self.assertEqual(result["retiredQueue"]["catalogRecords"],1579)
        self.assertEqual(result["retiredQueue"]["entrypointReviews"],3)
        self.assertGreaterEqual(result["entrypointReviews"],5)
        self.assertGreaterEqual(result["reviewedPublisherBundles"],5)
        self.assertEqual(result["remainingCatalogReviews"]+result["reviewedPublisherBundles"],1579)
        upstream={(s["repo"],s["sha"]) for s in coverage.read(ROOT,coverage.RESEARCH+"/upstream.json")["sources"]}
        self.assertTrue(all((s["repo"],s["revision"]) in upstream for s in result["watchedSources"]))
        rows=coverage.queue(ROOT)
        done=coverage.reviewed_bundles(ROOT)
        self.assertEqual({r["source"] for r in rows if r["completeBundleReview"]},done)
        self.assertFalse(done & {r["source"] for r in coverage.pending_review(rows)})

    def test_wrong_publisher_link_does_not_reduce_pending_work(self):
        from unittest.mock import patch
        read=coverage.read
        def changed(root,path):
            data=read(root,path)
            if path.endswith("reference-review-evidence.json"):
                data["records"][-1]["source"]="https://example.org/unrelated"
            return data
        with patch.object(coverage,"read",changed), self.assertRaisesRegex(ValueError,"evidence mismatch"):
            coverage.reviewed_bundles(ROOT)
if __name__=="__main__":
    unittest.main()
