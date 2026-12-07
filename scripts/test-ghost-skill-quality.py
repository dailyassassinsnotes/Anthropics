import importlib.util
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
spec=importlib.util.spec_from_file_location("quality",Path(__file__).with_name("ghost-skill-quality.py"))
q=importlib.util.module_from_spec(spec)
spec.loader.exec_module(q)
BODY="Establish the exact baseline and representative fixtures. Compare the candidate on identical model configuration and permissions. Record every requirement and forbidden behavior with actual evidence. Preserve failures and distinguish mock tests from a live evaluation."
class QualityTests(unittest.TestCase):
    def test_short_body(self):
        with self.assertRaises(ValueError):q.check_candidate("Short instruction.","Evaluate.",[])
    def test_duplicate_blocks_new_entry(self):
        with self.assertRaisesRegex(ValueError,"ghost-eval"):
            q.check_candidate(BODY+" Add an optional blind review.","Evaluate prompts.",[{"id":"ghost-eval","body":BODY,"description":"Measure model quality."}])
    def test_distinct_capabilities_remain_allowed(self):
        body="Define the frame dimensions, palette, alpha edges and pixel anchors. Validate each frame against the character design. Inspect the resulting atlas in the destination game engine, measure frame displacement and reject any unresolved geometry or transparency defect."
        q.check_candidate(body,"Create sprite atlases.",[{"id":"ghost-eval","body":BODY,"description":"Measure model quality."}])
    def test_metadata_and_body(self):
        with TemporaryDirectory() as tmp:
            p=Path(tmp)/"ghost-eval"/"SKILL.md"
            p.parent.mkdir()
            p.write_text("---\nname: ghost-eval\ndescription: Evaluate prompt quality.\n---\n\n# Method\n\n"+BODY+"\n",encoding="utf-8")
            self.assertEqual(q.parse_skill(p)["id"],"ghost-eval")
            p.write_text("---\nname: wrong\ndescription: Evaluate prompt quality.\n---\n\n"+BODY,encoding="utf-8")
            with self.assertRaises(ValueError):q.parse_skill(p)
if __name__=="__main__":unittest.main()
