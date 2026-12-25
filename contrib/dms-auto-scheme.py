#!/usr/bin/env python3
import json
import os
from pathlib import Path
from PIL import Image

SESSION_FILE = Path.home() / ".local/state/dms/session.json"
SETTINGS_FILE = Path.home() / ".config/dms/settings.json"
SEEDS_FILE = Path.home() / ".cache/dms/matugen-seeds.json"
NTP_DIR = Path(os.environ.get("CLOVER_NTP_DIR") or os.environ.get("DMS_NTP_DIR") or (Path.home() / ".config/clover-ntp"))
NTP_THEME_FILE = NTP_DIR / "desktop-theme.js"

COLORFUL_SCHEME = "scheme-fidelity"
MONOCHROME_SCHEME = "scheme-monochrome"

def get_active_wallpaper(session: dict, settings: dict) -> str:
    is_light = settings.get("lightMode", False)
    candidates = [
        session.get("wallpaperPath"),
        session.get("wallpaperPathLight" if is_light else "wallpaperPathDark"),
        session.get("wallpaperPathDark"),
        session.get("wallpaperPathLight"),
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    return ""

def analyze_wallpaper(img_path: str) -> tuple[bool, str, str]:
    with Image.open(img_path) as im:
        im = im.convert("RGB").resize((64, 64))
        pixels = list(im.getdata())
        total = len(pixels)

        subtle_toned = sum(
            1 for (r, g, b) in pixels
            if (max(r, g, b) - min(r, g, b)) >= 7 and 15 < max(r, g, b) < 245
        ) / total

        vivid = sum(
            1 for (r, g, b) in pixels
            if (max(r, g, b) - min(r, g, b)) >= 32
        ) / total

        colorful = (subtle_toned >= 0.08) or (vivid >= 0.15)
        stats = f"subtle={subtle_toned:.1%}, vivid={vivid:.1%}"

        if not colorful:
            return False, "#8c8c8c", stats

        # Score candidate pixels by chroma + mid-tone luminance balance
        best_px = max(
            pixels,
            key=lambda c: (max(c) - min(c)) * (1.0 - abs(((max(c) + min(c)) / 510.0) - 0.5))
        )
        seed_hex = f"#{best_px[0]:02x}{best_px[1]:02x}{best_px[2]:02x}"
        return True, seed_hex, stats

def main():
    if not SESSION_FILE.exists() or not SETTINGS_FILE.exists():
        return
    session = json.loads(SESSION_FILE.read_text())
    settings = json.loads(SETTINGS_FILE.read_text())

    wp = get_active_wallpaper(session, settings)
    if not wp:
        return

    colorful, computed_seed, stats = analyze_wallpaper(wp)
    target_scheme = COLORFUL_SCHEME if colorful else MONOCHROME_SCHEME

    # Check if Dux Shell cached a Matugen seed for this wallpaper
    dms_seed = computed_seed
    if colorful and SEEDS_FILE.exists():
        try:
            seeds_data = json.loads(SEEDS_FILE.read_text()).get("entries", {})
            for k, v in seeds_data.items():
                if k.startswith(wp + "|") and v.get("seed") not in ("#4285f4", "#000000"):
                    dms_seed = v["seed"]
                    break
        except Exception:
            pass

    changed = False
    if settings.get("matugenScheme") != target_scheme:
        settings["matugenScheme"] = target_scheme
        changed = True
    if settings.get("matugenSpec") != "2021":
        settings["matugenSpec"] = "2021"
        changed = True
    if settings.get("matugenSourceMode") != "value":
        settings["matugenSourceMode"] = "value"
        changed = True

    if changed:
        SETTINGS_FILE.write_text(json.dumps(settings, indent=2))

    # Write unified desktop-theme.js hook for Clover NTP
    NTP_THEME_FILE.parent.mkdir(parents=True, exist_ok=True)
    theme_payload = {
        "source": "DMS",
        "preset": "monochrome" if not colorful else "",
        "seed": dms_seed if colorful else "#8c8c8c",
        "wallpaper": Path(wp).name
    }
    if not theme_payload["preset"]:
        del theme_payload["preset"]
    NTP_THEME_FILE.write_text(
        f"window.__CLOVER_DESKTOP_THEME__ = {json.dumps(theme_payload)};\n"
    )
    print(f"[{Path(wp).name}] ({stats}) -> {target_scheme} | seed={theme_payload['seed']}")

if __name__ == "__main__":
    main()
