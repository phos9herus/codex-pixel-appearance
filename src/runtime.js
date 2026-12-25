/*
 * Codex++ host adapter.
 * All DOM nodes created here carry data-codex-plus-ext so Codex++ can exclude
 * them from its own page scans.
 */

codexPlus.extension((ctx) => {
  const config = pixelNormalizeConfig(ctx.config);
  let bundledStaticImage = "";
  try {
    bundledStaticImage = ctx.asset("assets/static-default.svg");
  } catch {
    bundledStaticImage = "";
  }
  ctx.effect(() => pixelStartRuntime(ctx, config, bundledStaticImage));
});

function pixelDetectDarkScheme() {
  const root = document.documentElement;
  const classes = root.classList;
  if (classes.contains("dark") || root.getAttribute("data-theme") === "dark" || root.style.colorScheme === "dark") {
    return true;
  }
  if (classes.contains("light") || root.getAttribute("data-theme") === "light" || root.style.colorScheme === "light") {
    return false;
  }
  const probe = document.querySelector('[data-app-shell-frame="true"]')
    || document.querySelector("aside.app-shell-left-panel");
  if (probe) {
    const rgb = getComputedStyle(probe).backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/u);
    if (rgb) {
      const luminance = (Number(rgb[1]) * 0.2126 + Number(rgb[2]) * 0.7152 + Number(rgb[3]) * 0.0722) / 255;
      return luminance < 0.45;
    }
  }
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}

function pixelStartRuntime(ctx, config, bundledStaticImage) {
  const root = document.documentElement;
  const styleId = `codex-plus-ext-${PIXEL_EXTENSION_ID}-style`;
  const canvasId = `codex-plus-ext-${PIXEL_EXTENSION_ID}-canvas`;
  const staticId = `codex-plus-ext-${PIXEL_EXTENSION_ID}-static`;
  const reducedQuery = typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  const previousAttribute = root.getAttribute(PIXEL_THEME_ATTRIBUTE);
  const removeCreatedNodes = () => {
    document.getElementById(styleId)?.remove();
    document.getElementById(canvasId)?.remove();
    document.getElementById(staticId)?.remove();
  };

  if (config.theme === "native") {
    removeCreatedNodes();
    if (previousAttribute === PIXEL_EXTENSION_ID) root.removeAttribute(PIXEL_THEME_ATTRIBUTE);
    return () => {};
  }

  const effective = pixelResolveAppearance(config, pixelDetectDarkScheme());
  root.setAttribute(PIXEL_THEME_ATTRIBUTE, PIXEL_EXTENSION_ID);

  const style = document.createElement("style");
  style.id = styleId;
  style.setAttribute("data-codex-plus-ext", PIXEL_EXTENSION_ID);
  style.textContent = pixelBuildCss(config, effective);
  (document.head || root).append(style);

  const canvas = document.createElement("canvas");
  canvas.id = canvasId;
  canvas.setAttribute("data-codex-plus-ext", PIXEL_EXTENSION_ID);
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = config.theme === "static";
  canvas.style.display = config.theme === "static" ? "none" : "block";

  const staticLayer = document.createElement("div");
  staticLayer.id = staticId;
  staticLayer.setAttribute("data-codex-plus-ext", PIXEL_EXTENSION_ID);
  staticLayer.setAttribute("data-codex-plus-ext-static", PIXEL_EXTENSION_ID);
  staticLayer.setAttribute("aria-hidden", "true");
  staticLayer.hidden = config.theme !== "static";
  staticLayer.style.display = config.theme === "static" ? "block" : "none";
  const staticDim = document.createElement("div");
  staticLayer.append(staticDim);

  const staticSource = pixelSafeImageSource(config.staticImage, bundledStaticImage);
  if (staticSource) {
    staticLayer.style.backgroundImage = pixelCssUrl(staticSource);
    staticLayer.style.filter = `blur(${config.staticBlur}px)`;
  }

  let disposed = false;
  let frameId = 0;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let startedAt = performance.now();
  let reviewAnimation = pixelReviewAnimation(
    pixelClassifyReview(pixelSampleThread(), config.reviewSubTheme),
  );
  const pointer = { x: 0, y: 0, inside: false };
  let pointerMovedAt = 0;
  let trailReset = true;
  let waves = [];
  let lastClassify = 0;

  const ensureNodes = () => {
    if (disposed) return;
    if (!style.isConnected) (document.head || root).append(style);
    if (!canvas.isConnected) document.body.prepend(canvas);
    if (!staticLayer.isConnected) document.body.insertBefore(staticLayer, canvas);
  };

  const resizeCanvas = () => {
    if (disposed) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(2, Math.round(window.innerWidth * ratio));
    const height = Math.max(2, Math.round(window.innerHeight * ratio));
    if (canvas.width === width && canvas.height === height) return;
    canvasWidth = width;
    canvasHeight = height;
    canvas.width = width;
    canvas.height = height;
  };

  const paintLooping = (now) => {
    const animation = config.theme === "review" ? reviewAnimation : config.animation;
    appearancePaintPreview(canvas, {
      mainColor: effective.mainColor,
      backgroundColor: effective.backgroundColor,
      animation,
      time: now / 1000,
      cell: Math.max(4, Math.round(effective.pixelSize * Math.min(2, window.devicePixelRatio || 1))),
      pixelStyle: effective.pixelStyle,
      pixelRadius: effective.pixelRadius,
      gradient: effective.gradient,
    });
  };

  const waveReach = (x, y) => {
    const edges = [
      Math.hypot(x, y),
      Math.hypot(window.innerWidth - x, y),
      Math.hypot(x, window.innerHeight - y),
      Math.hypot(window.innerWidth - x, window.innerHeight - y),
    ];
    return Math.max(1, ...edges) * (1 - 0.8 * effective.waveDamping);
  };

  const waveAmplitude = (radius, reach) => {
    if (radius > reach) return 0;
    const edge = Math.min(1, (reach - radius) / 120);
    if (edge <= 0) return 0;
    if (effective.waveDamping <= 0) return edge;
    const progress = pixelClamp(radius / reach, 0, 1);
    return edge * Math.pow(1 - progress, effective.waveDamping * 4);
  };

  const gradientSpan = (reach) => {
    let progress;
    if (effective.waveDamping <= 0) {
      progress = (reach - 24) / reach;
    } else {
      progress = 1 - Math.pow(0.2, 1 / (4 * effective.waveDamping));
    }
    return Math.max(1, reach * pixelClamp(progress, 0.05, 1));
  };

  const pushWave = (wave, strength = 0.9) => {
    if (reducedQuery?.matches) return;
    const now = performance.now();
    const maxEdge = Math.max(
      window.innerWidth,
      window.innerHeight,
      Math.hypot(window.innerWidth, window.innerHeight),
    );
    waves.push({
      ...wave,
      born: now,
      strength,
      reach: maxEdge * (1 - 0.8 * effective.waveDamping),
    });
    if (waves.length > 12) waves = waves.slice(-12);
  };

  const caretPoint = () => {
    try {
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) return null;
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width || rect.height) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      const probe = range.cloneRange();
      const node = selection.focusNode;
      const offset = selection.focusOffset;
      if (node?.nodeType === Node.TEXT_NODE) {
        if (offset < node.length) {
          probe.setStart(node, offset);
          probe.setEnd(node, Math.min(node.length, offset + 1));
        } else if (offset > 0) {
          probe.setStart(node, offset - 1);
          probe.setEnd(node, offset);
        }
      }
      const box = probe.getBoundingClientRect();
      return box.width || box.height
        ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        : null;
    } catch {
      return null;
    }
  };

  const composerWave = (target, fallbackPoint = null) => {
    const element = target?.nodeType === 1 ? target : target?.parentElement;
    const composer = element?.closest?.('[data-composer-surface-variant]');
    if (!composer) return;
    const rect = composer.getBoundingClientRect();
    const spec = pixelComposerWaveSpec(
      config.composerWaveMode,
      rect,
      caretPoint(),
      fallbackPoint,
    );
    pushWave(spec.wave, spec.strength);
  };

  const onPointerMove = (event) => {
    if (config.theme !== "response") return;
    const now = performance.now();
    if (!pointer.inside || now - pointerMovedAt > 120) trailReset = true;
    pointer.x = Number(event.clientX) || 0;
    pointer.y = Number(event.clientY) || 0;
    pointer.inside = true;
    pointerMovedAt = now;
  };

  const onPointerDown = (event) => {
    if (config.theme !== "response") return;
    const element = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
    const inComposer = Boolean(element?.closest?.('[data-composer-surface-variant]'));
    const point = {
      x: Number(event.clientX) || 0,
      y: Number(event.clientY) || 0,
    };
    if (!(inComposer && config.composerWaveMode === "caret")) {
      pushWave({ kind: "circle", ...point }, 0.95);
    }
    composerWave(event.target, point);
  };

  const onInput = (event) => {
    if (config.theme !== "response") return;
    composerWave(event.target);
  };

  const onPointerLeave = () => {
    pointer.inside = false;
    trailReset = true;
  };

  const paintReactive = (now) => {
    const reduced = Boolean(reducedQuery?.matches);
    const halos = [];
    if (pointer.inside) {
      const pulse = !reduced && effective.haloStyle === "dynamic"
        ? Math.sin((now / 1000 / 2.6) * Math.PI * 2)
        : 0;
      halos.push({
        x: pointer.x,
        y: pointer.y,
        radius: effective.responseRadius * (1 + pulse * 0.12),
        strength: 0.9 + pulse * 0.1,
      });
    }
    const localWaves = [];
    if (!reduced) {
      waves = waves.filter((wave) => {
        const age = now - wave.born;
        const radius = age * 0.52;
        if (radius > wave.reach) return false;
        const strength = wave.strength * waveAmplitude(radius, wave.reach);
        if (strength <= 0) return false;
        localWaves.push({
          ...wave,
          radius,
          width: 40,
          strength,
          gradientSpan: gradientSpan(wave.reach),
          kind: wave.kind === "rect" ? "rect" : "circle",
        });
        return true;
      });
    }
    const retention = effective.trailStrength <= 0
      ? 0
      : 250 + 1750 * effective.trailStrength;
    appearancePaintReactive(canvas, {
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: window.devicePixelRatio || 1,
      cell: effective.pixelSize,
      pixelStyle: effective.pixelStyle,
      pixelRadius: effective.pixelRadius,
      mainColor: effective.mainColor,
      backgroundColor: effective.backgroundColor,
      halos,
      waves: localWaves,
      trail: retention > 0 && !reduced
        ? {
            x: pointer.x,
            y: pointer.y,
            retention,
            now,
            active: pointer.inside,
            reset: trailReset,
          }
        : null,
      gradient: effective.gradient,
    });
    if (pointer.inside) trailReset = false;
  };

  const paint = (now) => {
    ensureNodes();
    if (config.theme === "static") return;
    resizeCanvas();
    if (config.theme === "response") paintReactive(now);
    else paintLooping(now);
  };

  const tick = (now) => {
    if (disposed) return;
    if (!document.hidden) paint(now);
    frameId = requestAnimationFrame(tick);
  };

  const restartMotion = () => {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (config.theme === "static") return;
    if (reducedQuery?.matches) {
      paint(performance.now());
      return;
    }
    frameId = requestAnimationFrame(tick);
  };

  const maybeClassify = (now, force = false) => {
    if (config.theme !== "review" || config.reviewSubTheme !== "auto") return;
    if (!force && now - lastClassify < 1200) return;
    lastClassify = now;
    const kind = pixelClassifyReview(pixelSampleThread(), "auto");
    reviewAnimation = pixelReviewAnimation(kind);
  };

  const onResize = () => paint(performance.now());

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true });
  window.addEventListener("input", onInput, { passive: true, capture: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("resize", onResize, { passive: true });
  reducedQuery?.addEventListener?.("change", restartMotion);

  ctx.onScan(ensureNodes, { phase: "light" });
  ctx.onScan(() => maybeClassify(performance.now(), true), { phase: "deferred" });
  ctx.setInterval(() => maybeClassify(performance.now()), 1500);

  ensureNodes();
  restartMotion();

  return () => {
    disposed = true;
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown, { capture: true });
    window.removeEventListener("input", onInput, { capture: true });
    window.removeEventListener("resize", onResize);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    reducedQuery?.removeEventListener?.("change", restartMotion);
    style.remove();
    canvas.remove();
    staticLayer.remove();
    if (root.getAttribute(PIXEL_THEME_ATTRIBUTE) === PIXEL_EXTENSION_ID) {
      root.removeAttribute(PIXEL_THEME_ATTRIBUTE);
    }
  };
}
