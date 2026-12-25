'use strict';

/* ───────────────────────── Defaults & state ───────────────────────── */

const STATE_KEY = 'clover_ntp_v1';
const LEGACY_STATE_KEY = 'dms_ntp_v2';
const WIDGET_KEYS = ['clock', 'greeting', 'search', 'links'];
const COLOR_KEYS = ['clockText', 'greetingText', 'searchBg', 'searchFg', 'searchHint', 'searchEngine', 'linksBg', 'linksFg'];
const DEFAULT_COLORS = {
  clockText: '',
  greetingText: '',
  searchBg: '',
  searchFg: '',
  searchHint: '',
  searchEngine: '',
  linksBg: '',
  linksFg: ''
};
const OPACITY_KEYS = COLOR_KEYS.slice();
const DEFAULT_OPACITIES = {
  clockText: 100,
  greetingText: 100,
  searchBg: 100,
  searchFg: 100,
  searchHint: 100,
  searchEngine: 100,
  linksBg: 100,
  linksFg: 100
};
const BLUR_KEYS = ['searchBg', 'linksBg'];
const DEFAULT_BLURS = {
  searchBg: 16,
  linksBg: 14
};

const DEFAULT_STATE = {
  layoutMode: 'stack',
  stackTop: 42,
  stackLeft: 50,
  stackGap: 18,
  widgetOrder: ['clock', 'greeting', 'search', 'links'],
  hiddenWidgets: {},
  // Free-canvas coordinates are the widget CENTER, in % of the viewport.
  freeCoords: {
    clock: { x: 50, y: 33.6 },
    greeting: { x: 50, y: 42.59 },
    search: { x: 50, y: 48.34 },
    links: { x: 50, y: 54.45 }
  },
  freeSeeded: true,
  clockSize: 8,
  clockWeight: 450,
  uiFont: 'system',
  uiFontCustom: '',
  clockFont: 'same',
  clockFontCustom: '',
  use24h: true,
  showSeconds: false,
  greetSize: 1.05,
  greetWeight: 400,
  userName: '',
  searchWidth: 540,
  searchHeight: 50,
  searchPlaceholder: '',
  engine: 'Google',
  engines: [
    { name: 'Brave', url: 'https://search.brave.com/search?q={q}', key: 'Alt+b' },
    { name: 'Google', url: 'https://www.google.com/search?q={q}', key: 'Alt+g' },
    { name: 'Startpage', url: 'https://www.startpage.com/do/dsearch?query={q}', key: 'Alt+s' },
    { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q={q}', key: 'Alt+u' }
  ],
  keyboard: { enabled: true, tabCycle: true, hints: true, suggestions: true, typeToSearch: true, hintStyle: 'letters' },
  keybinds: {},   // overrides only: { commandId: 'Alt+x' } ('' = unassigned)
  themeMode: 'monochrome',
  customSeed: '',
  bgOpacity: 100, // kept in schema for compatibility with older exports
  textColor: '',
  widgetColor: '',
  customColors: Object.assign({}, DEFAULT_COLORS),
  customOpacities: Object.assign({}, DEFAULT_OPACITIES),
  customBlurs: Object.assign({}, DEFAULT_BLURS),
  background: {
    enabled: false,
    source: 'none',       // 'none' | 'file' | 'url'
    kind: 'image',        // 'image' | 'video'
    url: '',
    fileName: '',
    fit: 'cover',         // 'cover' | 'contain'
    position: 'center',   // 'center' | 'top' | 'bottom' | 'left' | 'right'
    opacity: 100,         // 10..100
    blur: 0,              // 0..24
    overlay: 38,          // 0..90
    overlayTone: 'auto',  // 'auto' | 'theme' | 'dark' | 'light'
    vignette: 35,         // 0..100
    autoContrast: true,
    textShield: 'shadow', // 'none' | 'shadow' | 'frosted'
    cardBlur: 18,         // 0..32 (frosted card blur)
    paused: false,
    playbackRate: 1,      // 0.25..2.0
    pauseWhenHidden: true,
    mediaVersion: 0
  },
  bangs: [
    { trig: '!w', label: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search={q}' },
    { trig: '!m', label: 'Google Maps', url: 'https://www.google.com/maps/search/{q}' },
    { trig: '!gh', label: 'GitHub', url: 'https://github.com/search?q={q}' },
    { trig: '!yt', label: 'YouTube', url: 'https://www.youtube.com/results?search_query={q}' },
    { trig: '!r', label: 'Reddit', url: 'https://www.reddit.com/search/?q={q}' }
  ],
  links: [
    { title: 'GitHub', url: 'https://github.com' },
    { title: 'YouTube', url: 'https://youtube.com' },
    { title: 'Discord', url: 'https://discord.com' },
    { title: 'Instagram', url: 'https://instagram.com' },
    { title: 'WhatsApp', url: 'https://web.whatsapp.com/' }
  ]
};


const $ = id => document.getElementById(id);

function isPlainObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

// Deep merge that only accepts saved values whose type matches the default,
// so new defaults always reach old saved states and junk is dropped.
function deepMerge(base, over) {
  if (!isPlainObj(over)) return base;
  for (const k of Object.keys(over)) {
    const b = base[k], o = over[k];
    if (o === null) continue;
    if (isPlainObj(b) && Object.keys(b).length && isPlainObj(o)) base[k] = deepMerge(b, o);
    else if (b !== undefined && typeof b === typeof o && Array.isArray(b) === Array.isArray(o)) base[k] = o;
  }
  return base;
}

function normalizeState(s) {
  s.widgetOrder = s.widgetOrder.filter((k, i, a) => WIDGET_KEYS.includes(k) && a.indexOf(k) === i);
  WIDGET_KEYS.forEach(k => { if (!s.widgetOrder.includes(k)) s.widgetOrder.push(k); });
  WIDGET_KEYS.forEach(k => {
    const c = s.freeCoords[k];
    if (!c || !isFinite(c.x) || !isFinite(c.y)) s.freeCoords[k] = Object.assign({}, DEFAULT_STATE.freeCoords[k]);
  });
  s.links = s.links.filter(l => l && typeof l.url === 'string' && typeof l.title === 'string');
  s.bangs = s.bangs.filter(b => b && typeof b.trig === 'string' && typeof b.url === 'string');
  if (s.layoutMode !== 'free') s.layoutMode = 'stack';
  s.engines = s.engines
    .filter(en => en && typeof en.name === 'string' && typeof en.url === 'string' && en.url.includes('{q}'))
    .map(en => ({ name: en.name, url: en.url, key: typeof en.key === 'string' ? en.key : '' }));
  if (!s.engines.length) s.engines = structuredClone(DEFAULT_STATE.engines);
  if (!s.engines.some(en => en.name === s.engine)) s.engine = s.engines[0].name;
  s.links.forEach(l => {
    const k = typeof l.key === 'string' ? l.key.toLowerCase() : '';
    if (/^[a-z0-9]$/.test(k)) l.key = k; else delete l.key;
  });
  Object.keys(s.keybinds).forEach(k => { if (typeof s.keybinds[k] !== 'string') delete s.keybinds[k]; });
  if (!['letters', 'numbers'].includes(s.keyboard.hintStyle)) s.keyboard.hintStyle = 'letters';
  if (s.themeMode === 'auto' || s.themeMode === 'noctalia') s.themeMode = 'desktop';
  if (!['monochrome', 'clover', 'ochre', 'crimson', 'nocturne', 'arctic', 'amethyst', 'paper', 'background', 'desktop', 'custom'].includes(s.themeMode)) s.themeMode = 'monochrome';
  if (!['system', 'inter', 'mono', 'serif', 'custom'].includes(s.uiFont)) s.uiFont = 'system';
  if (!['same', 'system', 'inter', 'mono', 'serif', 'custom'].includes(s.clockFont)) s.clockFont = 'same';
  if (typeof s.uiFontCustom !== 'string') s.uiFontCustom = '';
  if (typeof s.clockFontCustom !== 'string') s.clockFontCustom = '';
  if (typeof s.searchPlaceholder !== 'string') s.searchPlaceholder = '';
  if (!isPlainObj(s.customColors)) s.customColors = {};
  if (s.textColor && typeof s.textColor === 'string') {
    const c = parseHexColor(s.textColor);
    if (c) {
      if (!s.customColors.clockText) s.customColors.clockText = c;
      if (!s.customColors.greetingText) s.customColors.greetingText = c;
      if (!s.customColors.searchFg) s.customColors.searchFg = c;
      if (!s.customColors.linksFg) s.customColors.linksFg = c;
    }
    delete s.textColor;
  }
  if (s.widgetColor && typeof s.widgetColor === 'string') {
    const c = parseHexColor(s.widgetColor);
    if (c) {
      if (!s.customColors.searchBg) s.customColors.searchBg = c;
      if (!s.customColors.linksBg) s.customColors.linksBg = c;
    }
    delete s.widgetColor;
  }
  for (const k of COLOR_KEYS) {
    s.customColors[k] = (typeof s.customColors[k] === 'string' ? parseHexColor(s.customColors[k]) : null) || '';
  }
  if (!isPlainObj(s.customOpacities)) s.customOpacities = {};
  for (const k of OPACITY_KEYS) {
    const v = Number(s.customOpacities[k]);
    s.customOpacities[k] = isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 100;
  }
  if (!isPlainObj(s.customBlurs)) s.customBlurs = {};
  for (const k of BLUR_KEYS) {
    const v = Number(s.customBlurs[k]);
    s.customBlurs[k] = isFinite(v) ? Math.min(32, Math.max(0, Math.round(v))) : DEFAULT_BLURS[k];
  }
  if (!isPlainObj(s.background)) s.background = structuredClone(DEFAULT_STATE.background);
  const bg = s.background;
  if (!['none', 'file', 'url'].includes(bg.source)) bg.source = 'none';
  if (!['image', 'video'].includes(bg.kind)) bg.kind = 'image';
  if (!['cover', 'contain'].includes(bg.fit)) bg.fit = 'cover';
  if (!['center', 'top', 'bottom', 'left', 'right'].includes(bg.position)) bg.position = 'center';
  if (!['auto', 'theme', 'dark', 'light'].includes(bg.overlayTone)) bg.overlayTone = 'auto';
  if (!['none', 'shadow', 'frosted'].includes(bg.textShield)) bg.textShield = 'shadow';
  const clampNum = (v, min, max, fallback) => isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
  bg.opacity = Math.round(clampNum(bg.opacity, 10, 100, 100));
  bg.blur = Math.round(clampNum(bg.blur, 0, 24, 0));
  bg.cardBlur = Math.round(clampNum(bg.cardBlur, 0, 32, 18));
  bg.overlay = Math.round(clampNum(bg.overlay, 0, 90, 38));
  bg.vignette = Math.round(clampNum(bg.vignette, 0, 100, 35));
  bg.playbackRate = Math.round(clampNum(bg.playbackRate, 0.25, 2, 1) * 100) / 100;
  bg.url = typeof bg.url === 'string' && /^https?:\/\//i.test(bg.url.trim()) ? bg.url.trim() : '';
  bg.fileName = typeof bg.fileName === 'string' ? bg.fileName : '';
  bg.enabled = !!bg.enabled;
  bg.autoContrast = !!bg.autoContrast;
  bg.paused = !!bg.paused;
  bg.pauseWhenHidden = bg.pauseWhenHidden !== false;
  bg.mediaVersion = isFinite(bg.mediaVersion) && bg.mediaVersion > 0 ? Math.floor(bg.mediaVersion) : 0;
  return s;
}

function loadState() {
  let saved = {};
  try {
    let raw = localStorage.getItem(STATE_KEY);
    if (raw === null) {
      const legacy = localStorage.getItem(LEGACY_STATE_KEY);
      if (legacy !== null) {
        raw = legacy;
        localStorage.setItem(STATE_KEY, legacy);
        localStorage.removeItem(LEGACY_STATE_KEY);
      }
    }
    saved = JSON.parse(raw || '{}');
  } catch (_) {}
  return normalizeState(deepMerge(structuredClone(DEFAULT_STATE), saved));
}

let state = loadState();
// Shared background media state (declared early so applyPalette() can read it safely during init)
let bgActiveSrc = '';
let bgActiveKind = 'image';  // 'image' | 'video'
let bgSample = null;         // { data, w, h, natW, natH }
let bgAnalysisState = { status: 'none' }; // none | ok | cors
function saveState() { try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (_) {} }
let saveTimer = 0;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveState, 250); }

// Tiny safe DOM builder (never uses innerHTML with user data)
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n[k] = v;
    else n.setAttribute(k, v);
  }
  kids.forEach(kid => n.append(kid));
  return n;
}

/* ───────────────────────── Palette ───────────────────────── */

function hexToRgb(hex) {
  const h = (hex || '#888888').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16) || 0x888888;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function parseHexColor(str) {
  if (!str || typeof str !== 'string') return null;
  let s = str.trim().replace(/^#/, '');
  if (s.length === 3 && /^[0-9a-fA-F]{3}$/.test(s)) {
    s = s.split('').map(c => c + c).join('');
  }
  if (s.length === 6 && /^[0-9a-fA-F]{6}$/.test(s)) {
    return '#' + s.toLowerCase();
  }
  return null;
}

function colorToHex(colorStr, fallback = '#888888') {
  if (!colorStr) return fallback;
  const hex = parseHexColor(colorStr);
  if (hex) return hex;
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    const r = parseInt(match[1]).toString(16).padStart(2, '0');
    const g = parseInt(match[2]).toString(16).padStart(2, '0');
    const b = parseInt(match[3]).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }
  return fallback;
}

function getThemeColorForSlot(slot) {
  const style = document.documentElement.style;
  switch (slot) {
    case 'clockText':
    case 'searchFg':
      return colorToHex(style.getPropertyValue('--text-primary'), '#ece6df');
    case 'greetingText':
    case 'searchHint':
    case 'linksFg':
      return colorToHex(style.getPropertyValue('--text-secondary'), '#98928c');
    case 'searchBg':
    case 'linksBg':
      return colorToHex(style.getPropertyValue('--bg-surface'), '#1e1e1e');
    case 'searchEngine':
      return colorToHex(style.getPropertyValue('--accent'), '#d4be98');
    default:
      return '#888888';
  }
}

function cssColorToRgba(colorStr, fallbackHex = '#1e1e1e', fallbackAlpha = 0.76) {
  if (colorStr) {
    const hex = parseHexColor(colorStr);
    if (hex) return { rgb: hexToRgb(hex), a: fallbackAlpha };
    const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/);
    if (m) {
      return {
        rgb: [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)],
        a: m[4] !== undefined ? Math.min(1, Math.max(0, parseFloat(m[4]))) : fallbackAlpha
      };
    }
  }
  return { rgb: hexToRgb(fallbackHex), a: fallbackAlpha };
}

function applyCustomColors() {
  const root = document.documentElement.style;
  const cc = state.customColors || {};
  const co = state.customOpacities || {};
  const opFactor = k => {
    const v = co[k];
    return (isFinite(v) ? Math.min(100, Math.max(0, v)) : 100) / 100;
  };
  const setOrRemoveOpacity = (prop, k) => {
    const f = opFactor(k);
    if (f < 1) root.setProperty(prop, f.toFixed(2));
    else root.removeProperty(prop);
  };

  // Clock
  if (cc.clockText) {
    const [r, g, b] = hexToRgb(cc.clockText);
    root.setProperty('--color-clock', cc.clockText);
    root.setProperty('--color-clock-sec', `rgba(${r}, ${g}, ${b}, 0.70)`);
  } else {
    root.removeProperty('--color-clock');
    root.removeProperty('--color-clock-sec');
  }
  setOrRemoveOpacity('--clock-text-opacity', 'clockText');

  // Greeting
  if (cc.greetingText) {
    root.setProperty('--color-greeting', cc.greetingText);
  } else {
    root.removeProperty('--color-greeting');
  }
  setOrRemoveOpacity('--greet-text-opacity', 'greetingText');

  // Search Background (color and/or opacity)
  const searchBgOp = opFactor('searchBg');
  if (cc.searchBg || searchBgOp < 1) {
    const base = cc.searchBg
      ? { rgb: hexToRgb(cc.searchBg), a: 0.76 }
      : cssColorToRgba(root.getPropertyValue('--bg-surface'), '#1e1e1e', 0.76);
    const hover = cc.searchBg
      ? { rgb: base.rgb.map(c => Math.min(255, c + 14)), a: 0.88 }
      : cssColorToRgba(root.getPropertyValue('--bg-surface-hover'), '#2c2c2c', 0.88);
    const borderRgb = cc.searchBg
      ? base.rgb.map(c => Math.min(255, c + 40))
      : cssColorToRgba(root.getPropertyValue('--border-subtle'), '#ffffff', 0.12).rgb;
    const borderBaseA = cc.searchBg
      ? 0.25
      : cssColorToRgba(root.getPropertyValue('--border-subtle'), '#ffffff', 0.12).a;

    root.setProperty('--color-search-bg', `rgba(${base.rgb[0]}, ${base.rgb[1]}, ${base.rgb[2]}, ${(base.a * searchBgOp).toFixed(3)})`);
    root.setProperty('--color-search-bg-hover', `rgba(${hover.rgb[0]}, ${hover.rgb[1]}, ${hover.rgb[2]}, ${(hover.a * searchBgOp).toFixed(3)})`);
    root.setProperty('--color-search-border', `rgba(${borderRgb[0]}, ${borderRgb[1]}, ${borderRgb[2]}, ${(borderBaseA * searchBgOp).toFixed(3)})`);
    if (searchBgOp === 0) {
      root.setProperty('--search-shadow', 'none');
    } else {
      root.removeProperty('--search-shadow');
    }
    const [r, g, b] = base.rgb;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (cc.searchBg && searchBgOp > 0.35 && lum > 140 && !cc.searchFg) {
      root.setProperty('--color-search-auto-fg', '#161616');
      root.setProperty('--color-search-auto-sec', 'rgba(22, 22, 22, 0.72)');
    } else {
      root.removeProperty('--color-search-auto-fg');
      root.removeProperty('--color-search-auto-sec');
    }
  } else {
    root.removeProperty('--color-search-bg');
    root.removeProperty('--color-search-bg-hover');
    root.removeProperty('--color-search-border');
    root.removeProperty('--search-shadow');
    root.removeProperty('--color-search-auto-fg');
    root.removeProperty('--color-search-auto-sec');
  }
  const searchBlurPx = state.customBlurs && isFinite(state.customBlurs.searchBg) ? state.customBlurs.searchBg : DEFAULT_BLURS.searchBg;
  if (searchBlurPx === 0) root.setProperty('--search-backdrop', 'none');
  else if (searchBlurPx !== DEFAULT_BLURS.searchBg) root.setProperty('--search-backdrop', `blur(${searchBlurPx}px) saturate(1.2)`);
  else root.removeProperty('--search-backdrop');

  // Search Input Text (via rgba so ::placeholder opacity stays independent)
  const searchFgOp = opFactor('searchFg');
  if (cc.searchFg || searchFgOp < 1) {
    const fgBase = cc.searchFg
      ? { rgb: hexToRgb(cc.searchFg), a: 1 }
      : cssColorToRgba(root.getPropertyValue('--color-search-auto-fg') || root.getPropertyValue('--text-primary'), '#ece6df', 1);
    root.setProperty('--color-search-fg', `rgba(${fgBase.rgb[0]}, ${fgBase.rgb[1]}, ${fgBase.rgb[2]}, ${(fgBase.a * searchFgOp).toFixed(3)})`);
  } else {
    root.removeProperty('--color-search-fg');
  }
  if (cc.searchFg) {
    const [r, g, b] = hexToRgb(cc.searchFg);
    root.setProperty('--color-search-placeholder', `rgba(${r}, ${g}, ${b}, 0.65)`);
  } else {
    root.removeProperty('--color-search-placeholder');
  }

  // Search Hint (placeholder) — independent color & opacity
  const searchHintOp = opFactor('searchHint');
  if (cc.searchHint || searchHintOp < 1) {
    const hintBase = cc.searchHint
      ? { rgb: hexToRgb(cc.searchHint), a: 0.65 }
      : cc.searchFg
        ? { rgb: hexToRgb(cc.searchFg), a: 0.65 }
        : cssColorToRgba(root.getPropertyValue('--color-search-auto-sec') || root.getPropertyValue('--text-secondary'), '#98928c', 0.65);
    root.setProperty('--color-search-hint', `rgba(${hintBase.rgb[0]}, ${hintBase.rgb[1]}, ${hintBase.rgb[2]}, ${(0.65 * searchHintOp).toFixed(3)})`);
    root.setProperty('--search-hint-css-opacity', '1');
  } else {
    root.removeProperty('--color-search-hint');
    root.removeProperty('--search-hint-css-opacity');
  }

  // Search Engine Indicator (badge / indicator button)
  if (cc.searchEngine) {
    const [r, g, b] = hexToRgb(cc.searchEngine);
    root.setProperty('--color-search-engine', cc.searchEngine);
    root.setProperty('--color-search-engine-bg', `rgba(${r}, ${g}, ${b}, 0.18)`);
  } else {
    root.removeProperty('--color-search-engine');
    root.removeProperty('--color-search-engine-bg');
  }
  setOrRemoveOpacity('--search-engine-opacity', 'searchEngine');

  // Quick Links Background (color and/or opacity)
  const linksBgOp = opFactor('linksBg');
  if (cc.linksBg || linksBgOp < 1) {
    const base = cc.linksBg
      ? { rgb: hexToRgb(cc.linksBg), a: 0.76 }
      : cssColorToRgba(root.getPropertyValue('--bg-surface'), '#1e1e1e', 0.76);
    const hover = cc.linksBg
      ? { rgb: base.rgb.map(c => Math.min(255, c + 14)), a: 0.88 }
      : cssColorToRgba(root.getPropertyValue('--bg-surface-hover'), '#2c2c2c', 0.88);
    const borderRgb = cc.linksBg
      ? base.rgb.map(c => Math.min(255, c + 40))
      : cssColorToRgba(root.getPropertyValue('--border-subtle'), '#ffffff', 0.12).rgb;
    const borderBaseA = cc.linksBg
      ? 0.25
      : cssColorToRgba(root.getPropertyValue('--border-subtle'), '#ffffff', 0.12).a;

    root.setProperty('--color-links-bg', `rgba(${base.rgb[0]}, ${base.rgb[1]}, ${base.rgb[2]}, ${(base.a * linksBgOp).toFixed(3)})`);
    root.setProperty('--color-links-bg-hover', `rgba(${hover.rgb[0]}, ${hover.rgb[1]}, ${hover.rgb[2]}, ${(hover.a * linksBgOp).toFixed(3)})`);
    root.setProperty('--color-links-border', `rgba(${borderRgb[0]}, ${borderRgb[1]}, ${borderRgb[2]}, ${(borderBaseA * linksBgOp).toFixed(3)})`);
    if (linksBgOp === 0) {
      root.setProperty('--links-shadow', 'none');
    } else {
      root.removeProperty('--links-shadow');
    }
    const [r, g, b] = base.rgb;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (cc.linksBg && linksBgOp > 0.35 && lum > 140 && !cc.linksFg) {
      root.setProperty('--color-links-auto-fg', '#161616');
      root.setProperty('--color-links-auto-sec', 'rgba(22, 22, 22, 0.72)');
    } else {
      root.removeProperty('--color-links-auto-fg');
      root.removeProperty('--color-links-auto-sec');
    }
  } else {
    root.removeProperty('--color-links-bg');
    root.removeProperty('--color-links-bg-hover');
    root.removeProperty('--color-links-border');
    root.removeProperty('--links-shadow');
    root.removeProperty('--color-links-auto-fg');
    root.removeProperty('--color-links-auto-sec');
  }
  const linksBlurPx = state.customBlurs && isFinite(state.customBlurs.linksBg) ? state.customBlurs.linksBg : DEFAULT_BLURS.linksBg;
  if (linksBlurPx === 0) root.setProperty('--links-backdrop', 'none');
  else if (linksBlurPx !== DEFAULT_BLURS.linksBg) root.setProperty('--links-backdrop', `blur(${linksBlurPx}px) saturate(1.2)`);
  else root.removeProperty('--links-backdrop');

  // Quick Links Text (color and/or opacity via rgba so pill bg & hint badges stay unaffected)
  const linksFgOp = opFactor('linksFg');
  if (cc.linksFg || linksFgOp < 1) {
    const fgBase = cc.linksFg
      ? { rgb: hexToRgb(cc.linksFg), a: 0.75 }
      : cssColorToRgba(root.getPropertyValue('--text-secondary'), '#98928c', 1);
    const hoverBase = cc.linksFg
      ? { rgb: hexToRgb(cc.linksFg), a: 1 }
      : cssColorToRgba(root.getPropertyValue('--text-primary'), '#ece6df', 1);
    root.setProperty('--color-links-fg', `rgba(${fgBase.rgb[0]}, ${fgBase.rgb[1]}, ${fgBase.rgb[2]}, ${(fgBase.a * linksFgOp).toFixed(3)})`);
    root.setProperty('--color-links-fg-hover', `rgba(${hoverBase.rgb[0]}, ${hoverBase.rgb[1]}, ${hoverBase.rgb[2]}, ${(hoverBase.a * linksFgOp).toFixed(3)})`);
  } else {
    root.removeProperty('--color-links-fg');
    root.removeProperty('--color-links-fg-hover');
  }

  if (typeof applyBackgroundAppearance === 'function') applyBackgroundAppearance();
}

// Unified desktop theme hook written to desktop-theme.js (see contrib/).
function desktopThemeTokens(obj) {
  const t = obj && obj.tokens;
  return t && t.primary && (t.surface || t.background) ? t : null;
}

function applyMaterialPalette(t, alpha) {
  const root = document.documentElement.style;
  const pick = (...names) => names.map(n => t[n]).find(Boolean) || '#888888';
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; };
  const primary = pick('primary');
  const baseHex = pick('surface_dim', 'surface', 'background');
  document.documentElement.dataset.tone = relLuminance(hexToRgb(baseHex)) >= 0.5 ? 'light' : 'dark';
  root.setProperty('--bg-base', rgba(baseHex, alpha));
  root.setProperty('--bg-surface', rgba(pick('surface_container', 'surface'), 0.76));
  root.setProperty('--bg-surface-hover', rgba(pick('surface_container_high', 'surface_bright'), 0.88));
  root.setProperty('--bg-modal', rgba(pick('surface_container_high', 'surface_container'), 0.95));
  root.setProperty('--text-primary', pick('on_surface', 'on_background'));
  root.setProperty('--text-secondary', pick('on_surface_variant', 'outline'));
  root.setProperty('--accent', primary);
  root.setProperty('--accent-soft', rgba(primary, 0.14));
  root.setProperty('--border-subtle', rgba(primary, 0.12));
  root.setProperty('--border-focus', rgba(primary, 0.38));
  root.setProperty('--on-accent', pick('on_primary'));
}

// Extract a harmonious dominant seed color from a cached 64x36 RGBA buffer.
function extractSeedFromSample(sample) {
  if (!sample || !sample.data) return { monochrome: true, seed: '' };
  const d = sample.data;
  const binWeight = new Float64Array(12);
  const binR = new Float64Array(12);
  const binG = new Float64Array(12);
  const binB = new Float64Array(12);
  let chromaticCount = 0;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const delta = max - min;
    if (delta === 0 || l < 0.10 || l > 0.90) continue;
    const s = delta / (1 - Math.abs(2 * l - 1));
    if (s < 0.14) continue;

    let h = 0;
    if (max === rn) h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / delta + 2) / 6;
    else h = ((rn - gn) / delta + 4) / 6;

    const bin = Math.min(11, Math.floor(h * 12));
    const w = (0.35 + s * 1.4) * Math.max(0.15, 1 - Math.abs(l - 0.52) * 1.1);
    binWeight[bin] += w;
    binR[bin] += r * w;
    binG[bin] += g * w;
    binB[bin] += b * w;
    chromaticCount++;
  }

  // Grayscale / near-monochrome image -> stay crisp monochrome
  if (chromaticCount < 24) return { monochrome: true, seed: '' };

  let best = 0;
  for (let i = 1; i < 12; i++) {
    if (binWeight[i] > binWeight[best]) best = i;
  }
  if (binWeight[best] <= 0) return { monochrome: true, seed: '' };

  const hex = '#' + [binR[best], binG[best], binB[best]]
    .map(v => Math.max(0, Math.min(255, Math.round(v / binWeight[best]))).toString(16).padStart(2, '0'))
    .join('');
  return { monochrome: false, seed: hex };
}

function setThemeBgStatus(text, kind) {
  const s = $('theme-bg-status');
  if (!s) return;
  s.textContent = text || '';
  s.dataset.kind = kind || '';
}

function resolveBackgroundTheme() {
  const bg = state.background;
  if (!bg || !bg.enabled || !bgActiveSrc) {
    return { status: 'No background image is active — using Monochrome Ink.', kind: '', monochrome: true, seed: '' };
  }
  if (bgActiveKind === 'video') {
    return { status: 'Live video wallpapers aren’t supported for theme sync — using Monochrome Ink.', kind: 'warn', monochrome: true, seed: '' };
  }
  if (bgAnalysisState.status === 'cors') {
    return { status: 'Remote image blocks pixel reading (CORS) — using Monochrome Ink.', kind: 'warn', monochrome: true, seed: '' };
  }
  if (!bgSample || bgAnalysisState.status !== 'ok') {
    return { status: 'Could not read image colors — using Monochrome Ink.', kind: 'warn', monochrome: true, seed: '' };
  }
  const picked = extractSeedFromSample(bgSample);
  if (picked.monochrome) {
    return { status: 'Background image is monochrome — using Monochrome Ink.', kind: 'ok', monochrome: true, seed: '' };
  }
  return { status: `Synced from background image · seed ${picked.seed} (still images only, not video).`, kind: 'ok', monochrome: false, seed: picked.seed };
}

const PRESETS = {
  monochrome: {
    name: 'Monochrome Ink',
    base: '#101010',
    surface: '#1c1c1c',
    hover: '#2a2a2a',
    modal: '#141414',
    textPrimary: '#ebebeb',
    textSecondary: '#8e8e8e',
    accent: '#ffffff',
    accentSoftAlpha: 0.11,
    borderSubtle: 'rgba(255, 255, 255, 0.09)',
    borderFocusAlpha: 0.30,
    onAccent: ''
  },
  clover: {
    name: 'Clover Moss',
    base: '#111613',
    surface: '#18211c',
    hover: '#222e27',
    modal: '#111714',
    textPrimary: '#e4ece6',
    textSecondary: '#8b9b90',
    accent: '#7ec699',
    onAccent: '#0e1410'
  },
  ochre: {
    name: 'Chiaroscuro Ochre',
    base: '#181512',
    surface: '#25211c',
    hover: '#312c25',
    modal: '#181512',
    textPrimary: '#ece6df',
    textSecondary: '#9c948b',
    accent: '#d6b685',
    onAccent: '#171410'
  },
  crimson: {
    name: 'Crimson Fidelity',
    base: '#161011',
    surface: '#24181a',
    hover: '#312124',
    modal: '#171011',
    textPrimary: '#f0e4e5',
    textSecondary: '#a18c8e',
    accent: '#e05d62',
    onAccent: '#140b0c'
  },
  nocturne: {
    name: 'Nocturne Indigo',
    base: '#11131b',
    surface: '#191d2a',
    hover: '#242a3c',
    modal: '#12151f',
    textPrimary: '#e4e8f4',
    textSecondary: '#8a92ab',
    accent: '#7aa2f7',
    onAccent: '#0f121a'
  },
  arctic: {
    name: 'Arctic Slate',
    base: '#111619',
    surface: '#182126',
    hover: '#232f36',
    modal: '#11171b',
    textPrimary: '#e5eff2',
    textSecondary: '#889ba3',
    accent: '#7cc6d6',
    onAccent: '#0d1417'
  },
  amethyst: {
    name: 'Dusk Amethyst',
    base: '#15121b',
    surface: '#201b2a',
    hover: '#2d263b',
    modal: '#16121d',
    textPrimary: '#ece6f5',
    textSecondary: '#988ea8',
    accent: '#b896f0',
    onAccent: '#14101c'
  },
  paper: {
    name: 'Paper Ink',
    tone: 'light',
    base: '#f2f0eb',
    surface: '#ffffff',
    surfaceAlpha: 0.78,
    hover: '#ffffff',
    hoverAlpha: 0.94,
    modal: '#f7f5f0',
    modalAlpha: 0.96,
    textPrimary: '#181818',
    textSecondary: '#66625c',
    accent: '#181818',
    onAccent: '#f7f6f2',
    accentSoftAlpha: 0.08,
    borderSubtle: 'rgba(24, 24, 24, 0.11)',
    borderFocusAlpha: 0.34
  }
};

function rgbToHsl(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0));
  else if (max === gn) h = ((bn - rn) / d + 2);
  else h = ((rn - gn) / d + 4);
  return { h: h * 60, s, l };
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0, gn = 0, bn = 0;
  if (h < 60) { rn = c; gn = x; }
  else if (h < 120) { rn = x; gn = c; }
  else if (h < 180) { gn = c; bn = x; }
  else if (h < 240) { gn = x; bn = c; }
  else if (h < 300) { rn = x; bn = c; }
  else { rn = c; bn = x; }
  return [
    Math.round((rn + m) * 255),
    Math.round((gn + m) * 255),
    Math.round((bn + m) * 255)
  ];
}

function rgbToHex(rgb) {
  return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] * (1 - t) + b[0] * t),
    Math.round(a[1] * (1 - t) + b[1] * t),
    Math.round(a[2] * (1 - t) + b[2] * t)
  ];
}

function applyPresetObject(p, alpha) {
  const root = document.documentElement.style;
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; };
  const softA = p.accentSoftAlpha !== undefined ? p.accentSoftAlpha : 0.14;
  const focusA = p.borderFocusAlpha !== undefined ? p.borderFocusAlpha : 0.38;
  const surfA = p.surfaceAlpha !== undefined ? p.surfaceAlpha : 0.76;
  const hoverA = p.hoverAlpha !== undefined ? p.hoverAlpha : 0.88;
  const modalA = p.modalAlpha !== undefined ? p.modalAlpha : 0.95;
  const tone = p.tone || (relLuminance(hexToRgb(p.base)) >= 0.5 ? 'light' : 'dark');
  document.documentElement.dataset.tone = tone;
  root.setProperty('--bg-base', rgba(p.base, alpha));
  root.setProperty('--bg-surface', rgba(p.surface, surfA));
  root.setProperty('--bg-surface-hover', rgba(p.hover, hoverA));
  root.setProperty('--bg-modal', rgba(p.modal, modalA));
  root.setProperty('--text-primary', p.textPrimary);
  root.setProperty('--text-secondary', p.textSecondary);
  root.setProperty('--accent', p.accent);
  root.setProperty('--accent-soft', rgba(p.accent, softA));
  root.setProperty('--border-subtle', p.borderSubtle || rgba(p.accent, 0.12));
  root.setProperty('--border-focus', rgba(p.accent, focusA));
  if (p.onAccent) root.setProperty('--on-accent', p.onAccent);
  else root.removeProperty('--on-accent');
}

function generateThemeFromSeed(seedHex) {
  const [r, g, b] = hexToRgb(seedHex);
  const { h, s, l } = rgbToHsl(r, g, b);
  const accentSat = Math.min(0.75, s);
  const accentLum = Math.min(0.74, Math.max(0.64, l));
  const accentRgb = hslToRgb(h, accentSat, accentLum);
  const surfSat = Math.min(0.28, s * 0.65);
  return {
    base: rgbToHex(hslToRgb(h, surfSat, 0.08)),
    surface: rgbToHex(hslToRgb(h, surfSat, 0.125)),
    hover: rgbToHex(hslToRgb(h, surfSat, 0.17)),
    modal: rgbToHex(hslToRgb(h, surfSat, 0.09)),
    textPrimary: rgbToHex(mixRgb([235, 235, 235], accentRgb, 0.06)),
    textSecondary: rgbToHex(mixRgb([146, 146, 146], accentRgb, 0.06)),
    accent: rgbToHex(accentRgb),
    onAccent: relLuminance(accentRgb) >= 0.18 ? '#101010' : '#f5f5f5'
  };
}

function applyPalette() {
  const root = document.documentElement.style;
  const alpha = '1.00';
  root.removeProperty('--on-accent');

  if (state.themeMode === 'desktop') {
    setThemeBgStatus('Tip: Background Image sync works with still images only (not live video).', '');
    const dt = window.__CLOVER_DESKTOP_THEME__;
    const tokens = desktopThemeTokens(dt);
    if (tokens) {
      applyMaterialPalette(tokens, alpha);
    } else if (dt && dt.preset && PRESETS[dt.preset]) {
      applyPresetObject(PRESETS[dt.preset], alpha);
    } else if (dt && typeof dt.seed === 'string' && parseHexColor(dt.seed)) {
      applyPresetObject(generateThemeFromSeed(dt.seed), alpha);
    } else {
      applyPresetObject(PRESETS.monochrome, alpha);
    }
    applyCustomColors();
    return;
  }

  if (state.themeMode === 'background') {
    const res = resolveBackgroundTheme();
    setThemeBgStatus(res.status, res.kind);
    applyPresetObject(res.monochrome ? PRESETS.monochrome : generateThemeFromSeed(res.seed), alpha);
    applyCustomColors();
    return;
  }

  setThemeBgStatus('Tip: Background Image sync works with still images only (not live video).', '');

  if (PRESETS[state.themeMode]) {
    applyPresetObject(PRESETS[state.themeMode], alpha);
  } else {
    // 'custom'
    applyPresetObject(generateThemeFromSeed(state.customSeed), alpha);
  }
  applyCustomColors();
}

/* ───────────────────────── Layout: widgets, stack & free canvas ───────────────────────── */

const body = document.body;
const searchInput = $('search-input');
const widgetEls = () => Array.from(document.querySelectorAll('.widget-item'));
const widgetEl = key => document.querySelector(`.widget-item[data-widget="${key}"]`);
const isFree = () => state.layoutMode === 'free';
const isEditing = () => body.classList.contains('edit-mode');

const EDGE_MARGIN = 8;   // px kept between a widget and the viewport edge
const SNAP_PX = 8;       // snap distance

const round2 = n => Math.round(n * 100) / 100;

// Keep a widget (given its center and size) fully inside the viewport.
function clampCenter(cx, cy, w, h) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const minX = w / 2 + EDGE_MARGIN, maxX = vw - w / 2 - EDGE_MARGIN;
  const minY = h / 2 + EDGE_MARGIN, maxY = vh - h / 2 - EDGE_MARGIN;
  return [
    minX > maxX ? vw / 2 : Math.min(Math.max(cx, minX), maxX),
    minY > maxY ? vh / 2 : Math.min(Math.max(cy, minY), maxY)
  ];
}

// Render one widget at its stored % coordinates (clamped for display only).
function placeWidget(el) {
  if (el.classList.contains('hidden-widget')) return;
  const c = state.freeCoords[el.dataset.widget];
  if (!c) return;
  const [x, y] = clampCenter(c.x / 100 * window.innerWidth, c.y / 100 * window.innerHeight, el.offsetWidth, el.offsetHeight);
  el.style.left = x + 'px';
  el.style.top = y + 'px';
}

function placeAll() { widgetEls().forEach(placeWidget); }

function applyLayoutMode() {
  body.classList.toggle('layout-free', isFree());
  if (isFree()) placeAll();
  else widgetEls().forEach(el => { el.style.left = ''; el.style.top = ''; });
}

// Apply the saved DOM order (stack order == z-order on the free canvas).
// Only called when the order actually changes: re-parenting steals focus.
function applyOrder() {
  const stack = $('widget-stack');
  state.widgetOrder.forEach(k => { const e = widgetEl(k); if (e) stack.appendChild(e); });
}

// Where would each widget sit in the normal stack layout? (centers, in %)
function measureStackCenters() {
  // Edit mode adds padding to every widget, which would shift the stack, so
  // measure with both modes switched off (synchronously: nothing is painted).
  const wasFree = body.classList.contains('layout-free');
  const wasEdit = body.classList.contains('edit-mode');
  body.classList.remove('layout-free', 'edit-mode');
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = {};
  state.widgetOrder.forEach(k => {
    const e = widgetEl(k);
    if (!e || e.classList.contains('hidden-widget')) return;
    const r = e.getBoundingClientRect();
    out[k] = { x: round2((r.left + r.width / 2) / vw * 100), y: round2((r.top + r.height / 2) / vh * 100) };
  });
  if (wasFree) body.classList.add('layout-free');
  if (wasEdit) body.classList.add('edit-mode');
  return out;
}

function resetWidgetPos(key) {
  const c = measureStackCenters()[key];
  if (!c) return;
  state.freeCoords[key] = c;
  const e = widgetEl(key);
  if (e) placeWidget(e);
  saveState();
}

function resetAllPos() {
  Object.assign(state.freeCoords, measureStackCenters());
  state.freeSeeded = true;
  placeAll();
  saveState();
}

const FONT_PRESETS = {
  system: "system-ui, -apple-system, 'Inter', sans-serif",
  inter: "'Inter', system-ui, -apple-system, sans-serif",
  mono: "ui-monospace, 'JetBrainsMono Nerd Font', 'JetBrains Mono', 'DejaVu Sans Mono', monospace",
  serif: "Georgia, 'Noto Serif', 'DejaVu Serif', serif"
};
const GENERIC_FONTS = new Set([
  'system-ui', 'sans-serif', 'serif', 'monospace',
  'ui-sans-serif', 'ui-serif', 'ui-monospace', 'cursive', 'fantasy'
]);
const safeFontName = s => (typeof s === 'string' ? s.replace(/["'\\;{}<>]/g, '').trim() : '');

let _fontProbeCtx = null;
function isFontInstalled(name) {
  const clean = safeFontName(name);
  if (!clean) return true;
  if (GENERIC_FONTS.has(clean.toLowerCase())) return true;
  try {
    if (!_fontProbeCtx) {
      const c = document.createElement('canvas');
      _fontProbeCtx = c.getContext('2d');
    }
    const ctx = _fontProbeCtx;
    if (!ctx) return true;
    const sample = 'mmmmmmmmmmlli0123456789';
    for (const base of ['monospace', 'sans-serif', 'serif']) {
      ctx.font = `72px ${base}`;
      const baseW = ctx.measureText(sample).width;
      ctx.font = `72px "${clean}", ${base}`;
      if (Math.abs(ctx.measureText(sample).width - baseW) > 1) return true;
    }
    return false;
  } catch (_) {
    return true;
  }
}

function resolveFontStack(mode, customName, fallbackStack) {
  if (mode === 'custom') {
    const clean = safeFontName(customName);
    if (clean) return `"${clean}", ${fallbackStack}`;
    return fallbackStack;
  }
  return FONT_PRESETS[mode] || fallbackStack;
}

function setFontStatus(id, mode, customName) {
  const el = $(id);
  if (!el) return;
  if (mode !== 'custom') { el.textContent = ''; el.dataset.kind = ''; return; }
  const clean = safeFontName(customName);
  if (!clean) { el.textContent = ''; el.dataset.kind = ''; return; }
  if (isFontInstalled(clean)) {
    el.textContent = '';
    el.dataset.kind = '';
  } else {
    el.textContent = `“${clean}” wasn't matched (check exact installed font name) — applied anyway.`;
    el.dataset.kind = 'warn';
  }
}

function previewFonts(uiMode, uiCustom, clockMode, clockCustom) {
  const root = document.documentElement.style;
  const uiStack = resolveFontStack(uiMode, uiCustom, FONT_PRESETS.system);
  root.setProperty('--ui-font', uiStack);
  if (clockMode === 'same') root.removeProperty('--clock-font');
  else root.setProperty('--clock-font', resolveFontStack(clockMode, clockCustom, uiStack));
}

function applyFonts() {
  previewFonts(state.uiFont, state.uiFontCustom, state.clockFont, state.clockFontCustom);
  setFontStatus('ui-font-status', state.uiFont, state.uiFontCustom);
  setFontStatus('clock-font-status', state.clockFont, state.clockFontCustom);
}

function applyStylesAndLayout() {
  const root = document.documentElement.style;
  root.setProperty('--stack-top', state.stackTop + '%');
  root.setProperty('--stack-left', state.stackLeft + '%');
  root.setProperty('--stack-gap', state.stackGap + 'px');
  root.setProperty('--clock-size', state.clockSize + 'rem');
  root.setProperty('--clock-weight', state.clockWeight);
  root.setProperty('--greet-size', state.greetSize + 'rem');
  root.setProperty('--greet-weight', state.greetWeight);
  root.setProperty('--search-width', state.searchWidth + 'px');
  root.setProperty('--search-height', state.searchHeight + 'px');
  applyFonts();

  widgetEls().forEach(e => e.classList.toggle('hidden-widget', !!state.hiddenWidgets[e.dataset.widget]));
  applyLayoutMode();

  $('engine-btn').textContent = state.engine;
  updatePlaceholder();
  applyPalette();
  updateClock();
  if (typeof applyBackgroundAppearance === 'function') applyBackgroundAppearance();
}

// Re-clamp widgets when their size or the window changes (never mid-drag).
let renderQueued = false;
function queueRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    if (isFree() && !drag) placeAll();
    if (typeof applyBackgroundAppearance === 'function' && body.classList.contains('has-wallpaper')) applyBackgroundAppearance();
  });
}
const resizeObserver = new ResizeObserver(queueRender);
widgetEls().forEach(e => resizeObserver.observe(e));
window.addEventListener('resize', queueRender);

/* ── Edit mode ── */

let selectedKey = null;
function selectWidget(key) {
  selectedKey = key;
  widgetEls().forEach(e => e.classList.toggle('selected', e.dataset.widget === key));
  $('reset-sel-btn').disabled = !key;
}

function setEditing(on) {
  on = !!on && isFree();
  if (on === isEditing()) return;
  body.classList.toggle('edit-mode', on);
  widgetEls().forEach(e => {
    if (on) {
      e.tabIndex = 0;
      e.setAttribute('role', 'group');
      e.setAttribute('aria-label', `${e.dataset.widget} widget. Arrow keys move it.`);
    } else {
      e.removeAttribute('tabindex');
      e.removeAttribute('role');
      e.removeAttribute('aria-label');
    }
    // Inert children can't be clicked or tabbed into, so dragging never
    // triggers links or focuses the search box.
    Array.from(e.children).forEach(c => { c.inert = on; });
  });
  if (on) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  } else {
    endDrag(true);
    selectWidget(null);
    searchInput.focus();
  }
}

/* ── Dragging ── */

let drag = null;
let lastTap = null;   // for double-tap reset
const guideV = $('guide-v');
const guideH = $('guide-h');

function hideGuides() { guideV.style.display = 'none'; guideH.style.display = 'none'; }

function snapAxis(center, size, viewportMid, others) {
  // The screen centre always wins when it is within range.
  const dMid = viewportMid - center;
  if (Math.abs(dMid) < SNAP_PX) return { v: viewportMid, g: viewportMid };

  let best = SNAP_PX, delta = 0, guide = null;
  others.forEach(lines => lines.forEach(L => [-size / 2, 0, size / 2].forEach(off => {
    const d = L - (center + off);
    if (Math.abs(d) < best) { best = Math.abs(d); delta = d; guide = L; }
  })));
  return guide === null ? { v: center, g: null } : { v: center + delta, g: guide };
}

function setCenterPx(el, x, y) {
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  state.freeCoords[el.dataset.widget] = {
    x: round2(x / window.innerWidth * 100),
    y: round2(y / window.innerHeight * 100)
  };
}

function stepDrag() {
  if (!drag) return;
  drag.raf = 0;
  const { el, w, h } = drag;
  let cx = drag.px - drag.offX;
  let cy = drag.py - drag.offY;
  let gx = null, gy = null;

  if (!drag.noSnap) {
    const sx = snapAxis(cx, w, window.innerWidth / 2, drag.others.map(r => [r.left, r.left + r.width / 2, r.right]));
    const sy = snapAxis(cy, h, window.innerHeight / 2, drag.others.map(r => [r.top, r.top + r.height / 2, r.bottom]));
    cx = sx.v; gx = sx.g;
    cy = sy.v; gy = sy.g;
  }

  const [kx, ky] = clampCenter(cx, cy, w, h);
  if (gx !== null && Math.abs(kx - cx) > 0.5) gx = null;
  if (gy !== null && Math.abs(ky - cy) > 0.5) gy = null;

  setCenterPx(el, kx, ky);

  guideV.style.display = gx === null ? 'none' : 'block';
  if (gx !== null) guideV.style.left = gx + 'px';
  guideH.style.display = gy === null ? 'none' : 'block';
  if (gy !== null) guideH.style.top = gy + 'px';
}

function endDrag(cancel) {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.raf) cancelAnimationFrame(d.raf);
  d.el.classList.remove('dragging');
  try { d.el.releasePointerCapture(d.pointerId); } catch (_) {}
  hideGuides();
  if (cancel) {
    state.freeCoords[d.key] = { x: d.startX, y: d.startY };
    placeWidget(d.el);
  } else if (d.moved) {
    saveState();
  }
}

document.addEventListener('pointerdown', e => {
  if (!isEditing()) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target.closest('#drag-banner, #settings-overlay, #settings-trigger, #edit-trigger')) return;

  const target = e.target.closest('.widget-item');
  if (!target) { selectWidget(null); return; }

  e.preventDefault();          // no text selection / native drag
  if (drag) return;            // ignore a second finger

  const key = target.dataset.widget;
  selectWidget(key);
  target.focus({ preventScroll: true });

  // Double-tap/double-click resets the widget. (The browser's own dblclick
  // never fires because we cancel pointerdown, so detect it by hand.)
  const now = performance.now();
  if (lastTap && lastTap.key === key && now - lastTap.time < 350 &&
      Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 8) {
    lastTap = null;
    resetWidgetPos(key);
    return;
  }

  const r = target.getBoundingClientRect();
  const c = state.freeCoords[key];
  drag = {
    el: target, key, pointerId: e.pointerId,
    offX: e.clientX - (r.left + r.width / 2),   // keep the grab point under the cursor
    offY: e.clientY - (r.top + r.height / 2),
    w: r.width, h: r.height,
    startX: c.x, startY: c.y,
    others: widgetEls().filter(o => o !== target && !o.classList.contains('hidden-widget')).map(o => o.getBoundingClientRect()),
    px: e.clientX, py: e.clientY, noSnap: e.ctrlKey,
    moved: false, raf: 0
  };
  target.setPointerCapture(e.pointerId);
  target.classList.add('dragging');
});

document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  drag.px = e.clientX;
  drag.py = e.clientY;
  drag.noSnap = e.ctrlKey;
  drag.moved = true;
  if (!drag.raf) drag.raf = requestAnimationFrame(stepDrag);
});

document.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (drag.raf) { cancelAnimationFrame(drag.raf); stepDrag(); }   // flush the last move
  const wasTap = !drag.moved, key = drag.key;
  endDrag(false);
  lastTap = wasTap ? { key, time: performance.now(), x: e.clientX, y: e.clientY } : null;
});
document.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.pointerId) endDrag(true); });
document.addEventListener('lostpointercapture', e => { if (drag && e.pointerId === drag.pointerId) endDrag(false); });
window.addEventListener('blur', () => endDrag(false));

// Keyboard: arrows nudge the focused widget.
function nudge(el, dx, dy) {
  const r = el.getBoundingClientRect();
  const [x, y] = clampCenter(r.left + r.width / 2 + dx, r.top + r.height / 2 + dy, r.width, r.height);
  setCenterPx(el, x, y);
  saveSoon();
}

widgetEls().forEach(e => {
  e.addEventListener('keydown', ev => {
    if (!isEditing() || ev.target !== e) return;
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const d = dirs[ev.key];
    if (!d) return;
    ev.preventDefault();
    const step = ev.shiftKey ? 24 : ev.ctrlKey ? 1 : 4;
    nudge(e, d[0] * step, d[1] * step);
  });
  e.addEventListener('focus', () => { if (isEditing()) selectWidget(e.dataset.widget); });
});

/* ───────────────────────── Clock & greeting ───────────────────────── */

function updateClock() {
  const now = new Date();
  let h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';

  if (!state.use24h) h = h % 12 || 12;
  $('clock-hm').textContent = `${h}:${m}`;
  const secEl = $('clock-seconds');
  secEl.style.display = state.showSeconds ? 'inline' : 'none';
  secEl.textContent = s;

  const ampmEl = $('clock-ampm');
  ampmEl.style.display = state.use24h ? 'none' : 'inline';
  ampmEl.textContent = ampm;

  const hr = now.getHours();
  const greetWord = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const suffix = state.userName.trim() ? `, ${state.userName.trim()}` : '';
  $('greeting-display').textContent = `${dateStr} · ${greetWord}${suffix}`;
}

function renderLinks() {
  if (typeof hintActive !== 'undefined' && hintActive) exitHints(false);
  const container = $('links-container');
  container.innerHTML = '';
  state.links.forEach(item => {
    const a = document.createElement('a');
    a.className = 'quick-link';
    a.href = item.url;
    a.textContent = item.title;
    container.appendChild(a);
  });
}

/* ───────────────────────── Search, bangs & instant math ───────────────────────── */

const bangBadge = $('bang-badge');
const calcPreview = $('calc-preview');

// MV3's CSP forbids eval / new Function, so math uses a small parser.
// Supports + - * / ^ (and **), parentheses, decimals, unary minus.
function safeCalc(src) {
  const s = src.replace(/\*\*/g, '^').replace(/\s+/g, '');
  let i = 0;
  const peek = () => s[i];
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = term(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = unary();
    while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = unary(); v = op === '*' ? v * r : v / r; }
    return v;
  }
  function unary() {
    if (peek() === '-') { i++; return -unary(); }
    if (peek() === '+') { i++; return unary(); }
    return power();
  }
  function power() {
    const b = atom();
    if (peek() === '^') { i++; return Math.pow(b, unary()); }
    return b;
  }
  function atom() {
    if (peek() === '(') {
      i++;
      const v = expr();
      if (peek() !== ')') throw new Error('missing )');
      i++;
      return v;
    }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('number expected');
    i += m[0].length;
    return parseFloat(m[0]);
  }
  const v = expr();
  if (i !== s.length) throw new Error('unexpected input');
  return v;
}

function onSearchInput() {
  if (sugEnabled()) renderSuggestions(buildSuggestions(searchInput.value)); else closeSuggestions();
  const val = searchInput.value.trim();
  const firstToken = val.split(/\s+/)[0];
  const matchedBang = state.bangs.find(b => b.trig.toLowerCase() === firstToken.toLowerCase());

  if (matchedBang) {
    bangBadge.style.display = 'inline-block';
    bangBadge.textContent = matchedBang.label;
  } else {
    bangBadge.style.display = 'none';
  }

  if (/^[0-9+\-*/().^\s]+$/.test(val) && /[+\-*/^]/.test(val)) {
    try {
      const res = safeCalc(val);
      if (typeof res === 'number' && isFinite(res)) {
        calcPreview.style.display = 'inline-block';
        calcPreview.textContent = '= ' + Number(res.toFixed(6));
        return;
      }
    } catch (_) {}
  }
  calcPreview.style.display = 'none';
}
searchInput.addEventListener('input', onSearchInput);

calcPreview.addEventListener('click', () => {
  const txt = calcPreview.textContent.replace(/^=\s*/, '');
  if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
});

$('search-form').addEventListener('submit', e => {
  e.preventDefault();
  const val = searchInput.value.trim();
  if (!val) return;
  const parts = val.split(/\s+/);
  const matchedBang = state.bangs.find(b => b.trig.toLowerCase() === parts[0].toLowerCase());

  if (matchedBang) {
    const query = parts.slice(1).join(' ');
    if (matchedBang.url.includes('{q}') && query) {
      window.location.href = matchedBang.url.replace('{q}', encodeURIComponent(query));
    } else {
      window.location.href = matchedBang.url.replace('{q}', '');
    }
    return;
  }
  if (/^(https?:\/\/|file:\/\/)/i.test(val) || (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(val) && !val.includes(' '))) {
    window.location.href = /^https?:\/\//i.test(val) ? val : 'https://' + val;
    return;
  }
  window.location.href = engineUrl(val);
});

/* ───────────────────────── Engines ───────────────────────── */

const engineByName = name => state.engines.find(en => en.name === name);
const engineUrl = q => (engineByName(state.engine) || state.engines[0]).url.replace('{q}', encodeURIComponent(q));

function updatePlaceholder() {
  const custom = (state.searchPlaceholder || '').trim();
  searchInput.placeholder = custom || `Search ${state.engine}, or type !bang / /command...`;
}

function setEngine(name) {
  if (!engineByName(name)) return;
  state.engine = name;
  saveState();
  $('engine-btn').textContent = name;
  updatePlaceholder();
  const btn = $('engine-btn');
  btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
  if (overlay.classList.contains('open')) renderKeysTab();
}

function cycleEngine(dir) {
  const i = state.engines.findIndex(en => en.name === state.engine);
  const n = state.engines.length;
  setEngine(state.engines[(i + dir + n) % n].name);
}

$('engine-btn').addEventListener('click', () => { cycleEngine(1); searchInput.focus(); });

/* ───────────────────────── Keyboard system ───────────────────────── */

const powerOn = () => !!state.keyboard.enabled;
const MOD_KEYS = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'];
const CODE_PUNCT = {
  Slash: '/', Comma: ',', Period: '.', Semicolon: ';', Quote: "'", BracketLeft: '[',
  BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`'
};

// Layout-independent key name (so Shift+/ is "/" with Shift, not "?").
function normKey(e) {
  const c = e.code || '';
  if (/^Key[A-Z]$/.test(c)) return c.slice(3).toLowerCase();
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^Numpad\d$/.test(c)) return c.slice(6);
  if (CODE_PUNCT[c]) return CODE_PUNCT[c];
  if (e.key === ' ') return 'Space';
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
}

function chordFromEvent(e) {
  if (MOD_KEYS.includes(e.key)) return null;
  const mods = [];
  if (e.ctrlKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  if (e.metaKey) mods.push('Meta');
  return [...mods, normKey(e)].join('+');
}

const PRETTY = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc' };
function prettyChord(ch) {
  if (!ch) return '—';
  return ch.split('+').map(t => (t.length === 1 ? t.toUpperCase() : (PRETTY[t] || t))).join(' + ');
}
const kbdEl = ch => el('span', { class: 'kbd', text: prettyChord(ch) });

// Soft warnings for chords the browser tends to claim for itself.
function advisory(chord) {
  if (/^Alt\+[1-9]$/.test(chord)) return 'Alt+digit switches tabs on Linux browsers.';
  if (['Alt+d', 'Ctrl+l', 'F6'].includes(chord)) return 'the browser uses this to focus the address bar.';
  if (['Alt+f', 'Alt+e'].includes(chord)) return 'this opens the browser menu on Linux.';
  if (['Alt+ArrowLeft', 'Alt+ArrowRight'].includes(chord)) return 'this is back/forward.';
  if (['Ctrl+k', 'Ctrl+e'].includes(chord)) return 'the browser uses this to focus the address bar.';
  return null;
}

/* ── Command registry ── */
// power: false = always on · true = needs power-user mode · 'name' = also needs that sub-feature
const COMMANDS = [
  { id: 'settings.open', label: 'Toggle settings', def: 'Alt+,', core: true, power: false, run: () => toggleSettings() },
  { id: 'edit.toggle', label: 'Toggle layout edit mode (free canvas)', def: 'Alt+.', core: true, power: false,
    run: () => { if (isFree()) setEditing(!isEditing()); } },
  { id: 'hints.toggle', label: 'Link hint mode', def: 'Escape', power: 'hints', run: () => (hintActive ? exitHints(true) : enterHints()) },
  { id: 'search.focus', label: 'Focus the search bar', def: '/', power: true, run: () => focusSearch() },
  { id: 'engine.next', label: 'Next search engine', def: 'Alt+j', power: true, run: () => cycleEngine(1) },
  { id: 'engine.prev', label: 'Previous search engine', def: 'Alt+k', power: true, run: () => cycleEngine(-1) },
  { id: 'help.toggle', label: 'Show keyboard cheat sheet', def: 'Alt+/', power: true, run: () => toggleHelp() }
];

const cmdById = id => COMMANDS.find(c => c.id === id);
function getBind(id) {
  return Object.prototype.hasOwnProperty.call(state.keybinds, id) ? state.keybinds[id] : cmdById(id).def;
}

let chordMap = null;
function getChordMap() {
  if (chordMap) return chordMap;
  const m = new Map();
  COMMANDS.forEach(c => { const ch = getBind(c.id); if (ch) m.set(ch, { kind: 'cmd', cmd: c }); });
  state.engines.forEach(en => { if (en.key) m.set(en.key, { kind: 'engine', engine: en }); });
  return (chordMap = m);
}

function entryEnabled(entry) {
  if (entry.kind === 'engine') return powerOn();
  const p = entry.cmd.power;
  if (!p) return true;
  if (!powerOn()) return false;
  return p === true || !!state.keyboard[p];
}

function entryAllowedNow(entry) {
  const settingsOpen = overlay.classList.contains('open');
  const helpOpen = helpOverlay.classList.contains('open');
  if (entry.kind === 'cmd') {
    const id = entry.cmd.id;
    if (settingsOpen) return id === 'settings.open';
    if (helpOpen) return id === 'help.toggle';
    if (isEditing()) return !!entry.cmd.core;
    return true;
  }
  return !settingsOpen && !helpOpen && !isEditing();
}

function runEntry(entry) {
  if (entry.kind === 'cmd') { entry.cmd.run(); return; }
  setEngine(entry.engine.name);
  focusSearch();
}

function findConflict(chord, self) {
  for (const c of COMMANDS) {
    if (self.type === 'cmd' && self.id === c.id) continue;
    if (getBind(c.id) === chord) return c.label;
  }
  for (const en of state.engines) {
    if (self.type === 'engine' && self.name === en.name) continue;
    if (en.key === chord) return `Switch to ${en.name}`;
  }
  return null;
}

function assignChord(target, chord) {
  if (target.type === 'cmd') {
    if (chord === cmdById(target.id).def) delete state.keybinds[target.id];
    else state.keybinds[target.id] = chord;
  } else {
    const en = engineByName(target.name);
    if (en) en.key = chord;
  }
  chordMap = null;
  saveState();
}

const labelOf = t => (t.type === 'cmd' ? cmdById(t.id).label : `Switch to ${t.name}`);

function focusSearch() {
  if (isEditing()) return;
  exitHints(false);
  searchInput.focus();
}

/* ── Opening links ── */
function openLink(url, mode) {
  if (mode === 'same') { window.location.href = url; return; }
  try {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url, active: mode === 'tab' });
      return;
    }
  } catch (_) {}
  window.open(url, '_blank', 'noopener');
}

/* ── Link hints ── */
const HINT_RESERVED = ['i', '/', '?'];
const HINT_LETTERS = 'asdfjklghqweruopzxcvbnmty'.split('');
const HINT_DIGITS = '1234567890'.split('');
const modePill = $('mode-pill');
let hintActive = false;
let hintKeys = [];

// Custom link keys win; everything else is auto-assigned in link order.
function computeHints() {
  const used = new Set(HINT_RESERVED);
  const res = state.links.map(() => null);
  state.links.forEach((l, i) => {
    const k = (l.key || '').toLowerCase();
    if (/^[a-z0-9]$/.test(k) && !used.has(k)) { used.add(k); res[i] = k; }
  });
  const pool = state.keyboard.hintStyle === 'numbers' ? HINT_DIGITS.concat(HINT_LETTERS) : HINT_LETTERS.concat(HINT_DIGITS);
  let p = 0;
  state.links.forEach((l, i) => {
    if (res[i]) return;
    while (p < pool.length && used.has(pool[p])) p++;
    if (p < pool.length) { res[i] = pool[p]; used.add(pool[p]); p++; }
  });
  return res;
}

function enterHints() {
  if (hintActive || !powerOn() || !state.keyboard.hints || isEditing()) return;
  if (overlay.classList.contains('open') || helpOverlay.classList.contains('open')) return;
  closeSuggestions();
  hintKeys = computeHints();
  const anchors = document.querySelectorAll('#links-container .quick-link');
  anchors.forEach((a, i) => { if (hintKeys[i]) a.append(el('span', { class: 'hint-badge', text: hintKeys[i] })); });
  hintActive = true;
  body.classList.add('hint-mode');
  const linksVisible = !state.hiddenWidgets.links && anchors.length > 0;
  modePill.textContent = linksVisible
    ? 'Link mode · press a key · Shift = new tab · Ctrl = background · / search · Shift+/ help · Esc exit'
    : 'Link mode · no visible links · / search · Esc exit';
  modePill.hidden = false;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function exitHints(refocus) {
  if (!hintActive) return;
  hintActive = false;
  body.classList.remove('hint-mode');
  document.querySelectorAll('.hint-badge').forEach(b => b.remove());
  modePill.hidden = true;
  if (refocus) searchInput.focus();
}

function handleHintKey(e) {
  if (e.altKey || e.metaKey) return false;
  const k = normKey(e);
  if (!e.ctrlKey && !e.shiftKey && (k === '/' || k === 'i' || k === 'Enter')) {
    e.preventDefault(); exitHints(true); return true;
  }
  if (!e.ctrlKey && e.shiftKey && k === '/') { e.preventDefault(); toggleHelp(); return true; }
  if (/^[a-z0-9]$/.test(k)) {
    const idx = hintKeys.indexOf(k);
    if (idx >= 0 && state.links[idx] && !state.hiddenWidgets.links) {
      e.preventDefault();
      const url = state.links[idx].url;
      if (e.ctrlKey) openLink(url, 'bg');                       // stay in link mode
      else if (e.shiftKey) { openLink(url, 'tab'); exitHints(true); }
      else openLink(url, 'same');
      return true;
    }
    if (!e.ctrlKey && !e.shiftKey) { exitHints(true); return false; }   // let the character reach the search bar
  }
  return false;
}

document.addEventListener('pointerdown', e => {
  if (hintActive && !e.target.closest('#links-container')) exitHints(false);
});
searchInput.addEventListener('focus', () => exitHints(false));

/* ── Inline suggestions ── */
const suggestList = $('suggest-list');
let sugItems = [];
let sugIndex = -1;

const sugEnabled = () => powerOn() && !!state.keyboard.suggestions;

function scoreText(q, text) {
  const t = text.toLowerCase();
  if (t.startsWith(q)) return 100 - Math.min(t.length - q.length, 50);
  const i = t.indexOf(q);
  if (i >= 0) return 70 - Math.min(i, 50);
  let j = 0;
  for (const ch of t) { if (ch === q[j]) j++; if (j === q.length) return 20; }
  return 0;
}

function hostOf(u) {
  try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return u; }
}

function buildSuggestions(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return [];
  const out = [];
  state.links
    .map(l => ({ l, s: Math.max(scoreText(q, l.title), scoreText(q, hostOf(l.url))) }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4)
    .forEach(({ l }) => out.push({ kind: 'Link', main: l.title, hint: hostOf(l.url), run: () => openLink(l.url, 'same') }));

  if (!/\s/.test(q)) {
    state.bangs.filter(b => b.trig.toLowerCase().startsWith(q)).slice(0, 3).forEach(b => {
      const takesQuery = b.url.includes('{q}');
      out.push({
        kind: 'Bang', main: `${b.trig} · ${b.label}`, hint: takesQuery ? 'then type a query' : 'opens directly',
        run: () => {
          if (takesQuery) { searchInput.value = b.trig + ' '; searchInput.focus(); onSearchInput(); }
          else openLink(b.url, 'same');
        }
      });
    });
    state.engines.filter(en => en.name.toLowerCase().startsWith(q) && en.name !== state.engine).slice(0, 2).forEach(en => {
      out.push({
        kind: 'Engine', main: `Switch to ${en.name}`, hint: en.key ? prettyChord(en.key) : '',
        run: () => { searchInput.value = ''; setEngine(en.name); onSearchInput(); searchInput.focus(); }
      });
    });
  }
  return out.slice(0, 6);
}

function setSugIndex(i) {
  sugIndex = i;
  Array.from(suggestList.children).forEach((c, j) => c.classList.toggle('active', j === i));
  if (i >= 0) searchInput.setAttribute('aria-activedescendant', 'sug-' + i);
  else searchInput.removeAttribute('aria-activedescendant');
}

function closeSuggestions() {
  sugItems = [];
  sugIndex = -1;
  suggestList.hidden = true;
  suggestList.replaceChildren();
  body.classList.remove('suggest-open');
  searchInput.setAttribute('aria-expanded', 'false');
  searchInput.removeAttribute('aria-activedescendant');
}

function renderSuggestions(items) {
  if (!items.length) { closeSuggestions(); return; }
  sugItems = items;
  sugIndex = -1;
  suggestList.replaceChildren(...items.map((it, i) => el('div', {
    class: 'suggest-item', id: 'sug-' + i, role: 'option',
    onmouseenter: () => setSugIndex(i),
    onclick: () => { closeSuggestions(); it.run(); }
  },
    el('span', { class: 'suggest-kind', text: it.kind }),
    el('span', { class: 'suggest-main', text: it.main }),
    el('span', { class: 'suggest-hint', text: it.hint || '' })
  )));
  suggestList.hidden = false;
  body.classList.add('suggest-open');
  searchInput.setAttribute('aria-expanded', 'true');
}

suggestList.addEventListener('mousedown', e => e.preventDefault());   // keep focus in the input
searchInput.addEventListener('blur', closeSuggestions);
searchInput.addEventListener('keydown', e => {
  if (!sugEnabled() || suggestList.hidden || !sugItems.length) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); setSugIndex((sugIndex + 1) % sugItems.length); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setSugIndex(sugIndex <= 0 ? sugItems.length - 1 : sugIndex - 1); }
  else if (e.key === 'Enter' && sugIndex >= 0) { e.preventDefault(); const it = sugItems[sugIndex]; closeSuggestions(); it.run(); }
});
searchInput.setAttribute('role', 'combobox');
searchInput.setAttribute('aria-controls', 'suggest-list');
searchInput.setAttribute('aria-expanded', 'false');

/* ── Cheat sheet ── */
const helpOverlay = $('help-overlay');

function renderHelp() {
  const sections = [];
  const anywhere = [];
  COMMANDS.forEach(c => {
    const ch = getBind(c.id);
    if (ch && entryEnabled({ kind: 'cmd', cmd: c })) anywhere.push([ch, c.label]);
  });
  state.engines.forEach(en => { if (en.key) anywhere.push([en.key, `Search with ${en.name}`]); });
  sections.push(['Anywhere', anywhere]);

  const bar = [];
  if (state.keyboard.tabCycle) bar.push(['Tab', 'Next search engine'], ['Shift+Tab', 'Previous search engine']);
  if (state.keyboard.suggestions) bar.push(['ArrowDown', 'Move through suggestions'], ['Enter', 'Open the highlighted suggestion']);
  if (bar.length) sections.push(['In the search bar', bar]);

  if (state.keyboard.hints) {
    const keys = computeHints();
    const rows = [
      [getBind('hints.toggle'), 'Enter link mode'],
      ['—', 'press a link’s key to open it'],
      ['Shift', '+ key → new tab'],
      ['Ctrl', '+ key → background tab'],
      ['/', 'or i → back to the search bar'],
      ['Shift+/', 'this cheat sheet']
    ];
    state.links.forEach((l, i) => { if (keys[i]) rows.push([keys[i], l.title]); });
    sections.push(['Link mode', rows]);
  }

  $('help-body').replaceChildren(...sections.map(([title, rows]) => el('div', { class: 'help-section' },
    el('div', { class: 'help-title', text: title }),
    ...rows.map(([ch, text]) => el('div', { class: 'help-row' },
      ch === '—' || ['Shift', 'Ctrl'].includes(ch) ? el('span', { class: 'kbd', text: ch }) : kbdEl(ch),
      el('span', { text }))))));
}

function toggleHelp(force) {
  const open = typeof force === 'boolean' ? force : !helpOverlay.classList.contains('open');
  if (open) { if (!powerOn()) return; renderHelp(); }
  helpOverlay.classList.toggle('open', open);
}
helpOverlay.addEventListener('click', e => { if (e.target === helpOverlay) toggleHelp(false); });

/* ── Shortcut capture (settings) ── */
let capturing = null;
let captureTimer = 0;

function setCaptureStatus(text, kind) {
  const s = $('capture-status');
  s.textContent = text;
  s.dataset.kind = kind || '';
}

function startCapture(target) {
  capturing = target;
  setCaptureStatus(`Press the new shortcut for “${labelOf(target)}” · Esc cancels · Backspace clears`, 'info');
  clearTimeout(captureTimer);
  captureTimer = setTimeout(() => {
    if (capturing) setCaptureStatus('No key has reached the page yet. If you did press something, the browser reserves that shortcut: pick another.', 'warn');
  }, 6000);
  renderKeysTab();
}

function finishCapture(msg, kind) {
  capturing = null;
  clearTimeout(captureTimer);
  setCaptureStatus(msg || '', kind);
  renderKeysTab();
}

/* ── Escape ladder & key dispatcher ── */
const CURATED_FONTS = [
  'Inter', 'Inter Display', 'Inter Variable',
  'JetBrainsMono Nerd Font', 'JetBrainsMono NF', 'JetBrainsMono Nerd Font Mono', 'JetBrainsMono NFM',
  'JetBrainsMonoNL Nerd Font', 'JetBrainsMonoNL NF', 'JetBrains Mono',
  'Fira Code', 'FiraCode Nerd Font', 'Hack', 'Hack Nerd Font',
  'Cascadia Code', 'Cascadia Mono', 'CaskaydiaCove Nerd Font',
  'Iosevka', 'Iosevka Nerd Font', 'Maple Mono', 'Commit Mono',
  'Monaspace Neon', 'Monaspace Argon', 'Monaspace Radon', 'Victor Mono',
  'Source Code Pro', 'IBM Plex Mono', 'IBM Plex Sans', 'IBM Plex Serif',
  'Geist', 'Geist Mono', 'Space Grotesk', 'Space Mono',
  'Roboto', 'Roboto Mono', 'Noto Sans', 'Noto Serif', 'Noto Sans Mono',
  'Adwaita Sans', 'Adwaita Mono', 'Cantarell',
  'Liberation Sans', 'Liberation Mono', 'Liberation Serif',
  'DejaVu Sans', 'DejaVu Sans Mono', 'DejaVu Serif',
  'Ubuntu', 'Ubuntu Mono', 'SF Pro Display', 'SF Pro Text', 'SF Mono',
  'Helvetica Neue', 'Avenir Next', 'Menlo', 'Consolas', 'Segoe UI',
  'Georgia', 'Palatino', 'Baskerville', 'Garamond', 'EB Garamond',
  'Literata', 'Lora', 'Merriweather', 'Playfair Display', 'Instrument Serif',
  'Instrument Sans', 'DM Sans', 'Plus Jakarta Sans', 'Satoshi', 'Manrope',
  'Outfit', 'Syne', 'Bricolage Grotesque'
];

let detectedFonts = null;      // lazily probed installed curated fonts
let scannedAllFonts = false;
let activeFontDropdown = null; // { close }

function getAvailableFonts() {
  if (!detectedFonts) {
    detectedFonts = CURATED_FONTS.filter(name => isFontInstalled(name));
    detectedFonts.sort((a, b) => a.localeCompare(b));
  }
  return detectedFonts;
}

function rankFontMatches(rawQuery, fonts) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return fonts.slice(0, 40);
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const name of fonts) {
    const low = name.toLowerCase();
    let s = 0;
    if (tokens.every(t => low.includes(t))) {
      s = low.startsWith(q) ? 140 : low.includes(q) ? 110 : 85;
      s -= Math.min(20, Math.floor((name.length - q.length) / 3));
    } else if (tokens.length === 1) {
      s = scoreText(q, name);
    }
    if (s > 0) scored.push({ name, s });
  }
  scored.sort((a, b) => b.s - a.s || a.name.localeCompare(b.name));
  return scored.slice(0, 40).map(x => x.name);
}

function closeFontDropdowns() {
  if (activeFontDropdown) {
    activeFontDropdown.close();
    activeFontDropdown = null;
  }
}

function handleEscape() {
  if (activeFontDropdown) { closeFontDropdowns(); return true; }
  if (drag) { endDrag(true); return true; }
  if (helpOverlay.classList.contains('open')) { toggleHelp(false); return true; }
  if (overlay.classList.contains('open')) { closeSettings(); return true; }
  if (isEditing()) { setEditing(false); return true; }
  if (!suggestList.hidden) { closeSuggestions(); return true; }
  if (hintActive) { exitHints(true); return true; }
  if (powerOn() && state.keyboard.hints && getBind('hints.toggle') === 'Escape') { enterHints(); return true; }
  return false;
}

const isEditable = t => !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

function onKeyDown(e) {
  if (e.isComposing) return;

  if (capturing) {
    e.preventDefault(); e.stopPropagation();
    if (MOD_KEYS.includes(e.key)) return;
    if (e.key === 'Escape') { finishCapture('Cancelled.', 'info'); return; }
    if (e.key === 'Backspace' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
      assignChord(capturing, ''); finishCapture('Shortcut cleared.', 'ok'); return;
    }
    const chord = chordFromEvent(e);
    const clash = findConflict(chord, capturing);
    if (clash) { finishCapture(`${prettyChord(chord)} is already used by “${clash}”.`, 'warn'); return; }
    assignChord(capturing, chord);
    const adv = advisory(chord);
    finishCapture(`Saved ${prettyChord(chord)}.` + (adv ? ` Heads up: ${adv}` : ''), adv ? 'warn' : 'ok');
    return;
  }

  if (e.key === 'Escape') {
    if (handleEscape()) e.preventDefault();
    return;
  }

  const chord = chordFromEvent(e);
  if (!chord) return;
  const settingsOpen = overlay.classList.contains('open');
  const helpOpen = helpOverlay.classList.contains('open');

  if (hintActive && !settingsOpen && !helpOpen && !e.repeat && handleHintKey(e)) return;

  const editable = isEditable(e.target);
  const hasMod = e.ctrlKey || e.altKey || e.metaKey;
  const entry = getChordMap().get(chord);
  if (entry && !e.repeat && !(editable && !hasMod) && entryAllowedNow(entry) && entryEnabled(entry)) {
    e.preventDefault();
    runEntry(entry);
    return;
  }

  if (e.target === searchInput && powerOn() && state.keyboard.tabCycle && !settingsOpen &&
      (chord === 'Tab' || chord === 'Shift+Tab')) {
    e.preventDefault();
    cycleEngine(chord === 'Tab' ? 1 : -1);
    return;
  }

  // Type anywhere: a printable key with nothing focused jumps into the search bar.
  if (powerOn() && state.keyboard.typeToSearch && !editable && !hasMod && e.key.length === 1 && e.key !== ' ' &&
      !isEditing() && !settingsOpen && !helpOpen && !hintActive) {
    searchInput.focus();
  }
}
window.addEventListener('keydown', onKeyDown, true);

/* ───────────────────────── Settings overlay ───────────────────────── */

const overlay = $('settings-overlay');
const peekBtn = $('peek-settings-btn');
const resetDefaultsBtn = $('reset-defaults-btn');
let resetConfirmTimer = 0;
let resetArmed = false;
let activeStyleWidget = 'clock';

const WIDGET_STYLE_SLOTS = {
  clock: ['clockText'],
  greeting: ['greetingText'],
  search: ['searchBg', 'searchFg', 'searchHint', 'searchEngine'],
  links: ['linksBg', 'linksFg']
};

function setResetBtnState(id, isDefault) {
  const b = $(id);
  if (!b) return;
  b.disabled = isDefault;
  b.classList.toggle('is-default', isDefault);
}

function slotHasOverride(k) {
  const hasColor = !!(state.customColors && state.customColors[k]);
  const hasOpac = !!(state.customOpacities && isFinite(state.customOpacities[k]) && state.customOpacities[k] < 100);
  const hasBlur = BLUR_KEYS.includes(k) && state.customBlurs && isFinite(state.customBlurs[k]) && state.customBlurs[k] !== DEFAULT_BLURS[k];
  return hasColor || hasOpac || hasBlur;
}

function syncStyleOverrideIndicators() {
  COLOR_KEYS.forEach(k => {
    setResetBtnState(`reset-${k}-btn`, !(state.customColors && state.customColors[k]));
  });
  OPACITY_KEYS.forEach(k => {
    const op = state.customOpacities && isFinite(state.customOpacities[k]) ? state.customOpacities[k] : 100;
    setResetBtnState(`reset-opac-${k}-btn`, op === 100);
  });
  BLUR_KEYS.forEach(k => {
    const b = state.customBlurs && isFinite(state.customBlurs[k]) ? state.customBlurs[k] : DEFAULT_BLURS[k];
    setResetBtnState(`reset-blur-${k}-btn`, b === DEFAULT_BLURS[k]);
  });

  let anyModified = false;
  document.querySelectorAll('.style-pill').forEach(pill => {
    const w = pill.dataset.style;
    const slots = WIDGET_STYLE_SLOTS[w] || [];
    const modified = slots.some(slotHasOverride);
    if (modified) anyModified = true;
    pill.classList.toggle('modified', modified);
  });

  const activeSlots = WIDGET_STYLE_SLOTS[activeStyleWidget] || [];
  const rwBtn = $('reset-widget-style-btn');
  if (rwBtn) rwBtn.disabled = !activeSlots.some(slotHasOverride);
  const raBtn = $('reset-all-colors-btn');
  if (raBtn) raBtn.disabled = !anyModified;
}

function setActiveStyleWidget(w) {
  if (!WIDGET_STYLE_SLOTS[w]) return;
  activeStyleWidget = w;
  document.querySelectorAll('.style-pill').forEach(p => {
    const on = p.dataset.style === w;
    p.classList.toggle('active', on);
    p.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.style-pane').forEach(pane => {
    pane.classList.toggle('active', pane.dataset.stylePane === w);
  });
  syncStyleOverrideIndicators();
}

document.querySelectorAll('.style-pill').forEach(pill => {
  pill.addEventListener('click', () => setActiveStyleWidget(pill.dataset.style));
});

function disarmResetConfirm() {
  if (resetConfirmTimer) { clearTimeout(resetConfirmTimer); resetConfirmTimer = 0; }
  resetArmed = false;
  if (resetDefaultsBtn) {
    resetDefaultsBtn.textContent = 'Reset Defaults';
    resetDefaultsBtn.className = 'btn btn-ghost';
  }
}

function startPeek() {
  if (overlay.classList.contains('open')) overlay.classList.add('peeking');
}
function endPeek() {
  overlay.classList.remove('peeking');
}

function syncSettingsHeader(btn) {
  const active = btn || document.querySelector('.tab-btn.active');
  if (!active) return;
  const titleEl = $('settings-pane-title');
  const subEl = $('settings-pane-sub');
  if (titleEl) titleEl.textContent = active.dataset.title || '';
  if (subEl) subEl.textContent = active.dataset.sub || '';
}

function openSettings() { syncSettingsUI(); syncSettingsHeader(); overlay.classList.add('open'); }
function closeSettings() {
  closeFontDropdowns();
  endPeek();
  disarmResetConfirm();
  overlay.classList.remove('open');
}
function toggleSettings() { if (overlay.classList.contains('open')) closeSettings(); else openSettings(); }

$('settings-trigger').addEventListener('click', openSettings);
$('close-settings-btn').addEventListener('click', closeSettings);
$('header-close-btn').addEventListener('click', closeSettings);
overlay.addEventListener('click', e => { if (e.target === overlay) closeSettings(); });

if (peekBtn) {
  peekBtn.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    startPeek();
  });
  peekBtn.addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startPeek();
    }
  });
  peekBtn.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') endPeek();
  });
  peekBtn.addEventListener('blur', endPeek);
}
window.addEventListener('pointerup', endPeek);
window.addEventListener('pointercancel', endPeek);
window.addEventListener('blur', () => { endPeek(); disarmResetConfirm(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { endPeek(); disarmResetConfirm(); } });

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    disarmResetConfirm();
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(btn.dataset.tab).classList.add('active');
    syncSettingsHeader(btn);
    const content = $('settings-content');
    if (content) content.scrollTop = 0;
  });
});

function bindSlider(id, valId, key, unit = '') {
  const input = $(id);
  input.addEventListener('input', () => {
    state[key] = Number(input.value);
    $(valId).textContent = input.value + unit;
    saveState();
    applyStylesAndLayout();
  });
}
bindSlider('rng-top', 'val-top', 'stackTop', '%');
bindSlider('rng-left', 'val-left', 'stackLeft', '%');
bindSlider('rng-gap', 'val-gap', 'stackGap', 'px');
bindSlider('rng-csize', 'val-csize', 'clockSize', 'rem');
bindSlider('rng-cweight', 'val-cweight', 'clockWeight', '');
bindSlider('rng-gsize', 'val-gsize', 'greetSize', 'rem');
bindSlider('rng-gweight', 'val-gweight', 'greetWeight', '');
bindSlider('rng-swidth', 'val-swidth', 'searchWidth', 'px');
bindSlider('rng-sheight', 'val-sheight', 'searchHeight', 'px');

$('chk-24h').addEventListener('change', e => { state.use24h = e.target.checked; saveState(); updateClock(); });
$('chk-sec').addEventListener('change', e => { state.showSeconds = e.target.checked; saveState(); updateClock(); });
$('inp-name').addEventListener('input', e => { state.userName = e.target.value; saveState(); updateClock(); });
$('inp-search-hint').addEventListener('input', e => { state.searchPlaceholder = e.target.value; saveSoon(); updatePlaceholder(); });
const UI_FONT_OPTIONS = [
  { value: 'system', label: 'System UI (Default)' },
  { value: 'inter', label: 'Inter' },
  { value: 'mono', label: 'Monospace' },
  { value: 'serif', label: 'Serif' },
  { value: 'custom', label: 'Custom…' }
];
const CLOCK_FONT_OPTIONS = [
  { value: 'same', label: 'Same as UI (Default)' },
  { value: 'system', label: 'System UI' },
  { value: 'inter', label: 'Inter' },
  { value: 'mono', label: 'Monospace' },
  { value: 'serif', label: 'Serif' },
  { value: 'custom', label: 'Custom…' }
];

function fontOptionLabel(options, value) {
  const found = options.find(o => o.value === value);
  return found ? found.label.replace(/\s*\(Default\)$/, '') : value;
}

function setupFontPresetPicker(btnId, labelId, listId, options, getCurrent, onPreview, onCommit) {
  const btn = $(btnId);
  const labelEl = $(labelId);
  const list = $(listId);
  if (!btn || !list) return;
  let idx = -1;

  const setActive = next => {
    idx = next;
    Array.from(list.children).forEach((node, i) => {
      node.classList.toggle('active', i === idx);
      if (i === idx && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
    });
    if (idx >= 0 && options[idx]) onPreview(options[idx].value);
  };

  const close = () => {
    if (list.hidden) return;
    list.hidden = true;
    list.replaceChildren();
    idx = -1;
    btn.setAttribute('aria-expanded', 'false');
    if (activeFontDropdown && activeFontDropdown.close === close) activeFontDropdown = null;
    applyFonts();
  };

  const pick = value => {
    onCommit(value);
    if (labelEl) labelEl.textContent = fontOptionLabel(options, value);
    close();
  };

  const open = () => {
    if (activeFontDropdown && activeFontDropdown.close !== close) activeFontDropdown.close();
    const cur = getCurrent();
    idx = Math.max(0, options.findIndex(o => o.value === cur));
    list.replaceChildren(...options.map((opt, i) => {
      const stack = opt.value === 'same'
        ? resolveFontStack(state.uiFont, state.uiFontCustom, FONT_PRESETS.system)
        : opt.value === 'custom'
          ? FONT_PRESETS.system
          : (FONT_PRESETS[opt.value] || FONT_PRESETS.system);
      return el('div', {
        class: 'font-option' + (i === idx ? ' active' : ''),
        role: 'option',
        'aria-selected': opt.value === cur ? 'true' : 'false',
        onmousedown: e => { e.preventDefault(); pick(opt.value); },
        onmouseenter: () => setActive(i)
      },
        el('span', { class: 'font-option-name', style: `font-family:${stack}`, text: opt.label }),
        opt.value !== 'custom'
          ? el('span', { class: 'font-option-sample', style: `font-family:${stack}`, text: 'Aa 12' })
          : ''
      );
    }));
    list.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    activeFontDropdown = { close };
  };

  list.addEventListener('mouseleave', () => applyFonts());
  btn.addEventListener('click', () => { if (list.hidden) open(); else close(); });
  btn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (list.hidden) open();
      else setActive((idx + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) open();
      else setActive(idx <= 0 ? options.length - 1 : idx - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && !list.hidden) {
      e.preventDefault();
      if (idx >= 0 && options[idx]) pick(options[idx].value);
    } else if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  btn.addEventListener('blur', () => {
    setTimeout(close, 120);
  });
}

function setupFontCombobox(inpId, listId, getMode, onPreview, applyCustomName) {
  const inp = $(inpId);
  const list = $(listId);
  if (!inp || !list) return;
  let items = [];
  let idx = -1;

  const setActive = next => {
    idx = next;
    Array.from(list.children).forEach((node, i) => {
      node.classList.toggle('active', i === idx);
      if (i === idx && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
    });
    if (idx >= 0 && items[idx]) onPreview(items[idx]);
  };

  const close = () => {
    if (list.hidden) return;
    list.hidden = true;
    list.replaceChildren();
    items = [];
    idx = -1;
    inp.setAttribute('aria-expanded', 'false');
    if (activeFontDropdown && activeFontDropdown.close === close) activeFontDropdown = null;
    applyFonts();
  };

  const pick = name => {
    inp.value = name;
    applyCustomName(name);
    close();
  };

  const render = () => {
    const fonts = getAvailableFonts();
    items = rankFontMatches(inp.value, fonts);
    idx = -1;
    if (!items.length) {
      list.replaceChildren(el('div', {
        class: 'font-option-empty',
        text: fonts.length ? 'No matching fonts — press Enter to apply custom name.' : 'No common fonts detected — type an exact name.'
      }));
    } else {
      list.replaceChildren(...items.map((name, i) => {
        const opt = el('div', {
          class: 'font-option',
          role: 'option',
          onmousedown: e => { e.preventDefault(); pick(name); },
          onmouseenter: () => setActive(i)
        },
          el('span', { class: 'font-option-name', style: `font-family:"${safeFontName(name)}", system-ui, sans-serif`, text: name }),
          el('span', { class: 'font-option-sample', style: `font-family:"${safeFontName(name)}", system-ui, sans-serif`, text: 'Aa 12' })
        );
        return opt;
      }));
    }
    list.hidden = false;
    inp.setAttribute('aria-expanded', 'true');
    if (activeFontDropdown && activeFontDropdown.close !== close) activeFontDropdown.close();
    activeFontDropdown = { close };
  };

  list.addEventListener('mouseleave', () => applyFonts());
  inp.addEventListener('focus', () => { if (getMode() === 'custom') render(); });
  inp.addEventListener('input', e => {
    applyCustomName(e.target.value);
    render();
  });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (list.hidden) render();
      else if (items.length) setActive((idx + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) setActive(idx <= 0 ? items.length - 1 : idx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!list.hidden && idx >= 0 && items[idx]) pick(items[idx]);
      else { applyCustomName(inp.value); close(); }
    } else if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  });
  inp.addEventListener('blur', () => {
    setTimeout(close, 120);
  });
}

setupFontCombobox(
  'inp-ui-font',
  'ui-font-list',
  () => state.uiFont,
  name => previewFonts('custom', name, state.clockFont, state.clockFontCustom),
  val => { state.uiFontCustom = val; saveSoon(); applyFonts(); }
);
setupFontCombobox(
  'inp-clock-font',
  'clock-font-list',
  () => state.clockFont,
  name => previewFonts(state.uiFont, state.uiFontCustom, 'custom', name),
  val => { state.clockFontCustom = val; saveSoon(); applyFonts(); }
);

const scanFontsBtn = $('scan-fonts-btn');
const fontsScanStatus = $('fonts-scan-status');
if (scanFontsBtn && typeof window.queryLocalFonts === 'function') {
  scanFontsBtn.hidden = false;
  scanFontsBtn.addEventListener('click', async () => {
    scanFontsBtn.disabled = true;
    fontsScanStatus.dataset.kind = '';
    fontsScanStatus.textContent = 'Scanning installed system fonts…';
    try {
      const list = await window.queryLocalFonts();
      const merged = new Set(getAvailableFonts());
      for (const f of list) {
        if (f && f.family) merged.add(f.family);
      }
      detectedFonts = Array.from(merged).sort((a, b) => a.localeCompare(b));
      scannedAllFonts = true;
      fontsScanStatus.dataset.kind = 'ok';
      fontsScanStatus.textContent = `Loaded ${detectedFonts.length} system font families.`;
    } catch (_) {
      fontsScanStatus.dataset.kind = 'warn';
      fontsScanStatus.textContent = 'System font scan blocked by browser — showing detected common fonts. You can still type any exact family name.';
    } finally {
      scanFontsBtn.disabled = false;
    }
  });
}

setupFontPresetPicker(
  'sel-ui-font',
  'sel-ui-font-label',
  'ui-preset-list',
  UI_FONT_OPTIONS,
  () => state.uiFont,
  val => {
    if (val === 'custom') previewFonts('custom', state.uiFontCustom, state.clockFont, state.clockFontCustom);
    else previewFonts(val, state.uiFontCustom, state.clockFont, state.clockFontCustom);
  },
  val => {
    state.uiFont = val;
    $('ui-font-custom-row').hidden = val !== 'custom';
    saveState();
    applyFonts();
    if (val === 'custom') setTimeout(() => $('inp-ui-font').focus(), 0);
  }
);
setupFontPresetPicker(
  'sel-clock-font',
  'sel-clock-font-label',
  'clock-preset-list',
  CLOCK_FONT_OPTIONS,
  () => state.clockFont,
  val => {
    if (val === 'custom') previewFonts(state.uiFont, state.uiFontCustom, 'custom', state.clockFontCustom);
    else previewFonts(state.uiFont, state.uiFontCustom, val, state.clockFontCustom);
  },
  val => {
    state.clockFont = val;
    $('clock-font-custom-row').hidden = val !== 'custom';
    saveState();
    applyFonts();
    if (val === 'custom') setTimeout(() => $('inp-clock-font').focus(), 0);
  }
);
function syncThemeSourceOptions() {
  const sel = $('sel-theme-mode');
  if (!sel) return;
  const dt = window.__CLOVER_DESKTOP_THEME__;
  const hasDesktop = !!(dt && typeof dt === 'object' && (
    desktopThemeTokens(dt) ||
    (dt.preset && PRESETS[dt.preset]) ||
    (typeof dt.seed === 'string' && parseHexColor(dt.seed))
  ));
  const optDesktop = sel.querySelector('option[value="desktop"]');
  if (optDesktop) {
    const src = dt && typeof dt.source === 'string' ? dt.source.trim() : '';
    optDesktop.textContent = src ? `Desktop Sync (${src})` : 'Desktop Sync';
    // Only hide when absent and not currently selected, so imported presets never display a blank <select>.
    optDesktop.hidden = !hasDesktop && state.themeMode !== 'desktop';
  }
}

$('sel-theme-mode').addEventListener('change', e => { state.themeMode = e.target.value; saveState(); applyPalette(); syncSettingsUI(); });
function flashInvalidHex(inp) {
  if (!inp) return;
  inp.classList.remove('hex-invalid');
  void inp.offsetWidth;
  inp.classList.add('hex-invalid');
  clearTimeout(inp._hexFlashTimer);
  inp._hexFlashTimer = setTimeout(() => inp.classList.remove('hex-invalid'), 580);
}

const seedInp = $('inp-seed');
seedInp.addEventListener('input', e => {
  const raw = e.target.value.trim();
  if (!raw) {
    state.customSeed = '';
    saveSoon();
    applyPalette();
    return;
  }
  const hex = parseHexColor(raw);
  if (hex) {
    state.customSeed = hex;
    saveSoon();
    applyPalette();
  }
});
seedInp.addEventListener('blur', () => {
  const raw = seedInp.value.trim();
  if (!raw) {
    seedInp.value = '';
    return;
  }
  const hex = parseHexColor(raw);
  if (!hex) {
    seedInp.value = state.customSeed;
    flashInvalidHex(seedInp);
  } else {
    seedInp.value = hex;
  }
});

COLOR_KEYS.forEach(k => {
  const inp = $(`inp-${k}`);
  const picker = $(`picker-${k}`);
  const resetBtn = $(`reset-${k}-btn`);

  if (picker && inp) {
    picker.addEventListener('input', e => {
      const hex = e.target.value.toLowerCase();
      state.customColors[k] = hex;
      inp.value = hex;
      saveSoon();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });

    inp.addEventListener('input', e => {
      const val = e.target.value.trim();
      if (!val) {
        state.customColors[k] = '';
        saveSoon();
        applyCustomColors();
        picker.value = getThemeColorForSlot(k);
        syncStyleOverrideIndicators();
        return;
      }
      const hex = parseHexColor(val);
      if (hex) {
        state.customColors[k] = hex;
        picker.value = hex;
        saveSoon();
        applyCustomColors();
        syncStyleOverrideIndicators();
      }
    });

    inp.addEventListener('blur', () => {
      const raw = inp.value.trim();
      if (raw && !parseHexColor(raw)) {
        flashInvalidHex(inp);
      }
      inp.value = (state.customColors && state.customColors[k]) || '';
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.customColors[k] = '';
      if (inp) inp.value = '';
      if (picker) picker.value = getThemeColorForSlot(k);
      saveState();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });
  }
});

OPACITY_KEYS.forEach(k => {
  const rng = $(`rng-opac-${k}`);
  const valEl = $(`val-opac-${k}`);
  const resetBtn = $(`reset-opac-${k}-btn`);

  if (rng && valEl) {
    rng.addEventListener('input', e => {
      const v = Number(e.target.value);
      state.customOpacities[k] = v;
      valEl.textContent = v + '%';
      saveSoon();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.customOpacities[k] = 100;
      if (rng) rng.value = 100;
      if (valEl) valEl.textContent = '100%';
      saveState();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });
  }
});

BLUR_KEYS.forEach(k => {
  const rng = $(`rng-blur-${k}`);
  const valEl = $(`val-blur-${k}`);
  const resetBtn = $(`reset-blur-${k}-btn`);

  if (rng && valEl) {
    rng.addEventListener('input', e => {
      const v = Number(e.target.value);
      state.customBlurs[k] = v;
      valEl.textContent = v + 'px';
      saveSoon();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.customBlurs[k] = DEFAULT_BLURS[k];
      if (rng) rng.value = DEFAULT_BLURS[k];
      if (valEl) valEl.textContent = DEFAULT_BLURS[k] + 'px';
      saveState();
      applyCustomColors();
      syncStyleOverrideIndicators();
    });
  }
});

const resetWidgetStyleBtn = $('reset-widget-style-btn');
if (resetWidgetStyleBtn) {
  resetWidgetStyleBtn.addEventListener('click', () => {
    const slots = WIDGET_STYLE_SLOTS[activeStyleWidget] || [];
    slots.forEach(k => {
      state.customColors[k] = '';
      state.customOpacities[k] = 100;
      if (BLUR_KEYS.includes(k)) state.customBlurs[k] = DEFAULT_BLURS[k];
    });
    saveState();
    applyCustomColors();
    syncSettingsUI();
  });
}

const resetAllColorsBtn = $('reset-all-colors-btn');
if (resetAllColorsBtn) {
  resetAllColorsBtn.addEventListener('click', () => {
    COLOR_KEYS.forEach(k => { state.customColors[k] = ''; });
    OPACITY_KEYS.forEach(k => { state.customOpacities[k] = 100; });
    BLUR_KEYS.forEach(k => { state.customBlurs[k] = DEFAULT_BLURS[k]; });
    saveState();
    applyCustomColors();
    syncSettingsUI();
  });
}

// Layout mode buttons
$('mode-stack-btn').addEventListener('click', () => {
  setEditing(false);
  state.layoutMode = 'stack';
  saveState(); applyStylesAndLayout(); syncSettingsUI();
});
$('mode-free-btn').addEventListener('click', () => {
  if (!state.freeSeeded) {   // first time: start from where the widgets are right now
    Object.assign(state.freeCoords, measureStackCenters());
    state.freeSeeded = true;
  }
  state.layoutMode = 'free';
  saveState(); applyStylesAndLayout();
  closeSettings();
  setEditing(true);
});

// Edit-mode controls
$('edit-trigger').addEventListener('click', () => setEditing(true));
$('edit-pos-btn').addEventListener('click', () => { closeSettings(); setEditing(true); });
$('reset-pos-btn').addEventListener('click', resetAllPos);
$('reset-all-btn').addEventListener('click', resetAllPos);
$('reset-sel-btn').addEventListener('click', () => { if (selectedKey) resetWidgetPos(selectedKey); });
$('done-drag-btn').addEventListener('click', () => setEditing(false));

function syncSettingsUI() {
  $('rng-top').value = state.stackTop;
  $('val-top').textContent = state.stackTop + '%';
  $('rng-left').value = state.stackLeft;
  $('val-left').textContent = state.stackLeft + '%';
  $('rng-gap').value = state.stackGap;
  $('val-gap').textContent = state.stackGap + 'px';
  $('rng-csize').value = state.clockSize;
  $('val-csize').textContent = state.clockSize + 'rem';
  $('rng-cweight').value = state.clockWeight;
  $('val-cweight').textContent = state.clockWeight;
  $('rng-gsize').value = state.greetSize;
  $('val-gsize').textContent = state.greetSize + 'rem';
  $('rng-gweight').value = state.greetWeight;
  $('val-gweight').textContent = state.greetWeight;
  $('rng-swidth').value = state.searchWidth;
  $('val-swidth').textContent = state.searchWidth + 'px';
  $('rng-sheight').value = state.searchHeight;
  $('val-sheight').textContent = state.searchHeight + 'px';
  $('chk-24h').checked = state.use24h;
  $('chk-sec').checked = state.showSeconds;
  $('inp-name').value = state.userName;
  $('inp-search-hint').value = state.searchPlaceholder || '';
  $('sel-ui-font-label').textContent = fontOptionLabel(UI_FONT_OPTIONS, state.uiFont);
  $('ui-font-custom-row').hidden = state.uiFont !== 'custom';
  $('inp-ui-font').value = state.uiFontCustom || '';
  $('sel-clock-font-label').textContent = fontOptionLabel(CLOCK_FONT_OPTIONS, state.clockFont);
  $('clock-font-custom-row').hidden = state.clockFont !== 'custom';
  $('inp-clock-font').value = state.clockFontCustom || '';
  setFontStatus('ui-font-status', state.uiFont, state.uiFontCustom);
  setFontStatus('clock-font-status', state.clockFont, state.clockFontCustom);
  syncThemeSourceOptions();
  $('sel-theme-mode').value = state.themeMode;
  $('inp-seed').value = state.customSeed;

  COLOR_KEYS.forEach(k => {
    const val = (state.customColors && state.customColors[k]) || '';
    const inp = $(`inp-${k}`);
    const picker = $(`picker-${k}`);
    if (inp) inp.value = val;
    if (picker) picker.value = val || getThemeColorForSlot(k);

    const op = state.customOpacities && isFinite(state.customOpacities[k]) ? state.customOpacities[k] : 100;
    const rng = $(`rng-opac-${k}`);
    const valEl = $(`val-opac-${k}`);
    if (rng) rng.value = op;
    if (valEl) valEl.textContent = op + '%';
  });
  BLUR_KEYS.forEach(k => {
    const b = state.customBlurs && isFinite(state.customBlurs[k]) ? state.customBlurs[k] : DEFAULT_BLURS[k];
    const rng = $(`rng-blur-${k}`);
    const valEl = $(`val-blur-${k}`);
    if (rng) rng.value = b;
    if (valEl) valEl.textContent = b + 'px';
  });

  const free = isFree();
  $('mode-stack-btn').className = 'btn' + (free ? ' btn-ghost' : '');
  $('mode-free-btn').className = 'btn' + (free ? '' : ' btn-ghost');
  $('stack-controls').hidden = free;
  $('free-controls').hidden = !free;

  const mkBtn = (label, onclick) => el('button', { class: 'btn btn-ghost', text: label, onclick });
  const refreshLayout = () => { saveState(); applyStylesAndLayout(); syncSettingsUI(); };

  // Widget order / visibility
  const wList = $('widget-order-list');
  wList.replaceChildren();
  state.widgetOrder.forEach((wKey, idx) => {
    const swap = j => {
      [state.widgetOrder[j], state.widgetOrder[idx]] = [state.widgetOrder[idx], state.widgetOrder[j]];
      applyOrder();
      refreshLayout();
    };
    wList.append(el('div', { class: 'list-item' },
      el('span', { style: 'text-transform:capitalize', text: wKey }),
      el('div', { style: 'display:flex;gap:6px;' },
        mkBtn(state.hiddenWidgets[wKey] ? 'Hidden' : 'Visible', () => {
          state.hiddenWidgets[wKey] = !state.hiddenWidgets[wKey];
          refreshLayout();
        }),
        mkBtn('↑', () => { if (idx > 0) swap(idx - 1); }),
        mkBtn('↓', () => { if (idx < state.widgetOrder.length - 1) swap(idx + 1); })
      )
    ));
  });

  // Bangs
  const bList = $('bangs-list');
  bList.replaceChildren();
  state.bangs.forEach((b, idx) => {
    bList.append(el('div', { class: 'list-item' },
      el('span', {},
        el('strong', { style: 'color:var(--accent)', text: b.trig }),
        document.createTextNode(` · ${b.label} `),
        el('span', { style: 'opacity:0.5;font-size:0.72rem', text: b.url })
      ),
      mkBtn('Remove', () => { state.bangs.splice(idx, 1); saveState(); syncSettingsUI(); })
    ));
  });

  // Quick links (with inline hint-key input when Power-user Link Hints are enabled)
  const lList = $('links-edit-list');
  lList.replaceChildren();
  const showHintKeys = powerOn() && !!state.keyboard.hints;
  const hintNote = $('links-hint-note');
  if (hintNote) hintNote.hidden = !showHintKeys;
  const autoHints = showHintKeys ? computeHints() : [];
  state.links.forEach((l, idx) => {
    const swapLink = j => {
      [state.links[j], state.links[idx]] = [state.links[idx], state.links[j]];
      saveState();
      renderLinks();
      syncSettingsUI();
    };
    const controls = el('div', { style: 'display:flex;gap:5px;align-items:center;' });
    if (showHintKeys) {
      const hInp = el('input', {
        type: 'text',
        maxlength: '1',
        class: 'link-hint-inline',
        placeholder: autoHints[idx] || '–',
        title: `Hint key for ${l.title} (blank = auto)`,
        'aria-label': `Hint key for ${l.title}`
      });
      hInp.value = l.key || '';
      hInp.addEventListener('input', () => { hInp.classList.remove('bad'); hInp.title = `Hint key for ${l.title} (blank = auto)`; });
      hInp.addEventListener('change', () => {
        const v = hInp.value.trim().toLowerCase();
        if (v === '') { delete l.key; saveState(); syncSettingsUI(); return; }
        if (!/^[a-z0-9]$/.test(v) || HINT_RESERVED.includes(v)) {
          hInp.classList.add('bad');
          hInp.title = 'Use a single letter or digit (i, / and ? are reserved)';
          flashInvalidHex(hInp);
          return;
        }
        const clash = state.links.findIndex((o, j) => j !== idx && (o.key || '').toLowerCase() === v);
        if (clash >= 0) {
          hInp.classList.add('bad');
          hInp.title = `Already used by “${state.links[clash].title}”`;
          flashInvalidHex(hInp);
          return;
        }
        l.key = v;
        saveState();
        syncSettingsUI();
      });
      controls.append(hInp);
    }
    const upBtn = el('button', { class: 'btn btn-ghost btn-sm', text: '↑', title: 'Move up', onclick: () => { if (idx > 0) swapLink(idx - 1); } });
    const downBtn = el('button', { class: 'btn btn-ghost btn-sm', text: '↓', title: 'Move down', onclick: () => { if (idx < state.links.length - 1) swapLink(idx + 1); } });
    upBtn.disabled = idx === 0;
    downBtn.disabled = idx === state.links.length - 1;
    controls.append(upBtn, downBtn, mkBtn('Remove', () => { state.links.splice(idx, 1); saveState(); renderLinks(); syncSettingsUI(); }));
    lList.append(el('div', { class: 'list-item' },
      el('span', { class: 'li-main' },
        el('strong', { text: l.title }),
        document.createTextNode(' · '),
        el('span', { style: 'opacity:0.6', text: l.url })
      ),
      controls
    ));
  });

  syncStyleOverrideIndicators();
  renderKeysTab();
  syncBackgroundTabUI();
}

$('add-bang-btn').addEventListener('click', () => {
  const trig = $('new-bang-trig').value.trim();
  const label = $('new-bang-label').value.trim();
  const url = $('new-bang-url').value.trim();
  if (!trig || !url) return;
  state.bangs.push({ trig, label: label || trig, url });
  $('new-bang-trig').value = '';
  $('new-bang-label').value = '';
  $('new-bang-url').value = '';
  saveState(); syncSettingsUI();
});

$('add-link-btn').addEventListener('click', () => {
  const title = $('new-link-title').value.trim();
  const url = $('new-link-url').value.trim();
  if (!title || !url) return;
  state.links.push({ title, url: /^https?:\/\//i.test(url) ? url : 'https://' + url });
  $('new-link-title').value = '';
  $('new-link-url').value = '';
  saveState(); renderLinks(); syncSettingsUI();
});

function resetMediaRuntimeState() {
  ++bgLoadToken;
  stopVideoSampleLoop();
  unloadVideoEl(bgVideoEl);
  clearCorsProbeVideo();
  bgImageEl.removeAttribute('src');
  bgClearObjectUrl();
  bgMeta = null;
  bgSample = null;
  bgAnalysisState = { status: 'none' };
  bgActiveSrc = '';
  bgActiveKind = 'image';
}

resetDefaultsBtn.addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    resetDefaultsBtn.textContent = 'Confirm Reset?';
    resetDefaultsBtn.className = 'btn btn-danger';
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(disarmResetConfirm, 4000);
    return;
  }
  disarmResetConfirm();
  clearTimeout(saveTimer);
  setEditing(false);
  localStorage.removeItem(STATE_KEY);
  localStorage.removeItem(LEGACY_STATE_KEY);
  state = normalizeState(structuredClone(DEFAULT_STATE));
  chordMap = null; closeSuggestions(); exitHints(false);
  resetMediaRuntimeState();
  bgStoreClear().catch(() => {});
  applyOrder(); applyStylesAndLayout(); renderLinks(); syncSettingsUI();
});

/* ───────────────────────── Keyboard tab (settings) ───────────────────────── */

const mkBtn = (label, onclick) => el('button', { class: 'btn btn-ghost', text: label, onclick });

function renderKeysTab() {
  const k = state.keyboard;
  $('chk-power').checked = k.enabled;
  $('chk-tabcycle').checked = k.tabCycle;
  $('chk-hints').checked = k.hints;
  $('chk-suggest').checked = k.suggestions;
  $('chk-typesearch').checked = k.typeToSearch;
  $('sel-hintstyle').value = k.hintStyle;
  $('power-subs').classList.toggle('dim', !k.enabled);

  // Engines
  const eList = $('engines-list');
  eList.replaceChildren();
  state.engines.forEach((en, idx) => {
    const isCurrent = en.name === state.engine;
    const isCap = capturing && capturing.type === 'engine' && capturing.name === en.name;
    eList.append(el('div', { class: 'list-item' + (isCap ? ' capturing' : '') },
      el('span', { class: 'li-main' },
        el('strong', { style: isCurrent ? 'color:var(--accent)' : '', text: en.name }),
        isCurrent ? el('span', { class: 'tag', text: 'current' }) : '',
        el('span', { style: 'opacity:0.45;font-size:0.72rem;margin-left:8px', text: hostOf(en.url) })),
      el('div', { style: 'display:flex;gap:6px;align-items:center' },
        kbdEl(en.key),
        mkBtn(isCap ? 'Press keys…' : 'Set', () => startCapture({ type: 'engine', name: en.name })),
        mkBtn('Use', () => setEngine(en.name)),
        mkBtn('Remove', () => {
          if (state.engines.length < 2) return;
          state.engines.splice(idx, 1);
          if (state.engine === en.name) state.engine = state.engines[0].name;
          chordMap = null; saveState(); applyStylesAndLayout(); renderKeysTab();
        }))));
  });

  // Shortcuts
  const kList = $('keybinds-list');
  kList.replaceChildren();
  COMMANDS.forEach(c => {
    const isCap = capturing && capturing.type === 'cmd' && capturing.id === c.id;
    kList.append(el('div', { class: 'list-item' + (isCap ? ' capturing' : '') },
      el('span', { class: 'li-main' }, document.createTextNode(c.label), c.core ? el('span', { class: 'tag', text: 'always on' }) : ''),
      el('div', { style: 'display:flex;gap:6px;align-items:center' },
        kbdEl(getBind(c.id)),
        mkBtn(isCap ? 'Press keys…' : 'Set', () => startCapture({ type: 'cmd', id: c.id })),
        mkBtn('Reset', () => { delete state.keybinds[c.id]; chordMap = null; saveState(); renderKeysTab(); }),
        mkBtn('Clear', () => { state.keybinds[c.id] = ''; chordMap = null; saveState(); renderKeysTab(); }))));
  });
}

[['chk-power', 'enabled'], ['chk-tabcycle', 'tabCycle'], ['chk-hints', 'hints'],
 ['chk-suggest', 'suggestions'], ['chk-typesearch', 'typeToSearch']].forEach(([id, key]) => {
  $(id).addEventListener('change', e => {
    state.keyboard[key] = e.target.checked;
    saveState();
    if (!powerOn() || !state.keyboard.suggestions) closeSuggestions();
    if (!powerOn() || !state.keyboard.hints) exitHints(false);
    $('power-subs').classList.toggle('dim', !state.keyboard.enabled);
    if (key === 'enabled' || key === 'hints') syncSettingsUI();
  });
});
$('sel-hintstyle').addEventListener('change', e => {
  state.keyboard.hintStyle = e.target.value;
  saveState(); syncSettingsUI();
});

$('add-eng-btn').addEventListener('click', () => {
  const name = $('new-eng-name').value.trim();
  let url = $('new-eng-url').value.trim();
  const status = $('engine-status');
  if (!name || !url) { status.textContent = 'Give the engine a name and a URL.'; return; }
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  if (!url.includes('{q}')) { status.textContent = 'The URL needs {q} where the search terms go, e.g. https://example.com/search?q={q}'; return; }
  if (engineByName(name)) { status.textContent = 'An engine with that name already exists.'; return; }
  state.engines.push({ name, url, key: '' });
  $('new-eng-name').value = ''; $('new-eng-url').value = ''; status.textContent = '';
  saveState(); renderKeysTab();
});

$('reset-keys-btn').addEventListener('click', () => {
  state.keybinds = {};
  state.engines.forEach(en => {
    const def = DEFAULT_STATE.engines.find(d => d.name === en.name);
    en.key = def ? def.key : '';
  });
  chordMap = null; saveState(); setCaptureStatus('Shortcuts reset to defaults.', 'ok'); renderKeysTab();
});

/* ── Zero-dependency uncompressed ZIP (STORE) writer/reader ── */

const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32Update(crc, bytes) {
  let c = crc >>> 0;
  for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return c >>> 0;
}

async function crc32Blob(blob) {
  const chunk = 4 * 1024 * 1024;
  let crc = 0xFFFFFFFF;
  for (let off = 0; off < blob.size; off += chunk) {
    const buf = await blob.slice(off, Math.min(blob.size, off + chunk)).arrayBuffer();
    crc = crc32Update(crc, new Uint8Array(buf));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

async function buildStoreZip(entries) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const blob = entry.blob instanceof Blob ? entry.blob : new Blob([entry.data]);
    const size = blob.size;
    if (size > 0xFFFFFFFF) throw new Error('Entry exceeds 4 GB ZIP limit');
    const crc = await crc32Blob(blob);

    // Local file header (30 bytes + name)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);          // version needed
    lv.setUint16(6, 0x0800, true);      // UTF-8 filename flag
    lv.setUint16(8, 0, true);           // method 0 = STORE
    lv.setUint16(10, 0, true);          // mod time
    lv.setUint16(12, 0x0021, true);     // mod date (1980-01-01)
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lfh.set(nameBytes, 30);

    parts.push(lfh, blob);

    // Central directory header (46 bytes + name)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);          // version made by
    cv.setUint16(6, 20, true);          // version needed
    cv.setUint16(8, 0x0800, true);      // UTF-8 filename flag
    cv.setUint16(10, 0, true);          // method 0 = STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x0021, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);          // extra len
    cv.setUint16(32, 0, true);          // comment len
    cv.setUint16(34, 0, true);          // disk start
    cv.setUint16(36, 0, true);          // internal attr
    cv.setUint32(38, 0, true);          // external attr
    cv.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);
    central.push(cdh);

    offset += lfh.length + size;
  }

  let cdSize = 0;
  for (const c of central) { parts.push(c); cdSize += c.length; }

  // End of central directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  parts.push(eocd);

  return new Blob(parts, { type: 'application/zip' });
}

async function readStoreZip(file) {
  if (file.size < 22) throw new Error('File is too small to be a valid ZIP archive.');
  const tailLen = Math.min(file.size, 65557);
  const tail = new Uint8Array(await file.slice(file.size - tailLen, file.size).arrayBuffer());
  const tv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

  let eocdPos = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tv.getUint32(i, true) === 0x06054b50) {
      const commentLen = tv.getUint16(i + 20, true);
      if (i + 22 + commentLen === tail.length) { eocdPos = i; break; }
    }
  }
  if (eocdPos < 0) throw new Error('Missing ZIP directory.');

  const totalEntries = tv.getUint16(eocdPos + 10, true);
  const cdSize = tv.getUint32(eocdPos + 12, true);
  const cdOffset = tv.getUint32(eocdPos + 16, true);
  if (cdOffset + cdSize > file.size) throw new Error('Corrupt ZIP directory offset.');

  const cd = new Uint8Array(await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer());
  const cv = new DataView(cd.buffer, cd.byteOffset, cd.byteLength);
  const dec = new TextDecoder();
  const map = new Map();

  let p = 0;
  for (let i = 0; i < totalEntries; i++) {
    if (p + 46 > cd.length || cv.getUint32(p, true) !== 0x02014b50) throw new Error('Corrupt ZIP entry header.');
    const method = cv.getUint16(p + 10, true);
    const crc = cv.getUint32(p + 16, true);
    const compSize = cv.getUint32(p + 20, true);
    const uncompSize = cv.getUint32(p + 24, true);
    const nameLen = cv.getUint16(p + 28, true);
    const extraLen = cv.getUint16(p + 30, true);
    const commentLen = cv.getUint16(p + 32, true);
    const lfhOffset = cv.getUint32(p + 42, true);
    const rawName = dec.decode(cd.subarray(p + 46, p + 46 + nameLen)).replace(/^\.\//, '');
    p += 46 + nameLen + extraLen + commentLen;

    if (method !== 0) throw new Error('Compressed ZIP bundles aren’t supported — use Export bundle (.zip).');
    if (compSize !== uncompSize) throw new Error('Corrupt ZIP entry size.');
    if (lfhOffset + 30 > file.size) throw new Error('Corrupt local file header.');

    const lfh = new DataView(await file.slice(lfhOffset, lfhOffset + 30).arrayBuffer());
    if (lfh.getUint32(0, true) !== 0x04034b50) throw new Error('Invalid local file header.');
    const dataOff = lfhOffset + 30 + lfh.getUint16(26, true) + lfh.getUint16(28, true);
    if (dataOff + compSize > file.size) throw new Error('Truncated ZIP entry data.');

    const blob = file.slice(dataOff, dataOff + compSize);
    map.set(rawName, { name: rawName, blob, crc, size: compSize });
  }
  return map;
}

const MIME_TO_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/svg+xml': 'svg', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm',
  'video/ogg': 'ogv', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v'
};

function mediaExtForRecord(rec) {
  if (rec && rec.blob && MIME_TO_EXT[rec.blob.type]) return MIME_TO_EXT[rec.blob.type];
  const m = ((rec && rec.name) || '').match(/\.([a-z0-9]{2,5})$/i);
  return m ? m[1].toLowerCase() : 'bin';
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ── Browser Toolbar Theme Export ── */
function buildBrowserThemeColors(tokens) {
  const base = cssColorToRgb(tokens.base, [16, 16, 16]);
  const surface = cssColorToRgba(tokens.surface, '#1c1c1c', 0.76);
  const hover = cssColorToRgba(tokens.hover, '#2a2a2a', 0.88);
  const textPrimary = cssColorToRgb(tokens.textPrimary, [235, 235, 235]);
  const textSecondary = cssColorToRgb(tokens.textSecondary, [142, 142, 142]);
  const accent = cssColorToRgb(tokens.accent, [255, 255, 255]);
  const isLight = tokens.tone ? tokens.tone === 'light' : relLuminance(base) >= 0.5;

  const surfaceSolid = mixRgb(base, surface.rgb, surface.a);
  const hoverSolid = mixRgb(base, hover.rgb, hover.a);
  const frameInactive = isLight
    ? mixRgb(base, [205, 201, 194], 0.22)
    : mixRgb(base, [0, 0, 0], 0.18);
  const frameIncognito = isLight
    ? mixRgb(base, [24, 24, 24], 0.72)
    : mixRgb(mixRgb(base, accent, 0.22), [0, 0, 0], 0.42);
  const frameIncognitoInactive = isLight
    ? mixRgb(base, [24, 24, 24], 0.62)
    : mixRgb(mixRgb(base, accent, 0.16), [0, 0, 0], 0.50);
  const omniboxBg = isLight
    ? hoverSolid
    : mixRgb(surfaceSolid, hoverSolid, 0.78);
  const incognitoText = relLuminance(frameIncognito) >= 0.4 ? [20, 20, 20] : [236, 236, 236];
  const incognitoTextIdle = relLuminance(frameIncognitoInactive) >= 0.4 ? [52, 52, 52] : [192, 192, 192];

  return {
    frame: base,
    frame_inactive: frameInactive,
    frame_incognito: frameIncognito,
    frame_incognito_inactive: frameIncognitoInactive,
    background_tab: base,
    background_tab_inactive: frameInactive,
    background_tab_incognito: frameIncognito,
    background_tab_incognito_inactive: frameIncognitoInactive,
    toolbar: surfaceSolid,
    tab_text: textPrimary,
    tab_background_text: textSecondary,
    tab_background_text_inactive: mixRgb(textSecondary, frameInactive, 0.28),
    tab_background_text_incognito: incognitoText,
    tab_background_text_incognito_inactive: incognitoTextIdle,
    bookmark_text: textSecondary,
    toolbar_button_icon: mixRgb(textSecondary, textPrimary, 0.35),
    omnibox_background: omniboxBg,
    omnibox_text: textPrimary,
    ntp_background: base,
    ntp_text: textPrimary,
    ntp_link: accent
  };
}

function buildBrowserThemeManifest(tokens, name = 'Clover NTP — Browser Theme', description = 'Generated from your active Clover NTP palette. Extract over your existing theme folder and reload in Extensions.') {
  const colors = buildBrowserThemeColors(tokens);
  const sorted = {};
  for (const k of Object.keys(colors).sort()) sorted[k] = colors[k];
  const enc = new TextEncoder();
  const stamp = ((crc32Update(0xFFFFFFFF, enc.encode(JSON.stringify(sorted))) ^ 0xFFFFFFFF) >>> 0) & 0xFFFF;
  return {
    manifest_version: 3,
    name,
    version: `1.2.${stamp}`,
    description,
    theme: { colors }
  };
}

function getActiveThemeTokens() {
  const rootStyle = document.documentElement.style;
  return {
    base: rootStyle.getPropertyValue('--bg-base'),
    surface: rootStyle.getPropertyValue('--bg-surface'),
    hover: rootStyle.getPropertyValue('--bg-surface-hover'),
    modal: rootStyle.getPropertyValue('--bg-modal'),
    textPrimary: rootStyle.getPropertyValue('--text-primary'),
    textSecondary: rootStyle.getPropertyValue('--text-secondary'),
    accent: rootStyle.getPropertyValue('--accent'),
    onAccent: rootStyle.getPropertyValue('--on-accent'),
    tone: document.documentElement.dataset.tone || ''
  };
}

$('export-theme-btn').addEventListener('click', async () => {
  const status = $('theme-export-status');
  const btn = $('export-theme-btn');
  btn.disabled = true;
  try {
    const manifest = buildBrowserThemeManifest(getActiveThemeTokens());
    const blob = await buildStoreZip([
      { name: 'manifest.json', data: JSON.stringify(manifest, null, 2) + '\n' }
    ]);
    triggerDownload(blob, 'clover-browser-theme.zip');
    status.dataset.kind = 'ok';
    status.textContent = `Exported clover-browser-theme.zip (v${manifest.version}).`;
  } catch (err) {
    status.dataset.kind = 'err';
    status.textContent = `Export failed: ${err && err.message ? err.message : err}`;
  } finally {
    btn.disabled = false;
  }
});

/* ── Backup ── */
$('export-btn').addEventListener('click', () => {
  triggerDownload(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), 'clover-ntp-settings.json');
  $('backup-status').textContent = state.background.source === 'file'
    ? 'Exported settings (local image/video stays in this browser).'
    : 'Exported settings.';
});

$('export-bundle-btn').addEventListener('click', async () => {
  const status = $('backup-status');
  const btn = $('export-bundle-btn');
  btn.disabled = true;
  status.textContent = 'Preparing bundle…';
  try {
    const entries = [
      { name: 'settings.json', blob: new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }) }
    ];
    let bundledName = '';
    if (state.background.source === 'file') {
      const rec = await bgStoreGet();
      if (rec && rec.blob) {
        const ext = mediaExtForRecord(rec);
        const mediaFile = `media.${ext}`;
        const meta = {
          file: mediaFile,
          name: rec.name || state.background.fileName || mediaFile,
          mime: rec.blob.type || '',
          kind: rec.kind === 'video' ? 'video' : 'image',
          width: rec.width || 0,
          height: rec.height || 0,
          size: rec.size || rec.blob.size
        };
        entries.push({ name: 'media.json', blob: new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' }) });
        entries.push({ name: mediaFile, blob: rec.blob });
        bundledName = meta.name;
      }
    }
    const zipBlob = await buildStoreZip(entries);
    triggerDownload(zipBlob, 'clover-ntp-bundle.zip');
    status.textContent = bundledName
      ? `Exported bundle with ${bundledName} (${formatBytes(zipBlob.size)}).`
      : 'Exported settings bundle (no local media to include).';
  } catch (err) {
    status.textContent = 'Could not create bundle: ' + (err && err.message ? err.message : 'unknown error');
  } finally {
    btn.disabled = false;
  }
});

$('import-btn').addEventListener('click', () => $('import-file').click());

async function applyImportedState(parsed, mediaBundle, status) {
  if (!isPlainObj(parsed)) throw new Error('Invalid settings object.');
  const prevLocalFile = state.background.source === 'file' ? state.background.fileName : '';
  const nextState = normalizeState(deepMerge(structuredClone(DEFAULT_STATE), parsed));
  let note = 'Imported settings.';

  if (mediaBundle && mediaBundle.blob) {
    const { blob, meta } = mediaBundle;
    const kind = meta.kind === 'video' ? 'video' : 'image';
    await bgStorePut({
      blob,
      kind,
      name: meta.name || nextState.background.fileName || 'Imported media',
      width: meta.width || 0,
      height: meta.height || 0,
      size: blob.size,
      savedAt: Date.now()
    });
    nextState.background.source = 'file';
    nextState.background.kind = kind;
    nextState.background.fileName = meta.name || nextState.background.fileName || 'Imported media';
    nextState.background.url = '';
    nextState.background.mediaVersion = Date.now();
    note = `Imported bundle with ${nextState.background.fileName} (${formatBytes(blob.size)}).`;
  } else if (nextState.background.source !== 'file') {
    // Clean up any orphaned local wallpaper blob from IndexedDB.
    await bgStoreClear().catch(() => {});
    nextState.background.mediaVersion = prevLocalFile ? Date.now() : 0;
  } else {
    // JSON import referencing a local file that isn't bundled.
    const refName = nextState.background.fileName || 'your local wallpaper';
    const existing = await bgStoreGet().catch(() => null);
    if (!existing || !existing.blob) {
      note = `Imported settings — re-upload “${refName}” in Background to restore your local wallpaper.`;
    } else if (existing.name && nextState.background.fileName && existing.name !== nextState.background.fileName) {
      note = `Imported settings — re-upload “${refName}” in Background (keeping current local media for now).`;
    } else {
      note = 'Imported settings.';
    }
  }

  state = nextState;
  chordMap = null;
  clearTimeout(saveTimer);
  closeSuggestions();
  exitHints(false);
  setEditing(false);
  saveState();
  applyOrder();
  renderLinks();
  applyStylesAndLayout();
  await restoreBackground();
  syncSettingsUI();
  status.textContent = note;
}

$('import-file').addEventListener('change', async e => {
  const f = e.target.files[0];
  const status = $('backup-status');
  if (!f) return;
  try {
    const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
    const looksZip = /\.zip$/i.test(f.name || '') ||
      (head[0] === 0x50 && head[1] === 0x4B && (head[2] === 0x03 || head[2] === 0x05));

    if (looksZip) {
      status.textContent = 'Reading bundle…';
      const entries = await readStoreZip(f);
      const settingsEntry = entries.get('settings.json');
      if (!settingsEntry) throw new Error('Bundle is missing settings.json.');
      if ((await crc32Blob(settingsEntry.blob)) !== settingsEntry.crc) {
        throw new Error('settings.json failed integrity check.');
      }
      const parsed = JSON.parse(await settingsEntry.blob.text());

      let mediaBundle = null;
      let meta = null;
      const metaEntry = entries.get('media.json');
      if (metaEntry) {
        if ((await crc32Blob(metaEntry.blob)) !== metaEntry.crc) {
          throw new Error('media.json failed integrity check.');
        }
        meta = JSON.parse(await metaEntry.blob.text());
      }
      const mediaEntry = (meta && typeof meta.file === 'string' && entries.get(meta.file))
        || Array.from(entries.values()).find(it => /^media\.[^/]+$/i.test(it.name) && it.name !== 'media.json');

      if (mediaEntry) {
        if ((await crc32Blob(mediaEntry.blob)) !== mediaEntry.crc) {
          throw new Error('Bundled wallpaper failed integrity check.');
        }
        const safeMeta = isPlainObj(meta) ? meta : {};
        const mime = typeof safeMeta.mime === 'string' ? safeMeta.mime : '';
        const typedBlob = mime ? mediaEntry.blob.slice(0, mediaEntry.blob.size, mime) : mediaEntry.blob;
        const kind = safeMeta.kind === 'video' || /^video\//i.test(mime) || /\.(mp4|webm|ogv|mov|m4v)$/i.test(mediaEntry.name)
          ? 'video' : 'image';
        mediaBundle = {
          blob: typedBlob,
          meta: {
            name: typeof safeMeta.name === 'string' ? safeMeta.name : mediaEntry.name,
            kind,
            width: isFinite(safeMeta.width) ? safeMeta.width : 0,
            height: isFinite(safeMeta.height) ? safeMeta.height : 0
          }
        };
      }
      await applyImportedState(parsed, mediaBundle, status);
    } else {
      const parsed = JSON.parse(await f.text());
      await applyImportedState(parsed, null, status);
    }
  } catch (err) {
    status.textContent = err && err.message ? `Import failed: ${err.message}` : 'That file isn’t a valid settings export or bundle.';
  }
  e.target.value = '';
});

/* ───────────────────────── Background image & adaptive readability ───────────────────────── */

const BG_DB_NAME = 'clover_ntp_media';
const LEGACY_BG_DB_NAME = 'dms_ntp_media';
const BG_STORE_NAME = 'wallpapers';
const BG_KEY = 'active';
const BG_MAX_DIM = 2560;
const BG_RESIZE_BYTES = 4 * 1024 * 1024;
const BG_VIDEO_WARN_BYTES = 50 * 1024 * 1024;
const BG_VIDEO_SAMPLE_MS = 1500;
const SAMPLE_W = 64;
const SAMPLE_H = 36;

const bgImageEl = $('bg-image');
const bgVideoEl = $('bg-video');
const bgScrimEl = $('bg-scrim');
const bgVignetteEl = $('bg-vignette');
const bgThumbImg = $('bg-thumb-img');
const bgThumbVideoIcon = $('bg-thumb-video-icon');
const bgThumbEmptyIcon = $('bg-thumb-empty-icon');

let bgObjectUrl = '';
let bgMeta = null;           // { name, width, height, size, kind }
let bgLoadToken = 0;
let bgSampleTimer = 0;
let bgCorsProbeVideo = null;

function bgClearObjectUrl() {
  if (bgObjectUrl) {
    URL.revokeObjectURL(bgObjectUrl);
    bgObjectUrl = '';
  }
}

function unloadVideoEl(v) {
  if (!v) return;
  try {
    v.pause();
    v.removeAttribute('src');
    v.load();
  } catch (_) {}
}

function clearCorsProbeVideo() {
  if (bgCorsProbeVideo) {
    unloadVideoEl(bgCorsProbeVideo);
    bgCorsProbeVideo = null;
  }
}

function isVideoFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|ogv|ogg|mov|m4v)$/i.test(file.name || '');
}

function isVideoUrl(url) {
  try {
    const p = new URL(url).pathname;
    return /\.(mp4|webm|ogv|mov|m4v)$/i.test(p);
  } catch (_) {
    return /\.(mp4|webm|ogv|mov|m4v)(\?.*)?$/i.test(url);
  }
}

async function isAnimatedWebp(file) {
  if (file.type !== 'image/webp' && !/\.webp$/i.test(file.name || '')) return false;
  try {
    const buf = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    if (buf.length < 21) return false;
    const tag = i => String.fromCharCode(buf[i], buf[i + 1], buf[i + 2], buf[i + 3]);
    if (tag(0) !== 'RIFF' || tag(8) !== 'WEBP') return false;
    if (tag(12) === 'VP8X' && (buf[20] & 0x02)) return true;
    for (let i = 12; i + 4 <= buf.length; i += 2) {
      if (buf[i] === 0x41 && buf[i + 1] === 0x4E && buf[i + 2] === 0x49 && buf[i + 3] === 0x4D) return true;
    }
  } catch (_) {}
  return false;
}

function prefersReducedMotion() {
  try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; }
}

function openBgDb(name = BG_DB_NAME) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BG_STORE_NAME)) db.createObjectStore(BG_STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function hasLegacyBgDb() {
  if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return false;
  try {
    const dbs = await indexedDB.databases();
    return dbs.some(d => d && d.name === LEGACY_BG_DB_NAME);
  } catch (_) {
    return false;
  }
}

async function bgReadFrom(name) {
  const db = await openBgDb(name);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BG_STORE_NAME, 'readonly');
    const req = tx.objectStore(BG_STORE_NAME).get(BG_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function bgStoreGet() {
  const current = await bgReadFrom(BG_DB_NAME);
  if (current) return current;
  if (await hasLegacyBgDb()) {
    try {
      const legacy = await bgReadFrom(LEGACY_BG_DB_NAME);
      if (legacy && legacy.blob) {
        await bgStorePut(legacy);
        try { indexedDB.deleteDatabase(LEGACY_BG_DB_NAME); } catch (_) {}
        return legacy;
      }
    } catch (_) {}
  }
  return null;
}

async function bgStorePut(record) {
  const db = await openBgDb(BG_DB_NAME);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(BG_STORE_NAME, 'readwrite');
    const req = tx.objectStore(BG_STORE_NAME).put(record, BG_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function bgStoreClear() {
  const db = await openBgDb(BG_DB_NAME);
  await new Promise((resolve, reject) => {
    const tx = db.transaction(BG_STORE_NAME, 'readwrite');
    const req = tx.objectStore(BG_STORE_NAME).delete(BG_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
  if (await hasLegacyBgDb()) {
    try { indexedDB.deleteDatabase(LEGACY_BG_DB_NAME); } catch (_) {}
  }
}

function formatBytes(bytes) {
  if (!isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function setBgStatus(text, kind) {
  const s = $('bg-status');
  if (!s) return;
  s.textContent = text || '';
  s.dataset.kind = kind || '';
}

function setBgContrastInfo(text, kind) {
  const s = $('bg-contrast-info');
  if (!s) return;
  s.textContent = text || '';
  s.dataset.kind = kind || '';
}

function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function relLuminance(rgb) {
  return 0.2126 * srgbToLin(rgb[0]) + 0.7152 * srgbToLin(rgb[1]) + 0.0722 * srgbToLin(rgb[2]);
}

function contrastRatio(l1, l2) {
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function cssColorToRgb(colorStr, fallback = [18, 19, 22]) {
  if (!colorStr) return fallback;
  const s = colorStr.trim();
  const hex = parseHexColor(s);
  if (hex) return hexToRgb(hex);
  const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
  return fallback;
}

function lumToApproxSrgb(lum) {
  const clamped = Math.min(1, Math.max(0, lum));
  const v = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(v * 255);
}

function applyMediaTransform(mediaEl, bg, blurPx) {
  mediaEl.style.objectFit = bg.fit;
  mediaEl.style.objectPosition = bg.position;
  mediaEl.style.opacity = String(bg.opacity / 100);
  mediaEl.style.filter = blurPx > 0 ? `blur(${blurPx}px)` : 'none';
  if (blurPx > 0 && bg.fit === 'cover') {
    const pad = Math.ceil(blurPx * 2.2);
    mediaEl.style.inset = `-${pad}px`;
    mediaEl.style.width = `calc(100% + ${pad * 2}px)`;
    mediaEl.style.height = `calc(100% + ${pad * 2}px)`;
  } else {
    mediaEl.style.inset = '0';
    mediaEl.style.width = '100%';
    mediaEl.style.height = '100%';
  }
}

function captureImageSample(media) {
  try {
    const natW = media.videoWidth || media.naturalWidth || 0;
    const natH = media.videoHeight || media.naturalHeight || 0;
    if (!natW || !natH) return null;
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_W;
    canvas.height = SAMPLE_H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(media, 0, 0, SAMPLE_W, SAMPLE_H);
    const data = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
    return { data, w: SAMPLE_W, h: SAMPLE_H, natW, natH };
  } catch (_) {
    return null;
  }
}

function posAnchor(pos) {
  switch (pos) {
    case 'top': return [0.5, 0];
    case 'bottom': return [0.5, 1];
    case 'left': return [0, 0.5];
    case 'right': return [1, 0.5];
    default: return [0.5, 0.5];
  }
}

// Analyze luminance & contrast specifically in the region behind the widgets,
// accounting for object-fit (cover/contain) and focal position.
function analyzeZoneMetrics(sample, bgCfg) {
  if (!sample) return null;
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const viewAspect = vw / vh;
  const imgAspect = sample.natW / sample.natH;
  const [ax, ay] = posAnchor(bgCfg.position);

  let u0 = 0, u1 = 1, v0 = 0, v1 = 1;
  if (bgCfg.fit === 'cover') {
    if (imgAspect > viewAspect) {
      const visibleW = viewAspect / imgAspect;
      u0 = (1 - visibleW) * ax;
      u1 = u0 + visibleW;
    } else {
      const visibleH = imgAspect / viewAspect;
      v0 = (1 - visibleH) * ay;
      v1 = v0 + visibleH;
    }
  }

  // Approximate the viewport band occupied by widgets.
  let vx0 = 0.15, vx1 = 0.85, vy0 = 0.15, vy1 = 0.80;
  if (state.layoutMode === 'stack') {
    const cx = state.stackLeft / 100;
    const cy = state.stackTop / 100;
    vx0 = Math.max(0.02, cx - 0.30);
    vx1 = Math.min(0.98, cx + 0.30);
    vy0 = Math.max(0.02, cy - 0.24);
    vy1 = Math.min(0.98, cy + 0.24);
  }

  const su0 = Math.max(0, Math.floor((u0 + (u1 - u0) * vx0) * sample.w));
  const su1 = Math.min(sample.w, Math.ceil((u0 + (u1 - u0) * vx1) * sample.w));
  const sv0 = Math.max(0, Math.floor((v0 + (v1 - v0) * vy0) * sample.h));
  const sv1 = Math.min(sample.h, Math.ceil((v0 + (v1 - v0) * vy1) * sample.h));

  const lums = [];
  const d = sample.data;
  for (let y = sv0; y < sv1; y++) {
    for (let x = su0; x < su1; x++) {
      const idx = (y * sample.w + x) * 4;
      lums.push(relLuminance([d[idx], d[idx + 1], d[idx + 2]]));
    }
  }
  if (!lums.length) return null;

  let sum = 0;
  for (let i = 0; i < lums.length; i++) sum += lums[i];
  const meanL = sum / lums.length;
  let sqSum = 0;
  for (let i = 0; i < lums.length; i++) {
    const diff = lums[i] - meanL;
    sqSum += diff * diff;
  }
  const stdL = Math.sqrt(sqSum / lums.length);
  lums.sort((a, b) => a - b);
  const p15L = lums[Math.floor(lums.length * 0.15)];
  const p85L = lums[Math.min(lums.length - 1, Math.floor(lums.length * 0.85))];
  return { meanL, stdL, p15L, p85L };
}

function getEffectiveTextRgb() {
  const rootStyle = document.documentElement.style;
  const custom = state.customColors && state.customColors.clockText;
  const raw = custom || rootStyle.getPropertyValue('--text-primary') || '#ece6df';
  return cssColorToRgb(raw, [236, 230, 223]);
}

function getScrimRgb(tone, isLightText) {
  const rootStyle = document.documentElement.style;
  const themeBase = cssColorToRgb(rootStyle.getPropertyValue('--bg-base'), [16, 18, 22]);
  if (tone === 'dark') return [10, 11, 15];
  if (tone === 'light') return [242, 240, 235];
  if (tone === 'theme') return themeBase;
  // 'auto': harmonize with theme while ensuring strong polarity against text
  if (isLightText) {
    const l = relLuminance(themeBase);
    if (l <= 0.04) return themeBase;
    const scale = 0.52;
    return [Math.round(themeBase[0] * scale), Math.round(themeBase[1] * scale), Math.round(themeBase[2] * scale)];
  }
  if (relLuminance(themeBase) >= 0.5) return themeBase;
  return [
    Math.round(themeBase[0] * 0.15 + 242 * 0.85),
    Math.round(themeBase[1] * 0.15 + 240 * 0.85),
    Math.round(themeBase[2] * 0.15 + 235 * 0.85)
  ];
}

function solveAutoAlpha(metrics, textL, isLightText, scrimRgb, shield) {
  if (!metrics) return null;
  const targetCR = shield === 'frosted' ? 3.4 : shield === 'none' ? 5.8 : 5.2;
  // Representative worst-case-ish background luminance behind text
  const repL = isLightText
    ? metrics.p85L * 0.6 + metrics.meanL * 0.4
    : metrics.p15L * 0.6 + metrics.meanL * 0.4;
  const g = lumToApproxSrgb(repL);
  const bgSampleRgb = [g, g, g];

  let needed = 0.82;
  for (let a = 0.08; a <= 0.821; a += 0.02) {
    const comp = [
      bgSampleRgb[0] * (1 - a) + scrimRgb[0] * a,
      bgSampleRgb[1] * (1 - a) + scrimRgb[1] * a,
      bgSampleRgb[2] * (1 - a) + scrimRgb[2] * a
    ];
    if (contrastRatio(textL, relLuminance(comp)) >= targetCR) {
      needed = a;
      break;
    }
  }
  // Gentle extra boost when the widget region is busy / high-contrast
  if (metrics.stdL > 0.14) {
    needed = Math.min(0.82, needed + Math.min(0.14, (metrics.stdL - 0.14) * 0.7));
  }
  return Math.max(0.12, Math.min(0.82, needed));
}

function applyBackgroundAppearance() {
  const bg = state.background || DEFAULT_STATE.background;
  const root = document.documentElement.style;
  const hasActiveMedia = bg.enabled && !!bgActiveSrc;
  const isVideo = bgActiveKind === 'video';

  body.classList.toggle('has-wallpaper', hasActiveMedia);
  body.classList.toggle('wp-live-video', hasActiveMedia && isVideo);
  body.classList.toggle('wp-shield-shadow', hasActiveMedia && bg.textShield === 'shadow');
  body.classList.toggle('wp-shield-frosted', hasActiveMedia && bg.textShield === 'frosted');

  const textRgb = getEffectiveTextRgb();
  const textL = relLuminance(textRgb);
  const isLightText = textL >= 0.35;
  const scrimRgb = getScrimRgb(bg.overlayTone, isLightText);
  const [sr, sg, sb] = scrimRgb;

  // Theme-aware shield & glass variables (scoped to active wallpaper only)
  if (!hasActiveMedia) {
    root.removeProperty('--wp-greeting-fg');
    root.removeProperty('--wp-clock-sec');
    root.removeProperty('--wp-widget-border');
    root.removeProperty('--wp-text-shadow');
  }
  if (isLightText) {
    if (hasActiveMedia) {
      root.setProperty('--wp-text-shadow', '0 1px 3px rgba(0, 0, 0, 0.62), 0 5px 24px rgba(0, 0, 0, 0.48)');
      root.setProperty('--wp-greeting-fg', 'rgba(245, 243, 240, 0.88)');
      root.setProperty('--wp-clock-sec', 'rgba(245, 243, 240, 0.76)');
      root.setProperty('--wp-widget-border', 'rgba(255, 255, 255, 0.16)');
    }
    root.setProperty('--wp-card-bg', `rgba(${sr}, ${sg}, ${sb}, 0.56)`);
    root.setProperty('--wp-card-border', 'rgba(255, 255, 255, 0.16)');
  } else {
    if (hasActiveMedia) {
      root.setProperty('--wp-text-shadow', '0 1px 3px rgba(255, 255, 255, 0.68), 0 5px 22px rgba(255, 255, 255, 0.5)');
      root.setProperty('--wp-greeting-fg', 'rgba(22, 24, 28, 0.84)');
      root.setProperty('--wp-clock-sec', 'rgba(22, 24, 28, 0.72)');
      root.setProperty('--wp-widget-border', 'rgba(0, 0, 0, 0.16)');
    }
    root.setProperty('--wp-card-bg', `rgba(${sr}, ${sg}, ${sb}, 0.64)`);
    root.setProperty('--wp-card-border', 'rgba(0, 0, 0, 0.14)');
  }

  // Compute effective overlay alpha
  const userAlpha = bg.overlay / 100;
  let effectiveAlpha = userAlpha;
  let contrastMsg = '';
  let contrastKind = '';

  if (bg.autoContrast && bgActiveSrc) {
    if (bgSample && bgAnalysisState.status === 'ok') {
      const metrics = analyzeZoneMetrics(bgSample, bg);
      const autoAlpha = solveAutoAlpha(metrics, textL, isLightText, scrimRgb, bg.textShield);
      if (autoAlpha !== null) {
        effectiveAlpha = Math.max(userAlpha, autoAlpha);
        const autoPct = Math.round(autoAlpha * 100);
        const effPct = Math.round(effectiveAlpha * 100);
        const toneDesc = metrics.meanL > 0.55 ? 'bright' : metrics.meanL > 0.25 ? 'mid-tone' : 'dark';
        const busyDesc = metrics.stdL > 0.18 ? ', busy texture' : '';
        const modePrefix = isVideo ? 'Auto (live)' : 'Auto';
        if (autoAlpha > userAlpha + 0.015) {
          contrastMsg = `${modePrefix}: ${toneDesc} widget zone${busyDesc} — scrim boosted ${bg.overlay}% → ${effPct}%.`;
          contrastKind = 'ok';
        } else {
          contrastMsg = `${modePrefix}: ${toneDesc} widget zone${busyDesc} (needs ≥${autoPct}%) — using ${effPct}%.`;
          contrastKind = '';
        }
      }
    } else if (bgAnalysisState.status === 'cors') {
      const safeFloor = bg.textShield === 'frosted' ? 0.30 : 0.48;
      effectiveAlpha = Math.max(userAlpha, safeFloor);
      contrastMsg = `Remote host blocks pixel reading — applying safe minimum scrim (${Math.round(effectiveAlpha * 100)}%).`;
      contrastKind = 'warn';
    }
  } else if (!bg.autoContrast) {
    contrastMsg = `Manual scrim: ${bg.overlay}%.`;
  }
  setBgContrastInfo(contrastMsg, contrastKind);

  const scrimCss = `rgba(${sr}, ${sg}, ${sb}, ${effectiveAlpha.toFixed(3)})`;
  const vigStrength = (bg.vignette / 100) * 0.68;
  const vigColor = isLightText ? '0, 0, 0' : '242, 240, 235';
  const vigCss = vigStrength > 0.005
    ? `radial-gradient(ellipse at center, rgba(${vigColor}, 0) 32%, rgba(${vigColor}, ${vigStrength.toFixed(3)}) 100%)`
    : 'none';
  const cardBlurPx = isFinite(bg.cardBlur) ? bg.cardBlur : 18;
  root.setProperty('--wp-card-backdrop', cardBlurPx === 0 ? 'none' : `blur(${cardBlurPx}px) saturate(1.2)`);

  // Apply to main background layer
  bgImageEl.hidden = !(hasActiveMedia && !isVideo);
  bgVideoEl.hidden = !(hasActiveMedia && isVideo);
  if (isVideo) {
    applyMediaTransform(bgVideoEl, bg, bg.blur);
    bgVideoEl.playbackRate = bg.playbackRate;
  } else {
    applyMediaTransform(bgImageEl, bg, bg.blur);
  }
  bgScrimEl.style.background = scrimCss;
  bgVignetteEl.style.background = vigCss;
}

function stopVideoSampleLoop() {
  if (bgSampleTimer) {
    clearInterval(bgSampleTimer);
    bgSampleTimer = 0;
  }
}

function updateVideoSampleLoop() {
  stopVideoSampleLoop();
  const bg = state.background;
  if (!bg.enabled || bgActiveKind !== 'video' || !bg.autoContrast || !bgActiveSrc) return;
  if (bgAnalysisState.status !== 'ok') return;
  if (bg.paused || (bg.pauseWhenHidden && document.hidden)) return;
  bgSampleTimer = setInterval(() => {
    if (document.hidden || bgVideoEl.paused || bgVideoEl.readyState < 2) return;
    const srcEl = bgCorsProbeVideo && bgCorsProbeVideo.readyState >= 2 ? bgCorsProbeVideo : bgVideoEl;
    const s = captureImageSample(srcEl);
    if (s) {
      bgSample = s;
      applyBackgroundAppearance();
    }
  }, BG_VIDEO_SAMPLE_MS);
}

function syncBgVideoPlayback() {
  const bg = state.background;
  const shouldRun = bg.enabled && bgActiveKind === 'video' && !!bgActiveSrc;
  if (!shouldRun) {
    if (!bgVideoEl.paused) bgVideoEl.pause();
    stopVideoSampleLoop();
    return;
  }
  bgVideoEl.playbackRate = bg.playbackRate;
  const shouldPause = bg.paused || (bg.pauseWhenHidden && document.hidden);
  if (shouldPause) {
    if (!bgVideoEl.paused) bgVideoEl.pause();
    if (bgCorsProbeVideo && !bgCorsProbeVideo.paused) bgCorsProbeVideo.pause();
  } else {
    bgVideoEl.play().catch(() => {});
    if (bgCorsProbeVideo) {
      bgCorsProbeVideo.playbackRate = bg.playbackRate;
      bgCorsProbeVideo.play().catch(() => {});
    }
  }
  updateVideoSampleLoop();
}

document.addEventListener('visibilitychange', () => {
  syncBgVideoPlayback();
});

function loadBgImageEl(src, isRemoteUrl, token) {
  return new Promise(resolve => {
    const onLoad = () => {
      cleanup();
      if (token !== bgLoadToken) { resolve(false); return; }
      unloadVideoEl(bgVideoEl);
      clearCorsProbeVideo();
      bgActiveSrc = src;
      bgActiveKind = 'image';
      if (!isRemoteUrl) {
        const sample = captureImageSample(bgImageEl);
        bgSample = sample;
        bgAnalysisState = sample ? { status: 'ok' } : { status: 'none' };
      } else {
        bgSample = null;
        bgAnalysisState = { status: 'cors' };
        // Probe with a CORS-enabled loader without breaking display on non-CORS hosts.
        const probe = new Image();
        probe.crossOrigin = 'anonymous';
        probe.onload = () => {
          if (token !== bgLoadToken) return;
          const s = captureImageSample(probe);
          if (s) {
            bgSample = s;
            bgAnalysisState = { status: 'ok' };
            if (state.themeMode === 'background') applyPalette();
            else applyBackgroundAppearance();
          }
        };
        probe.src = src;
      }
      stopVideoSampleLoop();
      if (state.themeMode === 'background') applyPalette();
      else applyBackgroundAppearance();
      syncBackgroundTabUI();
      resolve(true);
    };
    const onErr = () => {
      cleanup();
      if (token !== bgLoadToken) { resolve(false); return; }
      resolve(false);
    };
    const cleanup = () => {
      bgImageEl.removeEventListener('load', onLoad);
      bgImageEl.removeEventListener('error', onErr);
    };
    bgImageEl.addEventListener('load', onLoad);
    bgImageEl.addEventListener('error', onErr);
    bgImageEl.src = src;
  });
}

function loadBgVideoEl(src, isRemoteUrl, token) {
  return new Promise(resolve => {
    const onReady = () => {
      cleanup();
      if (token !== bgLoadToken) { resolve(false); return; }
      bgImageEl.removeAttribute('src');
      clearCorsProbeVideo();
      bgActiveSrc = src;
      bgActiveKind = 'video';
      if (bgMeta && bgMeta.kind === 'video' && !bgMeta.width && bgVideoEl.videoWidth) {
        bgMeta.width = bgVideoEl.videoWidth;
        bgMeta.height = bgVideoEl.videoHeight;
      }
      if (!isRemoteUrl) {
        const sample = captureImageSample(bgVideoEl);
        bgSample = sample;
        bgAnalysisState = sample ? { status: 'ok' } : { status: 'none' };
      } else {
        bgSample = null;
        bgAnalysisState = { status: 'cors' };
        const probe = document.createElement('video');
        probe.crossOrigin = 'anonymous';
        probe.muted = true;
        probe.playsInline = true;
        probe.loop = true;
        probe.preload = 'auto';
        probe.addEventListener('loadeddata', () => {
          if (token !== bgLoadToken) { unloadVideoEl(probe); return; }
          const s = captureImageSample(probe);
          if (s) {
            bgCorsProbeVideo = probe;
            bgSample = s;
            bgAnalysisState = { status: 'ok' };
            probe.playbackRate = state.background.playbackRate;
            if (!state.background.paused && !(state.background.pauseWhenHidden && document.hidden)) {
              probe.currentTime = bgVideoEl.currentTime || 0;
              probe.play().catch(() => {});
            }
            applyBackgroundAppearance();
            updateVideoSampleLoop();
          } else {
            unloadVideoEl(probe);
          }
        }, { once: true });
        probe.addEventListener('error', () => unloadVideoEl(probe), { once: true });
        probe.src = src;
      }
      if (state.themeMode === 'background') applyPalette();
      else applyBackgroundAppearance();
      syncBgVideoPlayback();
      syncBackgroundTabUI();
      resolve(true);
    };
    const onErr = () => {
      cleanup();
      if (token !== bgLoadToken) { resolve(false); return; }
      unloadVideoEl(bgVideoEl);
      resolve(false);
    };
    const cleanup = () => {
      bgVideoEl.removeEventListener('loadeddata', onReady);
      bgVideoEl.removeEventListener('error', onErr);
    };
    bgVideoEl.addEventListener('loadeddata', onReady);
    bgVideoEl.addEventListener('error', onErr);
    bgVideoEl.src = src;
    bgVideoEl.load();
  });
}

async function restoreBackground() {
  const token = ++bgLoadToken;
  const bg = state.background;
  if (bg.source === 'file') {
    try {
      const rec = await bgStoreGet();
      if (token !== bgLoadToken) return;
      if (rec && rec.blob) {
        const kind = rec.kind === 'video' ? 'video' : (bg.kind === 'video' ? 'video' : 'image');
        unloadVideoEl(bgVideoEl);
        bgClearObjectUrl();
        bgObjectUrl = URL.createObjectURL(rec.blob);
        bgMeta = { name: rec.name || bg.fileName || 'Local media', width: rec.width || 0, height: rec.height || 0, size: rec.size || rec.blob.size, kind };
        bg.kind = kind;
        const ok = kind === 'video'
          ? await loadBgVideoEl(bgObjectUrl, false, token)
          : await loadBgImageEl(bgObjectUrl, false, token);
        if (!ok && token === bgLoadToken) {
          bgActiveSrc = '';
          bgSample = null;
          bgAnalysisState = { status: 'none' };
          applyBackgroundAppearance();
          syncBackgroundTabUI();
        }
        return;
      }
      // Missing blob in IndexedDB: gracefully keep solid background.
      bg.source = 'none';
      bg.kind = 'image';
      bg.enabled = false;
      bg.fileName = '';
      bg.mediaVersion = 0;
      saveState();
      applyBackgroundAppearance();
      syncBackgroundTabUI();
    } catch (_) {
      bgActiveSrc = '';
      applyBackgroundAppearance();
    }
    return;
  }
  if (bg.source === 'url' && bg.url) {
    const ok = bg.kind === 'video'
      ? await loadBgVideoEl(bg.url, true, token)
      : await loadBgImageEl(bg.url, true, token);
    if (!ok && token === bgLoadToken) {
      bgActiveSrc = '';
      bgSample = null;
      bgAnalysisState = { status: 'none' };
      applyBackgroundAppearance();
      syncBackgroundTabUI();
      setBgStatus('Could not load saved background URL — falling back to solid background.', 'err');
    }
    return;
  }
  bgActiveSrc = '';
  bgActiveKind = 'image';
  bgSample = null;
  bgAnalysisState = { status: 'none' };
  stopVideoSampleLoop();
  if (state.themeMode === 'background') applyPalette();
  else applyBackgroundAppearance();
  syncBackgroundTabUI();
}

async function optimizeImageFile(file) {
  const animWebp = await isAnimatedWebp(file);
  const keepOriginal = file.type === 'image/gif' || file.type === 'image/svg+xml' || animWebp;
  let bmp = null;
  try {
    if (!keepOriginal && typeof createImageBitmap === 'function') bmp = await createImageBitmap(file);
  } catch (_) {}

  const w = bmp ? bmp.width : 0;
  const h = bmp ? bmp.height : 0;
  const needsResize = !keepOriginal && (Math.max(w, h) > BG_MAX_DIM || (w > 0 && file.size > BG_RESIZE_BYTES));
  if (!needsResize || !bmp) {
    if (bmp && bmp.close) bmp.close();
    return { blob: file, name: file.name, width: w, height: h, origWidth: w, origHeight: h, size: file.size, resized: false, animated: keepOriginal && file.type !== 'image/svg+xml' };
  }

  const scale = Math.min(1, BG_MAX_DIM / Math.max(w, h));
  const tw = Math.max(1, Math.round(w * scale));
  const th = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bmp, 0, 0, tw, th);
  if (bmp.close) bmp.close();

  const encode = type => new Promise(res => canvas.toBlob(res, type, 0.90));
  let blob = await encode('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg');
  if (!blob) return { blob: file, name: file.name, width: w, height: h, origWidth: w, origHeight: h, size: file.size, resized: false, animated: false };
  return { blob, name: file.name, width: tw, height: th, origWidth: w, origHeight: h, size: blob.size, resized: true, animated: false };
}

async function handleBgFile(file) {
  if (!file) return;
  const asVideo = isVideoFile(file);
  const asImage = file.type && file.type.startsWith('image/');
  if (!asVideo && !asImage) {
    setBgStatus('Please choose an image (PNG, JPG, WebP, GIF, AVIF, SVG) or video (MP4, WebM, OGV, MOV).', 'err');
    return;
  }

  const token = ++bgLoadToken;
  const prevSrc = bgActiveSrc;
  const prevKind = bgActiveKind;

  if (asVideo) {
    setBgStatus(file.size > BG_VIDEO_WARN_BYTES ? 'Saving large video wallpaper… (may slow startup)' : 'Saving live wallpaper…', file.size > BG_VIDEO_WARN_BYTES ? 'warn' : '');
    try {
      const nextUrl = URL.createObjectURL(file);
      const testEl = document.createElement('video');
      testEl.muted = true;
      testEl.preload = 'metadata';
      const metaOk = await new Promise(res => {
        testEl.addEventListener('loadedmetadata', () => res({ w: testEl.videoWidth, h: testEl.videoHeight }), { once: true });
        testEl.addEventListener('error', () => res(null), { once: true });
        testEl.src = nextUrl;
      });
      unloadVideoEl(testEl);
      if (token !== bgLoadToken) { URL.revokeObjectURL(nextUrl); return; }
      if (!metaOk || !metaOk.w) {
        URL.revokeObjectURL(nextUrl);
        setBgStatus('This video format/codec could not be played by Brave.', 'err');
        return;
      }
      await bgStorePut({ blob: file, kind: 'video', name: file.name, width: metaOk.w, height: metaOk.h, size: file.size, savedAt: Date.now() });
      if (token !== bgLoadToken) { URL.revokeObjectURL(nextUrl); return; }
      unloadVideoEl(bgVideoEl);
      bgClearObjectUrl();
      bgObjectUrl = nextUrl;
      bgMeta = { name: file.name, width: metaOk.w, height: metaOk.h, size: file.size, kind: 'video' };
      state.background.source = 'file';
      state.background.kind = 'video';
      state.background.fileName = file.name;
      state.background.url = '';
      state.background.enabled = true;
      state.background.mediaVersion = Date.now();
      const reduced = prefersReducedMotion();
      if (reduced) state.background.paused = true;
      saveState();
      const ok = await loadBgVideoEl(bgObjectUrl, false, token);
      if (ok) {
        const sizeNote = file.size > BG_VIDEO_WARN_BYTES ? ` Large file (${formatBytes(file.size)}) may use extra memory.` : ` (${metaOk.w}×${metaOk.h}, ${formatBytes(file.size)})`;
        const rmNote = reduced ? ' Paused for reduced-motion preference — press Play to animate.' : '';
        setBgStatus(`Saved live wallpaper ${file.name}.${sizeNote}${rmNote}`, file.size > BG_VIDEO_WARN_BYTES ? 'warn' : 'ok');
      } else if (token === bgLoadToken) {
        setBgStatus('Video could not be decoded for playback.', 'err');
      }
    } catch (_) {
      setBgStatus('Could not save video to browser storage (quota or storage error).', 'err');
      if (prevSrc && token === bgLoadToken) {
        if (prevKind === 'video') loadBgVideoEl(prevSrc, state.background.source === 'url', ++bgLoadToken);
        else loadBgImageEl(prevSrc, state.background.source === 'url', ++bgLoadToken);
      }
    }
    syncBackgroundTabUI();
    return;
  }

  setBgStatus('Optimizing and saving image…', '');
  try {
    const rec = await optimizeImageFile(file);
    if (token !== bgLoadToken) return;
    await bgStorePut({ blob: rec.blob, kind: 'image', name: rec.name, width: rec.width, height: rec.height, size: rec.size, savedAt: Date.now() });
    if (token !== bgLoadToken) return;
    unloadVideoEl(bgVideoEl);
    bgClearObjectUrl();
    bgObjectUrl = URL.createObjectURL(rec.blob);
    bgMeta = { name: rec.name, width: rec.width, height: rec.height, size: rec.size, kind: 'image' };
    state.background.source = 'file';
    state.background.kind = 'image';
    state.background.fileName = rec.name;
    state.background.url = '';
    state.background.enabled = true;
    state.background.mediaVersion = Date.now();
    saveState();
    const ok = await loadBgImageEl(bgObjectUrl, false, token);
    if (ok) {
      const note = rec.resized
        ? `Saved ${rec.name} (resized ${rec.origWidth}×${rec.origHeight} → ${rec.width}×${rec.height}, ${formatBytes(rec.size)}).`
        : rec.animated
          ? `Saved animated ${rec.name}${rec.size ? ` (${formatBytes(rec.size)})` : ''}.`
          : `Saved ${rec.name}${rec.size ? ` (${formatBytes(rec.size)})` : ''}.`;
      setBgStatus(note, 'ok');
    } else if (token === bgLoadToken) {
      bgStoreClear().catch(() => {});
      bgClearObjectUrl();
      bgMeta = null;
      state.background.source = 'none';
      state.background.kind = 'image';
      state.background.fileName = '';
      state.background.enabled = false;
      state.background.mediaVersion = Date.now();
      saveState();
      applyBackgroundAppearance();
      setBgStatus('That image could not be decoded by the browser.', 'err');
    }
  } catch (_) {
    setBgStatus('Could not save image to browser storage.', 'err');
  }
  syncBackgroundTabUI();
}

async function handleBgUrl() {
  const inp = $('inp-bg-url');
  const raw = inp ? inp.value.trim() : '';
  if (!raw) { setBgStatus('Paste an https:// or http:// image or video URL first.', 'warn'); return; }
  if (!/^https?:\/\//i.test(raw)) {
    setBgStatus('URL must start with https:// or http://.', 'err');
    return;
  }
  const token = ++bgLoadToken;
  const prevSrc = bgActiveSrc;
  const prevKind = bgActiveKind;
  const preferVideo = isVideoUrl(raw);
  setBgStatus(preferVideo ? 'Loading video URL…' : 'Loading media URL…', '');

  let loadedKind = null;
  if (preferVideo) {
    if (await loadBgVideoEl(raw, true, token)) loadedKind = 'video';
  } else {
    if (await loadBgImageEl(raw, true, token)) loadedKind = 'image';
    else if (token === bgLoadToken && await loadBgVideoEl(raw, true, token)) loadedKind = 'video';
  }
  if (token !== bgLoadToken) return;

  if (!loadedKind) {
    setBgStatus('Could not load image or video from that URL.', 'err');
    if (prevSrc) {
      if (prevKind === 'video') loadBgVideoEl(prevSrc, state.background.source === 'url', ++bgLoadToken);
      else loadBgImageEl(prevSrc, state.background.source === 'url', ++bgLoadToken);
    }
    return;
  }
  bgStoreClear().catch(() => {});
  bgClearObjectUrl();
  bgMeta = null;
  state.background.source = 'url';
  state.background.kind = loadedKind;
  state.background.url = raw;
  state.background.fileName = '';
  state.background.enabled = true;
  state.background.mediaVersion = Date.now();
  if (loadedKind === 'video' && prefersReducedMotion()) state.background.paused = true;
  saveState();
  setBgStatus(loadedKind === 'video' ? 'Loaded live video wallpaper from URL.' : 'Loaded image from URL.', 'ok');
  applyBackgroundAppearance();
  syncBgVideoPlayback();
  syncBackgroundTabUI();
}

async function clearBgImage() {
  ++bgLoadToken;
  stopVideoSampleLoop();
  unloadVideoEl(bgVideoEl);
  clearCorsProbeVideo();
  try { await bgStoreClear(); } catch (_) {}
  bgClearObjectUrl();
  bgMeta = null;
  bgSample = null;
  bgActiveSrc = '';
  bgActiveKind = 'image';
  bgAnalysisState = { status: 'none' };
  bgImageEl.removeAttribute('src');
  state.background.source = 'none';
  state.background.kind = 'image';
  state.background.url = '';
  state.background.fileName = '';
  state.background.enabled = false;
  state.background.paused = false;
  state.background.mediaVersion = Date.now();
  saveState();
  setBgStatus('Background media removed.', '');
  if (state.themeMode === 'background') applyPalette();
  else applyBackgroundAppearance();
  syncBackgroundTabUI();
}

function syncBackgroundTabUI() {
  const bg = state.background;
  if (!$('chk-bg-enabled')) return;
  $('chk-bg-enabled').checked = bg.enabled;
  $('chk-bg-auto').checked = bg.autoContrast;
  $('rng-bg-overlay').value = bg.overlay;
  $('val-bg-overlay').textContent = bg.overlay + '%';
  $('sel-bg-tone').value = bg.overlayTone;
  $('sel-bg-shield').value = bg.textShield;
  $('rng-bg-blur').value = bg.blur;
  $('val-bg-blur').textContent = bg.blur + 'px';
  $('bg-card-blur-row').hidden = bg.textShield !== 'frosted';
  $('rng-bg-card-blur').value = isFinite(bg.cardBlur) ? bg.cardBlur : 18;
  $('val-bg-card-blur').textContent = (isFinite(bg.cardBlur) ? bg.cardBlur : 18) + 'px';
  $('rng-bg-vignette').value = bg.vignette;
  $('val-bg-vignette').textContent = bg.vignette + '%';
  $('sel-bg-fit').value = bg.fit;
  $('sel-bg-pos').value = bg.position;
  $('rng-bg-opac').value = bg.opacity;
  $('val-bg-opac').textContent = bg.opacity + '%';
  $('inp-bg-url').value = bg.source === 'url' ? bg.url : '';
  $('bg-options').classList.toggle('dim', !bg.enabled);

  // Live video controls
  const isVideo = bg.kind === 'video' && bg.source !== 'none';
  $('bg-video-controls').hidden = !isVideo;
  $('bg-play-btn').textContent = bg.paused ? 'Play' : 'Pause';
  $('rng-bg-speed').value = bg.playbackRate;
  $('val-bg-speed').textContent = bg.playbackRate.toFixed(bg.playbackRate % 0.5 === 0 ? 1 : 2) + '×';
  $('chk-bg-pause-hidden').checked = bg.pauseWhenHidden;

  const metaEl = $('bg-meta');
  const metaSubEl = $('bg-meta-sub');
  const clearBtn = $('bg-clear-btn');
  const hasMedia = !!bgActiveSrc && bg.source !== 'none';
  if (bgThumbImg && bgThumbVideoIcon && bgThumbEmptyIcon) {
    if (hasMedia && bgActiveKind === 'video') {
      bgThumbImg.hidden = true;
      bgThumbImg.removeAttribute('src');
      bgThumbVideoIcon.hidden = false;
      bgThumbEmptyIcon.hidden = true;
    } else if (hasMedia) {
      if (bgThumbImg.getAttribute('src') !== bgActiveSrc) bgThumbImg.src = bgActiveSrc;
      bgThumbImg.hidden = false;
      bgThumbVideoIcon.hidden = true;
      bgThumbEmptyIcon.hidden = true;
    } else {
      bgThumbImg.hidden = true;
      bgThumbImg.removeAttribute('src');
      bgThumbVideoIcon.hidden = true;
      bgThumbEmptyIcon.hidden = false;
    }
  }
  if (bg.source === 'file' && (bgMeta || bg.fileName)) {
    const tag = bg.kind === 'video' ? 'Video' : 'Image';
    const dims = bgMeta && bgMeta.width ? `${bgMeta.width}×${bgMeta.height}` : '';
    const sz = bgMeta && bgMeta.size ? formatBytes(bgMeta.size) : '';
    metaEl.textContent = (bgMeta && bgMeta.name) || bg.fileName;
    if (metaSubEl) metaSubEl.textContent = [tag, dims, sz].filter(Boolean).join(' · ');
    clearBtn.hidden = false;
  } else if (bg.source === 'url' && bg.url) {
    metaEl.textContent = hostOf(bg.url);
    if (metaSubEl) metaSubEl.textContent = bg.kind === 'video' ? 'Remote video URL' : 'Remote image URL';
    clearBtn.hidden = false;
  } else {
    metaEl.textContent = 'No media selected';
    if (metaSubEl) metaSubEl.textContent = 'Drop image or MP4/WebM video';
    clearBtn.hidden = true;
  }
}

// Wire Background tab controls
$('chk-bg-enabled').addEventListener('change', e => {
  if (e.target.checked && state.background.source === 'none') {
    e.target.checked = false;
    setBgStatus('Choose an image/video or load a URL first.', 'warn');
    return;
  }
  state.background.enabled = e.target.checked;
  saveState();
  if (state.themeMode === 'background') applyPalette();
  else applyBackgroundAppearance();
  syncBgVideoPlayback();
  syncBackgroundTabUI();
});
$('chk-bg-auto').addEventListener('change', e => {
  state.background.autoContrast = e.target.checked;
  saveState();
  applyBackgroundAppearance();
  updateVideoSampleLoop();
});
$('bg-play-btn').addEventListener('click', () => {
  state.background.paused = !state.background.paused;
  saveState();
  syncBgVideoPlayback();
  syncBackgroundTabUI();
});
$('rng-bg-speed').addEventListener('input', e => {
  const v = Number(e.target.value);
  state.background.playbackRate = v;
  $('val-bg-speed').textContent = v.toFixed(v % 0.5 === 0 ? 1 : 2) + '×';
  bgVideoEl.playbackRate = v;
  if (bgCorsProbeVideo) bgCorsProbeVideo.playbackRate = v;
  saveSoon();
});
$('chk-bg-pause-hidden').addEventListener('change', e => {
  state.background.pauseWhenHidden = e.target.checked;
  saveState();
  syncBgVideoPlayback();
});
[['rng-bg-overlay', 'val-bg-overlay', 'overlay', '%'],
 ['rng-bg-blur', 'val-bg-blur', 'blur', 'px'],
 ['rng-bg-card-blur', 'val-bg-card-blur', 'cardBlur', 'px'],
 ['rng-bg-vignette', 'val-bg-vignette', 'vignette', '%'],
 ['rng-bg-opac', 'val-bg-opac', 'opacity', '%']].forEach(([id, valId, key, unit]) => {
  $(id).addEventListener('input', e => {
    const v = Number(e.target.value);
    state.background[key] = v;
    $(valId).textContent = v + unit;
    saveSoon();
    applyBackgroundAppearance();
  });
});
[['sel-bg-tone', 'overlayTone'],
 ['sel-bg-shield', 'textShield'],
 ['sel-bg-fit', 'fit'],
 ['sel-bg-pos', 'position']].forEach(([id, key]) => {
  $(id).addEventListener('change', e => {
    state.background[key] = e.target.value;
    saveState();
    applyBackgroundAppearance();
    if (key === 'textShield') syncBackgroundTabUI();
  });
});

$('bg-upload-btn').addEventListener('click', () => $('bg-file-input').click());
$('bg-file-input').addEventListener('change', e => {
  const f = e.target.files[0];
  e.target.value = '';
  handleBgFile(f);
});
$('bg-url-btn').addEventListener('click', handleBgUrl);
$('inp-bg-url').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); handleBgUrl(); }
});
$('bg-clear-btn').addEventListener('click', clearBgImage);

const bgDropzone = $('bg-dropzone');
['dragenter', 'dragover'].forEach(ev => bgDropzone.addEventListener(ev, e => {
  e.preventDefault();
  bgDropzone.classList.add('dragover');
}));
['dragleave', 'drop'].forEach(ev => bgDropzone.addEventListener(ev, e => {
  e.preventDefault();
  bgDropzone.classList.remove('dragover');
}));
bgDropzone.addEventListener('drop', e => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) handleBgFile(f);
});

/* ───────────────────────── Cross-tab storage sync ───────────────────────── */

function bgIdentityKey(bg) {
  return bg ? [bg.source, bg.url, bg.fileName, bg.kind, bg.mediaVersion].join('|') : '';
}

window.addEventListener('storage', e => {
  if (e.key !== STATE_KEY && e.key !== null) return;
  if (drag || capturing) return;
  clearTimeout(saveTimer);

  const prevBgKey = bgIdentityKey(state.background);
  if (e.newValue === null) {
    state = normalizeState(structuredClone(DEFAULT_STATE));
    chordMap = null;
    closeSuggestions();
    exitHints(false);
    setEditing(false);
    resetMediaRuntimeState();
    applyOrder();
    renderLinks();
    applyStylesAndLayout();
    if (overlay.classList.contains('open')) syncSettingsUI();
    if (helpOverlay.classList.contains('open')) renderHelp();
    return;
  }

  let parsed;
  try { parsed = JSON.parse(e.newValue); } catch (_) { return; }
  if (!isPlainObj(parsed)) return;

  state = normalizeState(deepMerge(structuredClone(DEFAULT_STATE), parsed));
  chordMap = null;
  if (!powerOn() || !state.keyboard.suggestions) closeSuggestions();
  if (!powerOn() || !state.keyboard.hints) exitHints(false);
  if (!isFree() && isEditing()) setEditing(false);

  applyOrder();
  renderLinks();
  applyStylesAndLayout();

  if (bgIdentityKey(state.background) !== prevBgKey) {
    restoreBackground();
  } else {
    syncBgVideoPlayback();
    updateVideoSampleLoop();
  }

  if (overlay.classList.contains('open')) syncSettingsUI();
  if (helpOverlay.classList.contains('open')) renderHelp();
});

/* ───────────────────────── Init ───────────────────────── */

renderLinks();
applyOrder();
applyStylesAndLayout();
restoreBackground();

// Positions saved while free mode was buggy are unreliable: re-seed them once
// from the current stack layout.
if (isFree() && !state.freeSeeded) {
  Object.assign(state.freeCoords, measureStackCenters());
  state.freeSeeded = true;
  saveState();
  placeAll();
}

setInterval(updateClock, 1000);
