import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("genga", ROOT / "scripts/sync-genga-fx.py")
genga = importlib.util.module_from_spec(spec)
spec.loader.exec_module(genga)
REV = "a" * 40
NEW = "b" * 40


def make_root(base):
    for package in genga.PACKAGES:
        skill = base / package / genga.SKILL_DIR
        (skill / "assets/old").mkdir(parents=True)
        (skill / "assets/old/stale.js").write_text("old", encoding="utf-8")
        (skill / "SKILL.md").write_text("pinned at revision `" + REV + "`; rest\n", encoding="utf-8")
    research = base / "Mods/GhostPrompts/research"
    research.mkdir(parents=True, exist_ok=True)
    (research / "upstream.json").write_text(json.dumps({"sources": [{"repo": genga.REPO, "sha": REV}]}), encoding="utf-8")


def make_source(base, license_text="MIT License\n\nCopyright"):
    (base / "skills/sakuga-vfx").mkdir(parents=True)
    (base / "button").mkdir()
    (base / "LICENSE").write_text(license_text, encoding="utf-8")
    (base / "vercel.json").write_text("{}", encoding="utf-8")
    (base / "button/button.js").write_text("customElements.define('sakuga-button',class extends HTMLElement{})", encoding="utf-8")
    (base / "skills/sakuga-vfx/SKILL.md").write_text(
        "---\r\nname: sakuga-vfx\r\n---\r\n\r\n# Sakuga VFX\r\n\r\nSee [making-of](https://github.com/finktheartist/sakuga-vfx/tree/main/making-of).\r\n",
        encoding="utf-8", newline="")
    (base / "skills/sakuga-vfx/core.js").write_text("// core", encoding="utf-8")


class GengaSyncTests(unittest.TestCase):
    def test_rebundles_renames_and_advances_pin(self):
        with tempfile.TemporaryDirectory() as root, tempfile.TemporaryDirectory() as src:
            root, src = Path(root), Path(src)
            make_root(root)
            make_source(src)
            self.assertEqual(genga.sync(src, NEW, root), 4)
            for package in genga.PACKAGES:
                assets = root / package / genga.SKILL_DIR / "assets"
                self.assertTrue((assets / "button/button.js").is_file())
                self.assertTrue((assets / "method/core.js").is_file())
                self.assertFalse((assets / "old/stale.js").exists())
                self.assertFalse((assets / "vercel.json").exists())
                method = (assets / "method/GENGA-METHOD.md").read_text(encoding="utf-8")
                self.assertIn("name: genga-fx", method)
                self.assertIn("# Genga FX", method)
                self.assertIn("[making-of](../making-of/)", method)
                self.assertNotIn("github.com", method)
                self.assertIn(NEW, (root / package / genga.SKILL_DIR / "SKILL.md").read_text(encoding="utf-8"))
            upstream = json.loads((root / "Mods/GhostPrompts/research/upstream.json").read_text(encoding="utf-8"))
            self.assertEqual(upstream["sources"][0]["sha"], NEW)

    def test_refuses_license_change_bad_revision_and_unexpected_files(self):
        with tempfile.TemporaryDirectory() as root, tempfile.TemporaryDirectory() as src:
            root, src = Path(root), Path(src)
            make_root(root)
            make_source(src, "Proprietary")
            with self.assertRaises(ValueError):
                genga.sync(src, NEW, root)
            (src / "LICENSE").write_text("MIT License", encoding="utf-8")
            with self.assertRaises(ValueError):
                genga.sync(src, "main", root)
            (src / "payload.exe").write_bytes(b"MZ")
            with self.assertRaises(ValueError):
                genga.sync(src, NEW, root)
            self.assertTrue((root / genga.PACKAGES[0] / genga.SKILL_DIR / "assets/old/stale.js").exists())

    def test_repository_pin_matches_bundle(self):
        upstream = json.loads((ROOT / "Mods/GhostPrompts/research/upstream.json").read_text(encoding="utf-8"))
        sha = [s["sha"] for s in upstream["sources"] if s["repo"] == genga.REPO][0]
        for package in genga.PACKAGES:
            skill = ROOT / package / genga.SKILL_DIR
            self.assertIn("revision `" + sha + "`", (skill / "SKILL.md").read_text(encoding="utf-8"))
            self.assertTrue((skill / "assets/LICENSE").read_text(encoding="utf-8").startswith("MIT License"))
            self.assertTrue((skill / "assets/method/GENGA-METHOD.md").is_file())


if __name__ == "__main__":
    unittest.main()
