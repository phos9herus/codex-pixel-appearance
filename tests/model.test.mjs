import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = [
  readFileSync(join(root, "vendor", "pixel-engine.js"), "utf8"),
  readFileSync(join(root, "src", "appearance-model.js"), "utf8"),
  "globalThis.__pixelModel = {",
  "  pixelClamp, pixelNormalizeConfig, pixelResolveAppearance, pixelBuildCss,",
  "  pixelClassifyReview, pixelReviewAnimation, pixelParseGradientTargets,",
  "  pixelSafeImageSource, pixelDeriveGradientEnd,",
  "  pixelComposerWaveSpec,",
  "  appearanceParseColor, appearancePaintPreview",
  "};",
].join("\n");
const context = { console, Float32Array, Uint8Array, Uint32Array, Math, Number, JSON, WeakMap };
vm.createContext(context);
vm.runInContext(source, context);
const model = context.__pixelModel;

test("configuration is clamped and unknown enum values fall back safely", () => {
  const normalized = model.pixelNormalizeConfig({
    theme: "unknown",
    animation: "bad",
    pixelSize: 999,
    pixelRadius: -4,
    blur: "not-a-number",
    mainColor: "red; body{display:none}",
    staticImage: 42,
  });
  assert.equal(normalized.theme, "pixel");
  assert.equal(normalized.animation, "ripple");
  assert.equal(normalized.pixelSize, 32);
  assert.equal(normalized.pixelRadius, 0);
  assert.equal(normalized.blur, 12);
  assert.equal(normalized.mainColor, "#4D6BFE");
  assert.equal(normalized.staticImage, "");
});

test("custom palette resolves the chosen colours", () => {
  const config = model.pixelNormalizeConfig({
    theme: "pixel",
    palette: "custom",
    mainColor: "#112233",
    backgroundColor: "#040506",
  });
  const effective = model.pixelResolveAppearance(config, true);
  assert.equal(effective.mainColor, "#112233");
  assert.equal(effective.backgroundColor, "#040506");
  assert.equal(effective.dark, true);
});

test("explicit theme background overrides a palette while its main colour remains", () => {
  const config = model.pixelNormalizeConfig({
    palette: "paper",
    mainColor: "#112233",
    backgroundColor: "#000000",
  });
  const effective = model.pixelResolveAppearance(config, true);
  assert.equal(effective.mainColor, "#4338CA");
  assert.equal(effective.backgroundColor, "#000000");
  assert.equal(effective.dark, true);
});

test("an empty theme background falls back to the palette background", () => {
  const config = model.pixelNormalizeConfig({
    palette: "paper",
    mainColor: "#112233",
    backgroundColor: "",
  });
  const effective = model.pixelResolveAppearance(config, true);
  assert.equal(effective.mainColor, "#4338CA");
  assert.equal(effective.backgroundColor, "#F7F4EC");
  assert.equal(effective.autoBackground, false);
});

test("generated CSS is scoped and keeps external image sources escaped", () => {
  const config = model.pixelNormalizeConfig({
    theme: "static",
    palette: "custom",
    mainColor: "#22D3EE",
    backgroundColor: "#0B1020",
    staticImage: 'https://example.test/a".png',
  });
  const effective = model.pixelResolveAppearance(config, true);
  const css = model.pixelBuildCss(config, effective);
  assert.match(css, /html\[data-codex-plus-ext-theme="codex-pixel-appearance"\]/u);
  assert.match(css, /\[data-composer-surface-variant\]/u);
  assert.match(css, /--composer-layout-surface-fill:/u);
  assert.match(css, /\[data-codex-composer-root\]\[data-composer-placement="home"\] \[data-composer-surface-variant\]/u);
  assert.match(css, /main\[data-codex-history-swipe-page="true"\]/u);
  assert.match(css, /main\[data-app-shell-main-surface\]/u);
  assert.match(css, /\[data-app-shell-surface-backing="true"\]/u);
  assert.match(css, /:has\(\[data-request-input-activity-root="true"\]\)/u);
  assert.match(css, /div:has\(> \[data-thread-scroll-footer="true"\]\)::before/u);
  assert.match(css, /\[data-thread-scroll-footer="true"\]::after/u);
  assert.match(css, /\[data-app-shell-main-pane="true"\]/u);
  assert.doesNotMatch(css, /body\{display:none\}/iu);
  assert.equal(model.pixelSafeImageSource(config.staticImage, "fallback"), config.staticImage);
});

test("native theme emits no override CSS", () => {
  const config = model.pixelNormalizeConfig({ theme: "native" });
  const effective = model.pixelResolveAppearance(config, true);
  assert.equal(model.pixelBuildCss(config, effective), "");
});

test("glass canvas opacity is configurable while transparent canvas stays clear", () => {
  const glass = model.pixelNormalizeConfig({
    theme: "pixel",
    palette: "custom",
    mainColor: "#22D3EE",
    backgroundColor: "#0B1020",
    canvasStyle: "glass",
    canvasOpacity: 0.68,
  });
  const glassCss = model.pixelBuildCss(glass, model.pixelResolveAppearance(glass, true));
  assert.match(glassCss, /background-color: rgba\(11, 16, 32, 0\.68\) !important;/u);

  const transparent = model.pixelNormalizeConfig({
    ...glass,
    canvasStyle: "transparent",
  });
  const transparentCss = model.pixelBuildCss(
    transparent,
    model.pixelResolveAppearance(transparent, true),
  );
  assert.match(transparentCss, /background-color: rgba\(11, 16, 32, 0\) !important;/u);
});

test("manifest exposes canvas opacity and keeps settings in a readable grouped order", () => {
  const manifest = JSON.parse(readFileSync(join(root, "extension.manifest.json"), "utf8"));
  const keys = Object.keys(manifest.config);
  assert.equal(manifest.config.canvasOpacity.type, "number");
  assert.equal(manifest.config.canvasOpacity.default, 0.34);
  assert.deepEqual(keys, [
    "theme", "palette", "mainColor", "backgroundColor",
    "animation", "pixelSize", "pixelStyle", "pixelRadius",
    "gradientMode", "gradientPreset", "gradientFrom", "gradientTo",
    "gradientAngle", "gradientStrength",
    "responseRadius", "haloStyle", "trailStrength",
    "composerWaveMode", "waveDamping",
    "reviewSubTheme",
    "staticImage", "staticBlur", "staticDim",
    "canvasStyle", "canvasOpacity",
    "sidebarStyle", "sidebarColor", "sidebarOpacity",
    "composerStyle", "composerColor", "composerOpacity",
    "blur",
  ]);
});

test("gradient target JSON accepts only known targets and directions", () => {
  const targets = model.pixelParseGradientTargets(JSON.stringify({
    ripple: "radial",
    rain: "vertical",
    halo: "bogus",
    script: "radial",
  }));
  assert.deepEqual(JSON.parse(JSON.stringify(targets)), {
    ripple: "radial",
    rain: "vertical",
  });
});

test("review classification recognizes code and maps all kinds to a painter", () => {
  const code = model.pixelClassifyReview({
    text: "Please debug this TypeScript function and inspect the compile error. const example = import value",
    codeBlocks: 2,
    questions: 0,
  }, "auto");
  assert.equal(code, "code");
  assert.deepEqual(
    ["code", "investigate", "create", "discuss"].map(model.pixelReviewAnimation),
    ["pulse", "ripple", "aurora", "rain"],
  );
  assert.equal(model.pixelClassifyReview({}, "create"), "create");
});

test("caret composer waves are circles at the caret while whole-card waves are rectangles", () => {
  const rect = { left: 100, top: 200, width: 300, height: 80 };
  const atCaret = model.pixelComposerWaveSpec(
    "caret",
    rect,
    { x: 187, y: 236 },
    { x: 10, y: 20 },
  );
  assert.equal(atCaret.wave.kind, "circle");
  assert.equal(atCaret.wave.x, 187);
  assert.equal(atCaret.wave.y, 236);
  assert.equal("halfW" in atCaret.wave, false);

  const clickFallback = model.pixelComposerWaveSpec(
    "caret",
    rect,
    null,
    { x: 271, y: 248 },
  );
  assert.equal(clickFallback.wave.kind, "circle");
  assert.equal(clickFallback.wave.x, 271);
  assert.equal(clickFallback.wave.y, 248);

  const whole = model.pixelComposerWaveSpec("whole", rect, { x: 187, y: 236 });
  assert.equal(whole.wave.kind, "rect");
  assert.equal(whole.wave.x, 250);
  assert.equal(whole.wave.y, 240);
  assert.equal(whole.wave.halfW, 150);
  assert.equal(whole.wave.halfH, 40);
});

test("the vendored pixel painter still produces a complete raster frame", () => {
  const pixels = new Uint8ClampedArray(24 * 16 * 4);
  const fakeCanvas = {
    width: 24,
    height: 16,
    getContext() {
      return {
        createImageData(width, height) {
          return { data: new Uint8ClampedArray(width * height * 4), width, height };
        },
        putImageData() {},
        clearRect() {},
        drawImage() {},
        fillRect() {},
        save() {},
        restore() {},
        beginPath() {},
        roundRect() {},
        fill() {},
        set imageSmoothingEnabled(value) {},
        set fillStyle(value) {
          if (typeof value === "string") pixels.fill(1);
        },
      };
    },
  };
  assert.doesNotThrow(() => model.appearancePaintPreview(fakeCanvas, {
    mainColor: "#22D3EE",
    backgroundColor: "#0B1020",
    animation: "ripple",
    time: 1.25,
    cell: 4,
  }));
});
