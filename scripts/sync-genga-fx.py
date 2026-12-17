"""Re-bundle a checked-out Sakuga VFX revision as Ghost's Genga FX assets.

Reads a local checkout (never executes anything from it), copies every file
into both plugin packages, renames the upstream method file, and advances the
pin in SKILL.md and upstream.json. Refuses a non-MIT license, links, unexpected
file types and oversized content.

Usage: python3 -I scripts/sync-genga-fx.py <checkout-dir> <40-hex revision> [--root DIR]
"""
import argparse
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = "finktheartist/sakuga-vfx"
PACKAGES = ("Mods/GhostPrompts", "Mods/GhostCodex")
SKILL_DIR = "skills/ghost-genga-fx"
SKIP = {".gitignore", ".vercelignore", "vercel.json"}
ALLOWED = {".js", ".mjs", ".html", ".md", ".json", ".txt", ".webp", ".gif", ".png", ".svg", ".py", ".sh", ".css", ""}
MAX_FILE = 4 * 1024 * 1024
MAX_TOTAL = 32 * 1024 * 1024
METHOD_SOURCE = "skills/sakuga-vfx/"


def destination(rel):
    if rel.startswith(METHOD_SOURCE):
        name = rel[len(METHOD_SOURCE):]
        return "method/" + ("GENGA-METHOD.md" if name == "SKILL.md" else name)
    return rel


def adapt_method(text):
    text = text.replace("name: sakuga-vfx\n", "name: genga-fx\n", 1)
    text = text.replace(
        "# Sakuga VFX\n",
        "# Genga FX\n\nGhost's bundled method for anime-reactive controls. Adapted from Sakuga VFX by Justin Finkelman "
        "(MIT, see `../LICENSE`); the component element names stay `sakuga-*` because the bundled files are kept unchanged.\n",
        1,
    )
    return re.sub(r"\[making-of\]\(https://github\.com/finktheartist/sakuga-vfx/tree/[^)]*/making-of\)", "[making-of](../making-of/)", text)


def collect(source):
    source = Path(source).resolve()
    files = {}
    total = 0
    for path in sorted(source.rglob("*")):
        rel = path.relative_to(source).as_posix()
        if rel == ".git" or rel.startswith(".git/"):
            continue
        if path.is_symlink():
            raise ValueError("Links are not bundled: " + rel)
        if path.is_dir():
            continue
        if path.name in SKIP:
            continue
        if path.suffix.lower() not in ALLOWED or (path.suffix == "" and path.name != "LICENSE"):
            raise ValueError("Unexpected file type: " + rel)
        data = path.read_bytes()
        if len(data) > MAX_FILE:
            raise ValueError("File too large: " + rel)
        total += len(data)
        if rel == METHOD_SOURCE + "SKILL.md":
            data = adapt_method(data.decode("utf-8").replace("\r\n", "\n")).encode("utf-8")
        files[destination(rel)] = data
    if total > MAX_TOTAL:
        raise ValueError("Revision exceeds the bundle budget")
    license_text = files.get("LICENSE", b"").decode("utf-8", "replace")
    if not license_text.startswith("MIT License"):
        raise ValueError("Upstream license is no longer MIT; manual review required")
    if "method/GENGA-METHOD.md" not in files:
        raise ValueError("Upstream method file is missing")
    return files


def sync(source, revision, root=ROOT):
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Revision must be a 40-hex commit")
    root = Path(root)
    files = collect(source)
    for package in PACKAGES:
        skill = root / package / SKILL_DIR
        assets = skill / "assets"
        if assets.exists():
            shutil.rmtree(assets)
        for rel, data in files.items():
            target = assets / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        doc = skill / "SKILL.md"
        text = doc.read_text(encoding="utf-8")
        text, count = re.subn(r"revision `[0-9a-f]{40}`", "revision `" + revision + "`", text)
        if count != 1:
            raise ValueError("SKILL.md pin not found in " + package)
        doc.write_text(text, encoding="utf-8", newline="\n")
    upstream_path = root / "Mods/GhostPrompts/research/upstream.json"
    upstream = json.loads(upstream_path.read_text(encoding="utf-8"))
    matches = [s for s in upstream["sources"] if s["repo"] == REPO]
    if len(matches) != 1:
        raise ValueError("Upstream source missing")
    matches[0]["sha"] = revision
    upstream_path.write_text(json.dumps(upstream, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    return len(files)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("revision")
    parser.add_argument("--root", type=Path, default=ROOT)
    args = parser.parse_args()
    print("Bundled " + str(sync(args.source, args.revision, args.root)) + " files at " + args.revision)


if __name__ == "__main__":
    main()
