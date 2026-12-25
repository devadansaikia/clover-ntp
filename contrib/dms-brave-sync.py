#!/usr/bin/env python3
"""dms-brave-sync: turn the DankMaterialShell palette into Brave colors.

Reads  ~/.cache/dms/dms-colors.json  and writes:
  1. ~/.config/clover-ntp-theme/manifest.json   a Chromium *theme* extension
     (frame, tabs, toolbar, address bar). Load it once via brave://extensions.
  2. ~/.config/clover-ntp/desktop-theme.js     the unified desktop theme hook
     (window.__CLOVER_DESKTOP_THEME__) used by Clover NTP.

Files are only rewritten when their content changes. Override locations with
DMS_COLORS_FILE, DMS_NTP_DIR, DMS_BRAVE_THEME_DIR. Desktop notifications are
off by default; pass --notify (or set DMS_BRAVE_NOTIFY=1) to get a "reload the
theme" reminder when the theme colors change.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import time
import zlib
from pathlib import Path

HOME = Path.home()
COLORS_FILE = Path(os.environ.get("DMS_COLORS_FILE", HOME / ".cache/dms/dms-colors.json"))
NTP_DIR = Path(os.environ.get("CLOVER_NTP_DIR") or os.environ.get("DMS_NTP_DIR") or (HOME / ".config/clover-ntp"))
THEME_DIR = Path(os.environ.get("DMS_BRAVE_THEME_DIR", HOME / ".config/clover-ntp-theme"))


def hex_to_rgb(value: str) -> list[int]:
    h = value.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        raise ValueError(f"not a hex color: {value!r}")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def pick(colors: dict, *names: str) -> str:
    """First palette entry that exists, so older/newer DMS palettes still work."""
    for n in names:
        if n in colors:
            return colors[n]
    raise KeyError(f"palette has none of: {', '.join(names)}")


def build_theme_colors(c: dict) -> dict:
    """Map Material roles onto Chromium theme slots (values are [r, g, b])."""
    frame = pick(c, "surface_dim", "surface", "background")
    frame_idle = pick(c, "surface", "background")
    toolbar = pick(c, "surface_container", "surface")
    omnibox = pick(c, "surface_container_high", "surface_container_highest", "surface_bright",
                   "surface_container", "surface")
    text = pick(c, "on_surface", "on_background")
    text_dim = pick(c, "on_surface_variant", "outline", "on_surface")
    text_idle = pick(c, "outline", "on_surface_variant", "on_surface")
    accent = pick(c, "primary")
    private = pick(c, "tertiary_container", "secondary_container", "primary_container",
                   "surface_container_highest", "surface")
    on_private = c.get("on_tertiary_container") or c.get("on_secondary_container") or text

    mapping = {
        "frame": frame,
        "frame_inactive": frame_idle,
        "frame_incognito": private,          # private windows stay recognisable
        "frame_incognito_inactive": private,
        "background_tab": frame,
        "background_tab_inactive": frame_idle,
        "background_tab_incognito": private,
        "background_tab_incognito_inactive": private,
        "toolbar": toolbar,                  # selected tab + toolbar share this color
        "tab_text": text,
        "tab_background_text": text_dim,
        "tab_background_text_inactive": text_idle,
        "tab_background_text_incognito": on_private,
        "tab_background_text_incognito_inactive": on_private,
        "bookmark_text": text_dim,
        "toolbar_button_icon": text_dim,
        "omnibox_background": omnibox,
        "omnibox_text": text,
        "ntp_background": pick(c, "surface", "background"),
        "ntp_text": text,
        "ntp_link": accent,
    }
    return {k: hex_to_rgb(v) for k, v in mapping.items()}


def write_if_changed(path: Path, text: str) -> bool:
    if path.exists() and path.read_text() == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(text)
    tmp.replace(path)   # atomic: a reader never sees half a file
    return True


def load_palette() -> dict:
    # DMS may be mid-write when the path unit fires: retry briefly.
    last = None
    for _ in range(5):
        try:
            return json.loads(COLORS_FILE.read_text())
        except (json.JSONDecodeError, OSError) as exc:
            last = exc
            time.sleep(0.3)
    raise RuntimeError(f"could not read {COLORS_FILE}: {last}")


def previous_theme_colors(manifest: Path):
    try:
        return json.loads(manifest.read_text())["theme"]["colors"]
    except Exception:
        return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--notify", action="store_true", help="send a desktop notification when the theme colors change")
    ap.add_argument("--no-notify", action="store_true", help=argparse.SUPPRESS)   # kept for old callers; notifications are off by default
    ap.add_argument("--dry-run", action="store_true", help="print the theme colors and write nothing")
    args = ap.parse_args()

    if not COLORS_FILE.exists():
        print(f"dms-brave-sync: {COLORS_FILE} not found (has DMS generated colors yet?)", file=sys.stderr)
        return 1
    try:
        data = load_palette()
        schemes = data["colors"]
        mode = data.get("mode", "dark")
        if mode not in schemes:
            mode = next(iter(schemes))
        palette = schemes[mode]
        theme_colors = build_theme_colors(palette)
    except (RuntimeError, KeyError, ValueError) as exc:
        print(f"dms-brave-sync: {exc}", file=sys.stderr)
        return 1

    if args.dry_run:
        print(f"mode: {mode}")
        print(json.dumps(theme_colors, indent=2))
        return 0

    stamp = zlib.crc32(json.dumps(theme_colors, sort_keys=True).encode()) & 0xFFFF
    manifest = {
        "manifest_version": 3,
        "name": "Clover NTP — DMS Theme",
        "version": f"1.0.{stamp}",
        "description": "Generated from the DankMaterialShell palette by dms-brave-sync.py. Do not edit.",
        "theme": {"colors": theme_colors},
    }
    manifest_path = THEME_DIR / "manifest.json"
    before = previous_theme_colors(manifest_path)
    theme_changed = write_if_changed(manifest_path, json.dumps(manifest, indent=2) + "\n")

    desktop_theme = {
        "source": "DMS",
        "mode": mode,
        "tokens": palette,
    }
    palette_js = "window.__CLOVER_DESKTOP_THEME__ = " + json.dumps(desktop_theme) + ";\n"
    palette_changed = write_if_changed(NTP_DIR / "desktop-theme.js", palette_js)

    print(f"mode={mode} theme={'updated' if theme_changed else 'unchanged'} (version {manifest['version']}) "
          f"desktop-theme.js={'updated' if palette_changed else 'unchanged'}")

    notify_on = (args.notify or os.environ.get("DMS_BRAVE_NOTIFY") == "1") and not args.no_notify
    if theme_changed and before is not None and notify_on and shutil.which("notify-send"):
        subprocess.run(
            ["notify-send", "-a", "dms-brave-sync", "Brave theme updated",
             "Open brave://extensions and press reload on “Clover NTP — DMS Theme”."],
            check=False,
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
