<p align="center">
  <img src="icons/clover.svg" width="64" height="64" alt="Clover NTP logo" />
</p>

<h1 align="center">Clover NTP</h1>

<p align="center">
  <b>A private New Tab page for Chromium browsers, made to be riced.</b><br />
  Live wallpapers, matching browser theming, minimal widgets and freely customizable. No permissions, no tracking.
</p>

## My Rice

The two examples below are how I personally prefer it: a balance of ASCII aesthetic and minimalism. These examples barely scratch the surface of what Clover NTP is capable of (see [**Make It Yours**](#make-it-yours) for details).

> **Note: These wallpapers are from my personal setup and don't come with Clover NTP.**


<p align="center">
  <img src="assets/my-setup-live.webp" width="100%" alt="Clover NTP with a live ASCII wallpaper" />
</p>
<h4 align="center">(Works with Live wallpaper)</h4>
<br><br>

<p align="center">
  <img src="assets/my-setup-still.webp" width="100%" alt="Clover NTP with a text-art wallpaper and the settings panel open" />
</p>
<h4 align="center">(Works with Static wallpaper)</h4>

## Built-in Themes
If you're feeling too lazy to tweak, here you go: 
<br><br>

<table>
  <tr>
    <td align="center"><img src="assets/themes/monochrome-ink.webp" alt="Monochrome Ink theme" /><br /><sub>Monochrome Ink</sub></td>
    <td align="center"><img src="assets/themes/clover-moss.webp" alt="Clover Moss theme" /><br /><sub>Clover Moss</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/themes/chiaroscuro-ochre.webp" alt="Chiaroscuro Ochre theme" /><br /><sub>Chiaroscuro Ochre</sub></td>
    <td align="center"><img src="assets/themes/crimson-fidelity.webp" alt="Crimson Fidelity theme" /><br /><sub>Crimson Fidelity</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/themes/nocturne-indigo.webp" alt="Nocturne Indigo theme" /><br /><sub>Nocturne Indigo</sub></td>
    <td align="center"><img src="assets/themes/arctic-slate.webp" alt="Arctic Slate theme" /><br /><sub>Arctic Slate</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/themes/dusk-amethyst.webp" alt="Dusk Amethyst theme" /><br /><sub>Dusk Amethyst</sub></td>
    <td align="center"><img src="assets/themes/paper-ink.webp" alt="Paper Ink (Light) theme" /><br /><sub>Paper Ink (Light)</sub></td>
  </tr>
</table>

## Why does this exist?
 
As if we already haven't had enough of NTP extensions, right? But Clover NTP's different (source: trust me bro). Honestly though, Tabliss or Bonjourr couldn't satisfy the linux ricer in me, so... here we are. It started as a side project and then I kept tweaking it, until it became what it is today. 
 
It works offline. Settings open in a side panel so you can watch things change while you fiddle, and holding the eye icon hides the panel for a sec.

## What's in it
 
- No permissions, accounts, analytics, or external libraries. Your uploads stay on your machine, and media only gets fetched from the internet if you add it by URL.
- 8 themes (*Monochrome Ink*, *Clover Moss*, *Chiaroscuro Ochre*, *Crimson Fidelity*, *Nocturne Indigo*, *Arctic Slate*, *Dusk Amethyst*, and *Paper Ink* (light)), or generate one from your wallpaper or a hex color.
- A matching browser theme, so the toolbar doesn't ruin the screenshot.
- Image and video wallpapers (`.mp4` / `.webm`), with framing, blur, and dimming.
- Auto contrast, so you can still read the clock on that very busy wallpaper you insist on using.
- Keep everything centered, or switch to Free Canvas and drag stuff around. It snaps.
- Any installed font, with live preview. There's an optional full system scan if one's hiding.
- Custom search engines and hotkeys, `!bangs`, `/slash` commands, a calculator, and Vim-style link hints in Power-user mode.
- Your whole setup exports as one `.zip`, for when someone asks for the dots.
- Changes sync across all open New Tab pages.

## Make It Yours
 
On the surface it's a clock, a search bar and a few links, and that's how I like it. But when the itch to rice hits again, there's plenty to poke at.
 
On Linux with DMS or Noctalia (WM shells), the scripts in [`contrib/`](contrib/) let it follow your desktop colors.
<details>
<summary><b>Colors and styling</b></summary>
 
- Set the text color and opacity of the clock, greeting, search bar, and links separately.
- Adjust the background color and glass blur of the search bar and links.
- Reset one setting, one widget, or everything.
 
</details>
 
<details>
<summary><b>Wallpapers</b></summary>
 
- Use images, GIFs, SVGs, or videos, either uploaded or from a URL.
- Play, pause, or change the speed of video wallpapers, and pause them when the tab is hidden.
- Control dimming, tint, blur, vignette, opacity, fit, and focus position.
- Keep text readable with a soft shadow or a frosted card.
 
</details>
 
<details>
<summary><b>Layout and text</b></summary>
 
- Show, hide, and reorder the clock, greeting, search bar, and links.
- Adjust spacing and position, or drag things around in Free Canvas.
- Pick any installed font, with a separate one for the clock if you like.
- Change text size and weight, use a 12 or 24-hour clock, show seconds, and add your name to the greeting.
 
</details>
 
<details>
<summary><b>Search, links, and keyboard</b></summary>
 
- Resize the search bar and write your own placeholder text.
- Add search engines, `!bangs`, and `/slash` commands.
- Add, reorder, and remove quick links.
- Change keyboard shortcuts, with warnings if two of them clash.
- Turn on Power-user mode for link hints, inline suggestions, and type-anywhere search.
 
</details>
 
<details>
<summary><b>Backup and reset</b></summary>
 
- Export just your settings (`.json`), or settings plus wallpaper (`.zip`).
- Import either one without reloading the page.
- Reset everything, with a confirmation step so you don't do it by accident.
 
</details>
 
### About widgets
 
There are only four, on purpose. I like it clean. If you're really missing one, open an issue, and if people want it, I'll add it.
 

## Installation

Clover NTP works on Brave, Chrome, Edge, Vivaldi, Opera, and other Chromium-based browsers.

1. Download `clover-ntp-v1.2.zip` from [Releases](https://github.com/devadansaikia/clover-ntp/releases).
2. Unzip it into a folder you plan to keep, such as `Documents/clover-ntp`.
3. Open your extensions page (`brave://extensions`, `chrome://extensions`, or `edge://extensions`).
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped `clover-ntp` folder.
6. Open a new tab.

> **Tip:** To import a shared setup (including live wallpapers), open the settings drawer, go to **Data & Reset** → **Import Backup…**, and select the `.zip` file.

### Install from source

```bash
git clone https://github.com/devadansaikia/clover-ntp.git
```

Then select the cloned folder using **Load unpacked** on your extensions page.

## Browser Themes

Browsers treat the New Tab page separately from the toolbar (tabs, title bar, and address bar). The page theme changes instantly, while the browser theme needs a quick one-time setup.

| What you're theming | Setup | How to do it |
| :--- | :--- | :--- |
| **New Tab page** | None | Pick a preset, a custom hex color, or wallpaper sync under **Theme & Style**. |
| **Preset themes** | One time, optional | Download `clover-ntp-themes-v1.2.zip` from Releases (or use the `themes/` folder), then load your preset's folder with **Load unpacked**. |
| **Other Theme (custom or wallpaper colors)** | One time, optional | Click **Export Theme (.zip)** under **Theme & Style**, unzip it into a permanent folder, and load it with **Load unpacked**. When your colors change, replace its `manifest.json` with the new one and click **Reload**. |
| **Linux desktop colors (DMS / Noctalia)** | Optional systemd watcher | Follow the scripts in [`contrib/`](contrib/) to match your desktop palette automatically. These options stay hidden if the scripts aren't set up, including on Windows and macOS. |

## Keyboard Shortcuts

Mouse users, look away.

| Key | Action |
| --- | --- |
| `/` | Focus the search bar |
| `!<bang> <query>` | Search a specific site (e.g. `!yt`, `!w`, `!r`, `!m`) |
| `Esc`, then a link's key | Open a quick link (Power-user mode) |
| `Esc` | Close the dropdown, then the settings panel, then clear focus |

You can edit search engine hotkeys and bangs in the **Search & Bangs** tab.

## License

Clover NTP is made for personal use and community work, under the [Clover NTP Non-Commercial License](LICENSE).
 
- You're free to use, fork, modify, and contribute.
- Commercial use is not allowed, even with credit.
- Forks and rebrands must stay non-commercial, with their source publicly available under the same license.
- Rebranded versions need meaningful changes, plus credit to the developer and a link to this repo.
 
