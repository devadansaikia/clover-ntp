# Optional Linux Theme Sync (`contrib/`)

Clover NTP works out of the box on Windows, macOS, and Linux with zero external setup. These optional scripts write a single unified **`desktop-theme.js`** hook so Clover NTP automatically mirrors your desktop palette via `systemd` user path units.

## Unified Hook (`desktop-theme.js`)

Any desktop theme generator (**Noctalia**, **DMS**, **Matugen**, **Pywal**, **Wallust**, or your own script) can write:

```js
window.__CLOVER_DESKTOP_THEME__ = {
  source: "Noctalia",   // Optional label shown as "Desktop Sync (Noctalia)"
  tokens: {             // Preferred: Material palette tokens
    background: "#11131b",
    surface: "#11131b",
    surface_dim: "#0e1017",
    surface_container: "#191d2a",
    surface_container_high: "#242a3c",
    on_background: "#e4e8f4",
    on_surface: "#e4e8f4",
    on_surface_variant: "#8a92ab",
    outline: "#8a92ab",
    primary: "#7aa2f7",
    on_primary: "#0f121a"
  }
  // Simpler alternative: omit `tokens` and pass `seed: "#7aa2f7"` (or `preset: "monochrome"`)
};
```

> **Note:** The **Desktop Sync** option automatically appears in Clover NTP's **Theme Source** dropdown once `desktop-theme.js` defines a valid `window.__CLOVER_DESKTOP_THEME__` payload (and stays hidden otherwise).

## Files
- `noctalia-brave-sync.py` + `systemd/noctalia-brave-sync.{path,service}` — watches `~/.cache/noctalia/brave-origin-theme/manifest.json` and writes `desktop-theme.js` (`source: "Noctalia"`).
- `dms-brave-sync.py` + `systemd/dms-brave-sync.{path,service}` — watches `~/.cache/dms/dms-colors.json` and writes `desktop-theme.js` (`source: "DMS"`), plus the separate Chromium theme extension manifest `"Clover NTP — DMS Theme"` under `~/.config/clover-ntp-theme`.
- `dms-auto-scheme.py` — optional helper that writes `desktop-theme.js` (`preset: "monochrome"` or `seed`) based on DMS wallpaper saturation.

## Setup
1. Copy the desired script(s) to `~/.local/bin/` and make them executable (`chmod +x ~/.local/bin/*.py`).
2. Copy the matching `.path` and `.service` files to `~/.config/systemd/user/`.
3. Run:
   ```bash
   systemctl --user daemon-reload
   systemctl --user enable --now noctalia-brave-sync.path   # or dms-brave-sync.path
   ```
4. Override the target extension folder with `CLOVER_NTP_DIR=/path/to/clover-ntp` if yours isn't at `~/.config/clover-ntp`.
