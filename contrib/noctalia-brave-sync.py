#!/usr/bin/env python3
"""noctalia-brave-sync: convert the Noctalia Brave theme manifest into Clover NTP desktop-theme.js.

Reads  ~/.cache/noctalia/brave-origin-theme/manifest.json
Writes ~/.config/clover-ntp/desktop-theme.js

Override locations with NOCTALIA_MANIFEST_FILE and CLOVER_NTP_DIR (or DMS_NTP_DIR).
Files are only rewritten when their content changes (atomic rename).
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

HOME = Path.home()
XDG_CACHE = Path(os.environ.get("XDG_CACHE_HOME", HOME / ".cache"))
MANIFEST_FILE = Path(os.environ.get(
    "NOCTALIA_MANIFEST_FILE",
    XDG_CACHE / "noctalia/brave-origin-theme/manifest.json",
))
NTP_DIR = Path(os.environ.get("CLOVER_NTP_DIR") or os.environ.get("DMS_NTP_DIR") or (HOME / ".config/clover-ntp"))
OUT_FILE = NTP_DIR / "desktop-theme.js"


def rgb_to_hex(rgb) -> str:
    if not isinstance(rgb, (list, tuple)) or len(rgb) < 3:
        raise ValueError(f"not an RGB triplet: {rgb!r}")
    r, g, b = (max(0, min(255, int(v))) for v in rgb[:3])
    return f"#{r:02x}{g:02x}{b:02x}"


def srgb_to_lin(c: int) -> float:
    v = c / 255.0
    return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4


def rel_lum(rgb) -> float:
    return 0.2126 * srgb_to_lin(int(rgb[0])) + 0.7152 * srgb_to_lin(int(rgb[1])) + 0.0722 * srgb_to_lin(int(rgb[2]))


def pick_rgb(colors: dict, *names: str):
    for n in names:
        val = colors.get(n)
        if isinstance(val, (list, tuple)) and len(val) >= 3:
            return val[:3]
    raise KeyError(f"manifest colors missing all of: {', '.join(names)}")


def build_palette(colors: dict) -> dict:
    surface_rgb = pick_rgb(colors, "ntp_background", "frame")
    surface_dim_rgb = pick_rgb(colors, "frame_inactive", "ntp_background", "frame")
    container_rgb = pick_rgb(colors, "toolbar", "ntp_section", "ntp_header", "ntp_background", "frame")
    container_high_rgb = pick_rgb(colors, "omnibox_background", "toolbar", "ntp_section", "frame")
    on_surface_rgb = pick_rgb(colors, "ntp_text", "tab_text", "toolbar_text")
    on_variant_rgb = pick_rgb(colors, "tab_background_text", "tab_background_text_inactive", "ntp_text")
    primary_rgb = pick_rgb(colors, "ntp_link", "ntp_text", "tab_text")

    mode = "light" if rel_lum(surface_rgb) >= 0.5 else "dark"
    on_primary = "#111111" if rel_lum(primary_rgb) >= 0.4 else "#f5f5f5"

    surface = rgb_to_hex(surface_rgb)
    container = rgb_to_hex(container_rgb)
    container_high = rgb_to_hex(container_high_rgb)
    on_surface = rgb_to_hex(on_surface_rgb)
    on_variant = rgb_to_hex(on_variant_rgb)

    tokens = {
        "background": surface,
        "surface": surface,
        "surface_dim": rgb_to_hex(surface_dim_rgb),
        "surface_bright": container_high,
        "surface_container": container,
        "surface_container_high": container_high,
        "on_background": on_surface,
        "on_surface": on_surface,
        "on_surface_variant": on_variant,
        "outline": on_variant,
        "primary": rgb_to_hex(primary_rgb),
        "on_primary": on_primary,
    }
    return {"source": "Noctalia", "mode": mode, "tokens": tokens}


def load_manifest() -> dict:
    # Noctalia may be mid-write when the path unit fires: retry briefly.
    last = None
    for _ in range(5):
        try:
            return json.loads(MANIFEST_FILE.read_text())
        except (json.JSONDecodeError, OSError) as exc:
            last = exc
            time.sleep(0.3)
    raise RuntimeError(f"could not read {MANIFEST_FILE}: {last}")


def write_if_changed(path: Path, text: str) -> bool:
    if path.exists() and path.read_text() == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text)
    tmp.replace(path)
    return True


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="print the generated palette JSON and write nothing")
    args = ap.parse_args()

    if not MANIFEST_FILE.exists():
        print(f"noctalia-brave-sync: {MANIFEST_FILE} not found", file=sys.stderr)
        return 1
    try:
        manifest = load_manifest()
        colors = manifest["theme"]["colors"]
        payload = build_palette(colors)
    except (RuntimeError, KeyError, ValueError, TypeError) as exc:
        print(f"noctalia-brave-sync: {exc}", file=sys.stderr)
        return 1

    if args.dry_run:
        print(json.dumps(payload, indent=2))
        return 0

    js = "window.__CLOVER_DESKTOP_THEME__ = " + json.dumps(payload) + ";\n"
    changed = write_if_changed(OUT_FILE, js)
    print(f"mode={payload['mode']} desktop-theme.js={'updated' if changed else 'unchanged'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
