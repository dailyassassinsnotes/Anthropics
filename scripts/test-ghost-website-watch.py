import importlib.util
import io
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("watch",Path(__file__).with_name("ghost-website-watch.py"))
watch=importlib.util.module_from_spec(spec)
spec.loader.exec_module(watch)
class Response(io.BytesIO):
    def __init__(self,body=b"",headers=None):
        super().__init__(body)
        self.headers=headers or {}
class WatchTests(unittest.TestCase):
    def test_registry_rejects_unreviewed_enabled_endpoint(self):
        import json
        import tempfile
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory)/"sources.json"
            row={"id":"local","url":"https://127.0.0.1/","enabled":True,"mode":"metadata-only"}
            p.write_text(json.dumps({"schema":1,"sources":[row]}),encoding="utf-8")
            with self.assertRaises(ValueError): watch.load_sources(p)
            row["enabled"]=False
            row["mode"]="manual-review-only"
            p.write_text(json.dumps({"schema":1,"sources":[row]}),encoding="utf-8")
            self.assertEqual(watch.load_sources(p),())
        self.assertEqual(len(watch.SOURCES),11)
    def test_license_change_and_premium_access(self):
        for tier in ("Free","Premium","Pro","Pro+"):
            rights=dict(tier=tier,revision="r1",licenseHash="v1",individualReview=True,permissions={"adapt":True})
            self.assertEqual(watch.item_policy(tier,"adapt",None,"r1","v1"),"restricted")
            if tier!="Free":self.assertEqual(watch.item_policy(tier,"adapt",rights,"r1","v1"),"restricted")
            rights["entitled"]=True
            self.assertEqual(watch.item_policy(tier,"adapt",rights,"r1","v1"),"license-verified")
            self.assertEqual(watch.item_policy(tier,"distribute",rights,"r1","v1"),"restricted")
            self.assertEqual(watch.item_policy(tier,"adapt",rights,"r1","v2"),"manual-review-only")

    def test_metadata_only(self):
        calls=[]
        def fetch(url,method):
            calls.append((url,method))
            return Response(b"User-agent: *\nAllow: /\n") if method=="GET" else Response(headers={"ETag":"v1"})
        a=watch.observe(watch.SOURCES[0],fetch)
        self.assertEqual(a["state"],"observed")
        self.assertEqual([m for u,m in calls],["GET","HEAD"])
        self.assertEqual(watch.compare([a],[a])[0]["comparison"],"validators-unchanged")
        b={**a,"validators":{"ETag":"v2"}}
        self.assertEqual(watch.compare([b],[a])[0]["comparison"],"review-required")
    def test_denied_never_fetches_page(self):
        def fetch(url,method):
            self.assertEqual(method,"GET")
            return Response(b"User-agent: *\nDisallow: /\n")
        self.assertEqual(watch.observe(watch.SOURCES[0],fetch)["state"],"robots-disallowed")
    def test_invalid_robots_fail_closed(self):
        def fetch(url,method):
            self.assertEqual(method,"GET")
            return Response(b"<html>Access denied</html>")
        self.assertEqual(watch.observe(watch.SOURCES[0],fetch)["state"],"robots-unverified")
    def test_failure_and_allowlist(self):
        def fetch(url,method):
            raise OSError("unavailable")
        self.assertEqual(watch.observe(watch.SOURCES[0],fetch)["state"],"robots-unverified")
        with self.assertRaises(ValueError):
            watch.observe("http://127.0.0.1/",fetch)
if __name__=="__main__":
    unittest.main()
