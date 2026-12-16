import importlib.util
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("coverage",ROOT/"scripts/ghost-coverage-audit.py")
coverage=importlib.util.module_from_spec(spec)
spec.loader.exec_module(coverage)
class CoverageTests(unittest.TestCase):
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
        manifest=coverage.read(ROOT,coverage.RESEARCH+"/reference-library/manifest.json")
        self.assertEqual(sum(report["sourceInventoryByKind"]["skill-directory-url"].values()),manifest["sources"][0]["uniqueUrls"])
        self.assertEqual(report["sourceInventoryByKind"]["skill-directory-url"]["entrypoint-reviewed"],3)
        self.assertEqual(report["sourceInventoryByKind"]["design-file-path"]["rights-review-required"],manifest["sources"][1]["repositoryFiles"])
        batch=coverage.read(ROOT,coverage.RESEARCH+"/capability-batch-dec08-02.json")
        self.assertEqual(sum(row["adapted"] for row in coverage.queue(ROOT) if row["kind"]=="pinned-file-group"),len(batch["records"]))
    def test_retirement_is_blocked_despite_partial_adaptation(self):
        result=coverage.retirement_status(ROOT)
        self.assertFalse(result["ready"])
        self.assertTrue(result["directoryRetained"])
        self.assertEqual(result["catalogRecords"],1579)
        self.assertEqual(result["entrypointReviews"],3)
        self.assertEqual(result["pendingBundleReviews"],1579)
        self.assertTrue(all(not r["completeBundleReview"] for r in coverage.queue(ROOT) if r["kind"]=="skill-directory-url"))
if __name__=="__main__":
    unittest.main()
