#!/usr/bin/env bash
set -euo pipefail

# Build clean unpacked extension and preset toolbar theme archives.
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
python3 - "$ROOT_DIR" <<'PY'
import json, pathlib, sys, zipfile

root = pathlib.Path(sys.argv[1])
version = json.loads((root / "manifest.json").read_text())["version"]
out = root / f"clover-ntp-v{version}.zip"
themes_out = root / f"clover-ntp-themes-v{version}.zip"

files = [
    "manifest.json",
    "index.html",
    "app.js",
    "desktop-theme.js",
    "icons/icon-16.png",
    "icons/icon-32.png",
    "icons/icon-48.png",
    "icons/icon-128.png",
    "icons/clover.svg",  # referenced by <link rel="icon"> in index.html
    "LICENSE",
]

with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for rel in files:
        p = root / rel
        if not p.exists():
            raise SystemExit(f"Missing runtime file: {p}")
        z.write(p, rel)

theme_manifests = sorted((root / "themes").glob("*/manifest.json"))
if not theme_manifests:
    raise SystemExit("No theme manifests found under themes/*/manifest.json")

with zipfile.ZipFile(themes_out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in theme_manifests:
        z.write(p, str(p.relative_to(root)))
    license_path = root / "LICENSE"
    if not license_path.exists():
        raise SystemExit(f"Missing license file: {license_path}")
    z.write(license_path, "LICENSE")

print(f"Built {out} ({out.stat().st_size / 1024:.1f} KB)")
print(f"Built {themes_out} ({themes_out.stat().st_size / 1024:.1f} KB, {len(theme_manifests)} themes)")
PY
