import { expect, test } from "@playwright/test";
import { JSDOM } from "jsdom";
import { buildSync } from "esbuild";
import path from "node:path";

const GLOBALS = [
  "window",
  "self",
  "document",
  "Element",
  "HTMLElement",
  "HTMLInputElement",
  "Node",
  "navigator",
  "DocumentFragment",
  "Document",
  "CharacterData",
  "DocumentType",
  "NodeList",
  "HTMLCollection",
  "SVGElement",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "MutationObserver",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
];

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

// Block "src-block" is order 2 under "parent" on page "source-page".
const setup = ({ existingPage }: { existingPage?: string } = {}) => {
  // Blueprint's Portal picks document.body when it is first loaded. Another
  // suite may have loaded it against its own JSDOM window, so start fresh.
  for (const id of Object.keys(require.cache)) {
    if (/node_modules[\\/](react|react-dom|scheduler|@blueprintjs)[\\/]/.test(id))
      delete require.cache[id];
  }
  const cachedModules = new Set(Object.keys(require.cache));
  const dom = new JSDOM('<textarea id="editing-block"></textarea>', {
    pretendToBeVisual: true,
    url: "https://roamresearch.com",
  });
  const previous = new Map(
    GLOBALS.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  );
  GLOBALS.forEach((key) =>
    Object.defineProperty(globalThis, key, {
      configurable: true,
      value: dom.window[key],
    })
  );
  const React = require("react");
  const ReactDOM = require("react-dom");
  const calls: string[] = [];
  const pad = (n: number) => String(n).padStart(2, "0");
  dom.window.roamAlphaAPI = {
    util: {
      dateToPageTitle: (d: Date) =>
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    },
    moveBlock: async ({
      location,
      block,
    }: {
      location: Record<string, unknown>;
      block: { uid: string };
    }) => {
      calls.push(`move ${block.uid} -> ${location["parent-uid"]}@${location.order}`);
    },
  };
  const compiled = buildSync({
    entryPoints: [path.resolve(__dirname, "../src/features/moveToDate.tsx")],
    bundle: true,
    platform: "node",
    format: "cjs",
    write: false,
    external: ["react", "react-dom", "@blueprintjs/core", "roamjs-components/*"],
  });
  const module = {
    exports: {} as { promptMoveToDate: (uids: string[]) => void },
  };
  let unmount: () => void = () => undefined;
  const customRequire = (id: string): unknown => {
    if (id.endsWith("/parseNlpDate"))
      return {
        parse: (text: string) =>
          text === "dec 10"
            ? [{ start: { date: () => new Date(2026, 11, 10, 12) } }]
            : [],
      };
    if (id.endsWith("/getPageUidByPageTitle"))
      return (title: string) => (title === existingPage ? "target-page" : "");
    if (id.endsWith("/createPage"))
      return async ({ title }: { title: string }) => {
        calls.push(`createPage ${title}`);
        return "target-page";
      };
    if (id.endsWith("/getPageUidByBlockUid")) return () => "source-page";
    if (id.endsWith("/getParentUidByBlockUid")) return () => "parent";
    if (id.endsWith("/getOrderByBlockUid")) return () => 2;
    if (id.endsWith("/createBlock"))
      return async ({
        parentUid,
        order,
        node,
      }: {
        parentUid: string;
        order: number;
        node: { text: string };
      }) => {
        calls.push(`ref ${parentUid}@${order} ${node.text}`);
      };
    if (id.endsWith("/Toast"))
      return {
        render: ({ content }: { content: string }) => calls.push(`toast ${content}`),
      };
    if (id.endsWith("/renderOverlay"))
      return ({
        Overlay,
        props,
      }: {
        Overlay: unknown;
        props: Record<string, unknown>;
      }) => {
        const mount = dom.window.document.createElement("div");
        dom.window.document.body.appendChild(mount);
        unmount = () => {
          ReactDOM.unmountComponentAtNode(mount);
          mount.remove();
        };
        ReactDOM.render(
          React.createElement(Overlay, { ...props, isOpen: true, onClose: unmount }),
          mount
        );
      };
    return require(id);
  };
  new Function("require", "module", "exports", compiled.outputFiles[0].text)(
    customRequire,
    module,
    module.exports
  );
  const document = dom.window.document;
  const input = () =>
    document.querySelector<HTMLInputElement>(".bp3-dialog input.bp3-input");
  const preview = () =>
    input()?.closest(".bp3-dialog-body")?.querySelector("div:last-child")
      ?.textContent;
  const type = (value: string) => {
    const el = input()!;
    const setter = Object.getOwnPropertyDescriptor(
      dom.window.HTMLInputElement.prototype,
      "value"
    )!.set!;
    setter.call(el, value);
    el.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  };
  const enter = () =>
    input()!.dispatchEvent(
      new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
  return {
    dom,
    calls,
    input,
    preview,
    type,
    enter,
    open: module.exports.promptMoveToDate,
    async cleanup() {
      unmount();
      await tick(20);
      for (const key of GLOBALS) {
        const descriptor = previous.get(key);
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
      dom.window.close();
      for (const id of Object.keys(require.cache)) {
        if (!cachedModules.has(id)) delete require.cache[id];
      }
    },
  };
};

const tomorrowTitle = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

test("opens focused on the input with tomorrow previewed; Enter moves to the top and leaves a ref", async () => {
  const t = setup();
  try {
    t.dom.window.document.getElementById("editing-block")!.focus();
    t.open(["src-block"]);
    await tick(400);
    expect(t.dom.window.document.activeElement).toBe(t.input());
    expect(t.preview()).toContain(tomorrowTitle());
    expect(t.preview()).toContain("tomorrow");

    t.enter();
    await tick(20);
    expect(t.calls).toEqual([
      `createPage ${tomorrowTitle()}`,
      "ref parent@2 ((src-block))",
      "move src-block -> target-page@0",
      `toast Moved to ${tomorrowTitle()}`,
    ]);
    expect(t.input()).toBeNull();
  } finally {
    await t.cleanup();
  }
});

test("typed dates preview live, and unreadable ones cannot be submitted", async () => {
  const t = setup({ existingPage: "2026-12-10" });
  try {
    t.open(["a", "b"]);
    await tick(400);
    t.type("+10");
    expect(t.preview()).toContain("in 10 days");
    t.type("nonsense");
    expect(t.preview()).toBe("Can't read that date");
    t.enter();
    await tick(20);
    expect(t.calls).toEqual([]);

    t.type("dec 10");
    expect(t.preview()).toContain("2026-12-10");
    t.enter();
    await tick(20);
    expect(t.calls).toEqual([
      "ref parent@2 ((a))",
      "move a -> target-page@0",
      "ref parent@2 ((b))",
      "move b -> target-page@1",
      "toast Moved to 2026-12-10",
    ]);
  } finally {
    await t.cleanup();
  }
});
