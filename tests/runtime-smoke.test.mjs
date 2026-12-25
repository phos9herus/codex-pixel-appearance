import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const renderer = readFileSync(join(root, "renderer.js"), "utf8");

function makeElement(tagName) {
  const attributes = new Map();
  const element = {
    tagName: tagName.toUpperCase(),
    id: "",
    hidden: false,
    isConnected: false,
    style: {},
    textContent: "",
    removed: false,
    classList: {
      contains() { return false; },
      add() {},
      remove() {},
    },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    getAttribute(name) { return attributes.has(name) ? attributes.get(name) : null; },
    hasAttribute(name) { return attributes.has(name); },
    removeAttribute(name) { attributes.delete(name); },
    append(...nodes) {
      for (const node of nodes) node.parent = element;
    },
    prepend(...nodes) {
      for (const node of nodes) node.parent = element;
    },
    insertBefore(node) {
      node.parent = element;
    },
    remove() {
      element.removed = true;
      element.isConnected = false;
      if (element.parent?.children) {
        const index = element.parent.children.indexOf(element);
        if (index >= 0) element.parent.children.splice(index, 1);
      }
    },
    getBoundingClientRect() {
      return { x: 0, y: 0, top: 0, left: 0, width: 100, height: 40, right: 100, bottom: 40 };
    },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    removeEventListener() {},
  };
  Object.defineProperty(element, "isConnected", {
    get() { return !element.removed && Boolean(element.parent); },
    set(value) { element._connected = value; },
  });
  return element;
}

function loadExtension(overrides = {}) {
  const rootElement = makeElement("html");
  const head = makeElement("head");
  const body = makeElement("body");
  rootElement.children = [head, body];
  head.children = [];
  body.children = [];
  head.parent = rootElement;
  body.parent = rootElement;
  const created = [];
  const document = {
    documentElement: rootElement,
    head,
    body,
    hidden: false,
    createElement(tagName) {
      const element = makeElement(tagName);
      created.push(element);
      return element;
    },
    getElementById(id) {
      return [rootElement, head, body, ...created].find((element) => element.id === id && !element.removed) || null;
    },
    querySelector() { return null; },
    getSelection() { return null; },
    addEventListener() {},
    removeEventListener() {},
  };
  head.append = (...nodes) => {
    for (const node of nodes) {
      node.parent = head;
      if (!head.children.includes(node)) head.children.push(node);
    }
  };
  body.prepend = (...nodes) => {
    for (const node of nodes) {
      node.parent = body;
      if (!body.children.includes(node)) body.children.unshift(node);
    }
  };
  body.insertBefore = (node) => {
    node.parent = body;
    if (!body.children.includes(node)) body.children.push(node);
  };
  const listeners = new Map();
  const window = {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    addEventListener(type, handler) { listeners.set(`${type}:${handler.name}`, handler); },
    removeEventListener(type, handler) { listeners.delete(`${type}:${handler.name}`); },
  };
  const media = {
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  };
  let captured = null;
  const context = {
    console,
    document,
    window,
    Node: { TEXT_NODE: 3 },
    getComputedStyle() { return { backgroundColor: "rgb(20, 20, 20)" }; },
    matchMedia() { return media; },
    requestAnimationFrame() { return 1; },
    cancelAnimationFrame() {},
    performance: { now: () => 1000 },
    setTimeout,
    clearTimeout,
    Float32Array,
    Uint8Array,
    Uint32Array,
    Uint8ClampedArray,
    WeakMap,
    WeakSet,
    codexPlus: {
      extension(apply) { captured = apply; },
    },
    ...overrides,
  };
  vm.createContext(context);
  vm.runInContext(renderer, context);
  assert.equal(typeof captured, "function");
  return { captured, document, rootElement, created, listeners };
}

test("static theme mounts, restores, and removes its own nodes", () => {
  const harness = loadExtension();
  let cleanup = null;
  const ctx = {
    config: {
      theme: "static",
      palette: "custom",
      mainColor: "#22D3EE",
      backgroundColor: "#0B1020",
    },
    asset() {
      return "data:image/svg+xml;base64,PHN2Zy8+";
    },
    effect(factory) {
      cleanup = factory();
      return () => cleanup?.();
    },
    onScan() {
      return () => {};
    },
    setInterval() {
      return () => {};
    },
  };
  assert.doesNotThrow(() => harness.captured(ctx));
  assert.equal(harness.rootElement.getAttribute("data-codex-plus-ext-theme"), "codex-pixel-appearance");
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-style")?.isConnected, true);
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-static")?.isConnected, true);
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-canvas")?.style.display, "none");
  assert.equal(typeof cleanup, "function");
  cleanup();
  assert.equal(harness.rootElement.getAttribute("data-codex-plus-ext-theme"), null);
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-style"), null);
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-static"), null);
});

test("native theme is a no-op and leaves Codex styling untouched", () => {
  const harness = loadExtension();
  const ctx = {
    config: { theme: "native" },
    asset() { return ""; },
    effect(factory) {
      const cleanup = factory();
      assert.equal(typeof cleanup, "function");
      cleanup();
      return () => {};
    },
    onScan() { return () => {}; },
    setInterval() { return () => {}; },
  };
  assert.doesNotThrow(() => harness.captured(ctx));
  assert.equal(harness.rootElement.getAttribute("data-codex-plus-ext-theme"), null);
  assert.equal(harness.document.getElementById("codex-plus-ext-codex-pixel-appearance-style"), null);
});
