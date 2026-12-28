#!/usr/bin/env python3
"""Restore large source files from the exact text fragments in source-fragments/."""
from pathlib import Path
import hashlib, json
root = Path(__file__).resolve().parent
manifest = json.loads((root / "source-fragments/manifest.json").read_text("utf-8"))
for entry in manifest["files"]:
    content = "".join((root / part).read_text("utf-8") for part in entry["parts"])
    if hashlib.sha256(content.encode()).hexdigest() != entry["sha256"]:
        raise SystemExit(f"Hash mismatch while restoring {entry['path']}")
    target = (root / entry["path"]).resolve()
    target.relative_to(root.resolve())
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, "utf-8")
print(f"Restored {len(manifest['files'])} source files")
