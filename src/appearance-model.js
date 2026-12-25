/*
 * Host-independent settings and CSS model for the Codex++ runtime.
 * The pixel painter itself is vendored from dsh-pixel-appearance.
 */

const PIXEL_EXTENSION_ID = "codex-pixel-appearance";
const PIXEL_THEME_ATTRIBUTE = "data-codex-plus-ext-theme";
const PIXEL_PALETTE_PRESETS = [
  { id: "auto", main: "#4D6BFE", background: "" },
  { id: "deepsea", main: "#4D6BFE", background: "#151517" },
  { id: "neon", main: "#22D3EE", background: "#0B1020" },
  { id: "sunset", main: "#F59E0B", background: "#2A1320" },
  { id: "forest", main: "#34D399", background: "#0F1F1A" },
  { id: "paper", main: "#4338CA", background: "#F7F4EC" },
  { id: "custom", main: null, background: null },
];
const PIXEL_GRADIENT_PRESETS = [
  { id: "auto", from: null, to: null },
  { id: "neon", from: "#22D3EE", to: "#A855F7" },
  { id: "sunset", from: "#F59E0B", to: "#F43F5E" },
  { id: "ice", from: "#7DD3FC", to: "#6366F1" },
  { id: "aurora", from: "#34D399", to: "#818CF8" },
];
const PIXEL_DEFAULTS = Object.freeze({
  theme: "pixel",
  palette: "custom",
  mainColor: "#4D6BFE",
  backgroundColor: "",
  animation: "ripple",
  pixelSize: 10,
  pixelStyle: "square",
  pixelRadius: 0.25,
  gradientMode: "off",
  gradientPreset: "auto",
  gradientFrom: "",
  gradientTo: "",
  gradientAngle: 135,
  gradientStrength: 1,
  gradientTargets: "",
  composerStyle: "glass",
  composerColor: "",
  composerOpacity: 0.72,
  sidebarStyle: "glass",
  sidebarColor: "",
  sidebarOpacity: 0.6,
  blur: 12,
  canvasStyle: "glass",
  canvasOpacity: 0.34,
  responseRadius: 180,
  haloStyle: "static",
  trailStrength: 0,
  composerWaveMode: "whole",
  waveDamping: 0,
  reviewSubTheme: "auto",
  staticImage: "",
  staticBlur: 12,
  staticDim: 0.2,
});

function pixelClamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pixelNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return pixelClamp(number, min, max);
}

function pixelIsHex(value) {
  return typeof value === "string" && /^#[0-9a-f]{3,8}$/iu.test(value.trim());
}

function pixelChoice(value, choices, fallback) {
  return choices.includes(value) ? value : fallback;
}

function pixelNormalizeConfig(raw) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    theme: pixelChoice(source.theme, ["native", "pixel", "response", "static", "review"], PIXEL_DEFAULTS.theme),
    palette: pixelChoice(source.palette, ["auto", "deepsea", "neon", "sunset", "forest", "paper", "custom"], PIXEL_DEFAULTS.palette),
    mainColor: pixelIsHex(source.mainColor) ? source.mainColor.trim() : PIXEL_DEFAULTS.mainColor,
    backgroundColor: pixelIsHex(source.backgroundColor) ? source.backgroundColor.trim() : "",
    animation: pixelChoice(source.animation, ["ripple", "rain", "aurora", "pulse"], PIXEL_DEFAULTS.animation),
    pixelSize: pixelNumber(source.pixelSize, PIXEL_DEFAULTS.pixelSize, 6, 32),
    pixelStyle: pixelChoice(source.pixelStyle, ["square", "rounded"], PIXEL_DEFAULTS.pixelStyle),
    pixelRadius: pixelNumber(source.pixelRadius, PIXEL_DEFAULTS.pixelRadius, 0, 0.5),
    gradientMode: pixelChoice(source.gradientMode, ["off", "universal", "custom"], "off"),
    gradientPreset: pixelChoice(source.gradientPreset, ["auto", "neon", "sunset", "ice", "aurora", "custom"], "auto"),
    gradientFrom: pixelIsHex(source.gradientFrom) ? source.gradientFrom.trim() : "",
    gradientTo: pixelIsHex(source.gradientTo) ? source.gradientTo.trim() : "",
    gradientAngle: pixelNumber(source.gradientAngle, 135, 0, 360),
    gradientStrength: pixelNumber(source.gradientStrength, 1, 0, 1),
    gradientTargets: typeof source.gradientTargets === "string" ? source.gradientTargets.slice(0, 4000) : "",
    composerStyle: pixelChoice(source.composerStyle, ["native", "glass", "transparent"], "glass"),
    composerColor: pixelIsHex(source.composerColor) ? source.composerColor.trim() : "",
    composerOpacity: pixelNumber(source.composerOpacity, 0.72, 0, 1),
    sidebarStyle: pixelChoice(source.sidebarStyle, ["native", "glass", "transparent"], "glass"),
    sidebarColor: pixelIsHex(source.sidebarColor) ? source.sidebarColor.trim() : "",
    sidebarOpacity: pixelNumber(source.sidebarOpacity, 0.6, 0, 1),
    blur: pixelNumber(source.blur, 12, 0, 40),
    canvasStyle: pixelChoice(source.canvasStyle, ["glass", "transparent"], "glass"),
    canvasOpacity: pixelNumber(source.canvasOpacity, 0.34, 0, 1),
    responseRadius: pixelNumber(source.responseRadius, 180, 40, 400),
    haloStyle: pixelChoice(source.haloStyle, ["static", "dynamic"], "static"),
    trailStrength: pixelNumber(source.trailStrength, 0, 0, 1),
    composerWaveMode: pixelChoice(source.composerWaveMode, ["whole", "caret"], "whole"),
    waveDamping: pixelNumber(source.waveDamping, 0, 0, 1),
    reviewSubTheme: pixelChoice(source.reviewSubTheme, ["auto", "code", "investigate", "create", "discuss"], "auto"),
    staticImage: typeof source.staticImage === "string" ? source.staticImage.trim().slice(0, 100000) : "",
    staticBlur: pixelNumber(source.staticBlur, 12, 0, 40),
    staticDim: pixelNumber(source.staticDim, 0.2, 0, 0.8),
  };
}

function pixelDeriveGradientEnd(mainColor) {
  const color = appearanceParseColor(mainColor) || appearanceParseColor("#4D6BFE");
  const red = color.r / 255;
  const green = color.g / 255;
  const blue = color.b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (max !== min) {
    const delta = max - min;
    saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === red) hue = ((green - blue) / delta + (green < blue ? 6 : 0)) / 6;
    else if (max === green) hue = ((blue - red) / delta + 2) / 6;
    else hue = ((red - green) / delta + 4) / 6;
  }
  hue = (hue + 42 / 360) % 1;
  saturation = pixelClamp(saturation * 0.92 + 0.06, 0.35, 0.9);
  const light = pixelClamp(lightness + 0.09, 0.35, 0.84);
  const hueToChannel = (p, q, t) => {
    let value = t;
    if (value < 0) value += 1;
    if (value > 1) value -= 1;
    if (value < 1 / 6) return p + (q - p) * 6 * value;
    if (value < 1 / 2) return q;
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
    return p;
  };
  let channels;
  if (saturation === 0) {
    channels = [light, light, light];
  } else {
    const q = light < 0.5 ? light * (1 + saturation) : light + saturation - light * saturation;
    const p = 2 * light - q;
    channels = [
      hueToChannel(p, q, hue + 1 / 3),
      hueToChannel(p, q, hue),
      hueToChannel(p, q, hue - 1 / 3),
    ];
  }
  return `#${channels.map((channel) => {
    const value = Math.round(pixelClamp(channel, 0, 1) * 255).toString(16);
    return value.length < 2 ? `0${value}` : value;
  }).join("").toUpperCase()}`;
}

function pixelParseGradientTargets(raw) {
  const targets = {};
  if (typeof raw !== "string" || raw.trim() === "") return targets;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return targets;
    for (const id of ["ripple", "rain", "aurora", "pulse", "halo", "waves", "trail"]) {
      const value = parsed[id];
      if (["horizontal", "vertical", "radial", "off", "auto"].includes(value)) targets[id] = value;
    }
  } catch {
    return {};
  }
  return targets;
}

function pixelResolveGradient(config, mainColor) {
  if (config.gradientMode !== "universal" && config.gradientMode !== "custom") return null;
  const base = pixelIsHex(mainColor) ? mainColor : PIXEL_DEFAULTS.mainColor;
  let from = base;
  let to = pixelDeriveGradientEnd(base);
  if (config.gradientPreset === "custom") {
    from = pixelIsHex(config.gradientFrom) ? config.gradientFrom : base;
    to = pixelIsHex(config.gradientTo) ? config.gradientTo : pixelDeriveGradientEnd(base);
  } else {
    const preset = PIXEL_GRADIENT_PRESETS.find((item) => item.id === config.gradientPreset);
    if (preset?.from && preset?.to) {
      from = preset.from;
      to = preset.to;
    }
  }
  return {
    mode: config.gradientMode,
    from,
    to,
    angle: config.gradientAngle,
    strength: config.gradientStrength,
    targets: pixelParseGradientTargets(config.gradientTargets),
  };
}

function pixelColorWithAlpha(value, opacity) {
  const parsed = appearanceParseColor(value);
  if (!parsed) return value;
  return `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${pixelClamp(Number(opacity) || 0, 0, 1)})`;
}

function pixelComponentFill(style, color, opacity, fallback) {
  if (style === "native") return null;
  if (style === "transparent") {
    return pixelColorWithAlpha(color || fallback, Math.min(pixelClamp(opacity, 0, 1), 0.35));
  }
  return pixelColorWithAlpha(color || fallback, pixelClamp(opacity, 0, 1));
}

function pixelResolveColors(config, dark) {
  const preset = PIXEL_PALETTE_PRESETS.find((item) => item.id === config.palette) || PIXEL_PALETTE_PRESETS.at(-1);
  const mainColor = preset.main || config.mainColor || "#4D6BFE";
  let backgroundColor = preset.background;
  let autoBackground = false;
  if (backgroundColor === null || backgroundColor === "") {
    if (config.palette === "auto") {
      backgroundColor = "";
    } else {
      backgroundColor = config.backgroundColor;
    }
  }
  if (!backgroundColor) {
    backgroundColor = dark ? "#151517" : "#FFFFFF";
    autoBackground = true;
  }
  return { mainColor, backgroundColor, autoBackground, dark: appearanceWantsDark(backgroundColor) };
}

function pixelResolveAppearance(config, dark) {
  const colors = pixelResolveColors(config, dark);
  const composerFill = pixelComponentFill(
    config.composerStyle,
    config.composerColor,
    config.composerOpacity,
    colors.backgroundColor,
  );
  let sidebarFill = pixelComponentFill(
    config.sidebarStyle,
    config.sidebarColor,
    config.sidebarOpacity,
    colors.backgroundColor,
  );
  if (sidebarFill === null && config.theme === "static") {
    sidebarFill = pixelColorWithAlpha(colors.backgroundColor, 0.42);
  }
  return {
    ...colors,
    composerFill,
    sidebarFill,
    blur: config.blur,
    canvasStyle: config.canvasStyle,
    canvasOpacity: config.canvasOpacity,
    pixelSize: config.pixelSize,
    pixelStyle: config.pixelStyle,
    pixelRadius: config.pixelRadius,
    responseRadius: config.responseRadius,
    haloStyle: config.haloStyle,
    trailStrength: config.trailStrength,
    composerWaveMode: config.composerWaveMode,
    waveDamping: config.waveDamping,
    staticBlur: config.staticBlur,
    staticDim: config.staticDim,
    gradient: pixelResolveGradient(config, colors.mainColor),
  };
}

function pixelSafeImageSource(value, fallback) {
  if (typeof value !== "string" || value.trim() === "") return fallback;
  const raw = value.trim();
  if (/^data:image\/(?:png|jpe?g|gif|webp|svg\+xml|avif);/iu.test(raw) || /^https?:\/\//iu.test(raw)) return raw;
  return fallback;
}

function pixelCssUrl(value) {
  const escaped = String(value).replace(/["\\\r\n]/gu, (character) => {
    if (character === '"') return "%22";
    if (character === "\\") return "%5C";
    return "";
  });
  return `url("${escaped}")`;
}

function pixelComposerWaveSpec(mode, rect, caret, fallbackPoint) {
  const left = Number(rect?.left) || 0;
  const top = Number(rect?.top) || 0;
  const width = Math.max(1, Number(rect?.width) || 1);
  const height = Math.max(1, Number(rect?.height) || 1);
  const center = { x: left + width / 2, y: top + height / 2 };
  if (mode === "caret") {
    const point = caret || fallbackPoint || center;
    return {
      wave: {
        kind: "circle",
        x: Number(point.x) || center.x,
        y: Number(point.y) || center.y,
      },
      strength: 0.72,
    };
  }
  return {
    wave: {
      kind: "rect",
      x: center.x,
      y: center.y,
      halfW: Math.max(1, width / 2),
      halfH: Math.max(1, height / 2),
      corner: 24,
    },
    strength: 0.86,
  };
}

function pixelBuildCss(config, effective) {
  if (config.theme === "native") return "";
  const scope = `html[${PIXEL_THEME_ATTRIBUTE}="${PIXEL_EXTENSION_ID}"]`;
  const canvas = `canvas[id="codex-plus-ext-${PIXEL_EXTENSION_ID}-canvas"]`;
  const staticLayer = `[data-codex-plus-ext-static="${PIXEL_EXTENSION_ID}"]`;
  const background = effective.backgroundColor;
  const rootAlpha = effective.canvasStyle === "transparent" ? 0 : effective.canvasOpacity;
  const sidebar = effective.sidebarFill;
  const composer = effective.composerFill;

  return `
    ${scope} {
      background: ${background} !important;
    }
    ${scope} body {
      background: transparent !important;
    }
    ${scope} #root {
      position: relative;
      z-index: 1;
      min-height: 100%;
      background-color: ${pixelColorWithAlpha(background, rootAlpha)} !important;
    }
    ${canvas} {
      position: fixed;
      inset: 0;
      display: block;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 0;
    }
    ${staticLayer} {
      position: fixed;
      inset: -80px;
      pointer-events: none;
      z-index: 0;
      background-position: center;
      background-size: cover;
      background-repeat: no-repeat;
    }
    ${staticLayer} > div {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, ${effective.staticDim});
    }
    ${scope} [data-app-shell-frame="true"],
    ${scope} [data-app-shell-workspace-row="true"],
    ${scope} [data-app-shell-workspace-row="true"] > :not(aside),
    ${scope} div:has(> main[data-codex-history-swipe-page="true"]),
    ${scope} main[data-codex-history-swipe-page="true"],
    ${scope} main[data-app-shell-main-surface],
    ${scope} [data-app-shell-surface-backing="true"],
    ${scope} main[data-app-shell-main-surface]::before,
    ${scope} main[data-app-shell-main-surface]::after,
    ${scope} [data-app-shell-surface-backing="true"]::before,
    ${scope} [data-app-shell-surface-backing="true"]::after,
    ${scope} main[data-app-shell-main-surface] :has([data-app-shell-main-pane="true"]),
    ${scope} main[data-app-shell-main-surface] :has([data-app-shell-active-page="true"]),
    ${scope} main[data-app-shell-main-surface] :has([data-request-input-activity-root="true"]),
    ${scope} [data-request-input-activity-root="true"] :has([data-thread-reading="measured"]),
    ${scope} [data-request-input-activity-root="true"]::before,
    ${scope} [data-request-input-activity-root="true"]::after,
    ${scope} div:has(> [data-thread-scroll-footer="true"])::before,
    ${scope} div:has(> [data-thread-scroll-footer="true"])::after,
    ${scope} [data-thread-scroll-footer="true"]::before,
    ${scope} [data-thread-scroll-footer="true"]::after,
    ${scope} div:has(> [data-app-shell-main-pane="true"]),
    ${scope} [data-app-shell-main-pane="true"],
    ${scope} div:has(> [data-app-shell-active-page="true"]),
    ${scope} [data-app-shell-active-page="true"],
    ${scope} div:has(> [data-request-input-activity-root="true"]),
    ${scope} [data-request-input-activity-root="true"],
    ${scope} [data-thread-reading],
    ${scope} [data-thread-reading] > div {
      background-color: transparent !important;
      background-image: none !important;
    }
    ${scope} div:has(> [data-thread-scroll-footer="true"])::before,
    ${scope} div:has(> [data-thread-scroll-footer="true"])::after,
    ${scope} [data-thread-scroll-footer="true"]::before,
    ${scope} [data-thread-scroll-footer="true"]::after {
      background: transparent !important;
      background-image: none !important;
      box-shadow: none !important;
      filter: none !important;
    }
    ${scope} aside.app-shell-left-panel {
      ${sidebar ? `background: ${sidebar} !important; backdrop-filter: blur(${effective.blur}px) saturate(1.12); -webkit-backdrop-filter: blur(${effective.blur}px) saturate(1.12);` : ""}
    }
    ${scope} [data-composer-surface-variant] {
      ${composer ? `background: ${composer} !important; backdrop-filter: blur(${effective.blur}px) saturate(1.08); -webkit-backdrop-filter: blur(${effective.blur}px) saturate(1.08); --composer-layout-surface-fill: ${composer} !important; --composer-layout-surface-backdrop-filter: blur(${effective.blur}px) saturate(1.08) !important;` : ""}
      border-color: rgba(128, 128, 128, .22);
      box-shadow: 0 12px 36px rgba(0, 0, 0, .08), inset 0 1px 0 rgba(255, 255, 255, .24);
    }
    ${scope} [data-codex-composer-root][data-composer-placement="home"] [data-composer-surface-variant] {
      background: transparent !important;
      border-color: transparent !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
    }
    ${scope} [data-codex-composer="true"] {
      background-color: transparent !important;
    }
    @media (prefers-reduced-motion: reduce) {
      ${staticLayer} {
        filter: none !important;
      }
    }
  `;
}

function pixelReviewAnimation(kind) {
  switch (kind) {
    case "code": return "pulse";
    case "investigate": return "ripple";
    case "create": return "aurora";
    case "discuss":
    default: return "rain";
  }
}

function pixelClassifyReview(sample, manualKind) {
  if (["code", "investigate", "create", "discuss"].includes(manualKind)) {
    return manualKind;
  }
  const source = sample && typeof sample === "object" ? sample : {};
  const text = String(source.text || "").toLowerCase();
  const count = (pattern) => (text.match(pattern) || []).length;
  const codeBlocks = Math.max(0, Number(source.codeBlocks) || 0);
  const questions = Math.max(0, Number(source.questions) || 0);
  const scores = {
    code: codeBlocks * 3 + count(/\b(code|function|class|import|export|compile|debug|program|script)\b/gu) * 0.9,
    investigate: count(/\b(search|find|read|grep|inspect|investigate|why|cause|analy[sz]e|diagnos\w*)\b/gu) * 1.15 + questions * 0.25,
    create: count(/\b(create|design|build|implement|write|draft|compose|make|generate|port|migrate)\b/gu) * 1.1,
    discuss: count(/\b(discuss|talk|chat|ask|question|opinion|think|explain|compare)\b/gu) * 0.9 + Math.min(2, text.length / 2500),
  };
  return Object.entries(scores).sort((left, right) => right[1] - left[1])[0][0];
}

function pixelSampleThread(root) {
  const container = root || (typeof document !== "undefined" ? document.querySelector('[data-thread-reading="measured"]') : null);
  if (!container) return { text: "", codeBlocks: 0, questions: 0 };
  let text = "";
  try {
    text = (container.innerText || container.textContent || "").slice(-20000);
  } catch {
    text = "";
  }
  return {
    text,
    codeBlocks: container.querySelectorAll("pre, code").length,
    questions: (text.match(/[?？]/gu) || []).length,
  };
}
