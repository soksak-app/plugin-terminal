import { startTerminal } from "./terminal.js";
import { SIDECAR } from "./view-sidecar.js";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isText = (value) => typeof value === "string" && value !== "";

// The form of each start value (core docs/spec/native-surfaces.md#view-surfaces, start values): params are the tab
// parameters or null, origin is {directory} with a directory or null, project is {root} or null, and declarations are the
// exposes of the plugin.
const START_FORM = {
  params: (value) => value !== undefined,
  origin: (value) => isRecord(value) && (value.directory === null || isText(value.directory)),
  project: (value) => value === null || (isRecord(value) && isText(value.id) && isText(value.root)),
  declarations: isRecord,
};

/** The frozen start values of the surface, which the host of the view injects before the page runs. */
export function startValues(windowRef = window) {
  const start = windowRef.sokSurface;
  if (start === null || typeof start !== "object" || !isText(start.surface)) {
    throw new Error(`the view of ${windowRef.location.host} has no start values: the host provides window.sokSurface {surface, params, origin, project, declarations, diagnostics} before the page runs`);
  }
  for (const [name, valid] of Object.entries(START_FORM)) {
    if (!valid(start[name])) {
      throw new Error(`the start values of the view of ${windowRef.location.host} are not {surface, params, origin, project, declarations}: ${name} is ${JSON.stringify(start[name]) ?? "undefined"}`);
    }
  }
  return start;
}

// 스크롤바는 네이티브 그림 위의 DOM overlay 다. 다른 플러그인이 건 탭 동작의 버튼은 overlay actions 에 놓인다(docs/spec/tab-actions.md). 뷰 오른쪽 가장자리에 놓는다. 네이티브 영역의 조상은 배경을 가질 수
// 없으므로(docs/spec/surface-composition.md) padding 은 변마다 overlay 띠로 칠한다. 크기는 터미널 설정이 정한다.
const css = `:host{display:block;height:100%;background:transparent;color:var(--fg);position:relative}#view{position:absolute;inset:0;outline:0;cursor:text}
#scrollbar{position:absolute;top:0;right:0;bottom:0}#scrollbar[hidden]{display:none}
.padding{position:absolute}.padding[hidden]{display:none}
#thumb{position:absolute;left:2px;right:2px;cursor:grab}#thumb[data-dragging]{cursor:grabbing}
#actions{position:absolute;top:6px;right:30px;display:flex;gap:4px;max-width:calc(100% - 36px);flex-wrap:wrap;justify-content:flex-end}
#actions[hidden]{display:none}
.action{font:12px/1.5 system-ui,sans-serif;color:var(--fg);background:var(--card);border:1px solid var(--edge);border-radius:6px;
padding:1px 8px;cursor:pointer;white-space:nowrap}
.action:hover{border-color:var(--rail)}.action:focus-visible{outline:2px solid var(--rail);outline-offset:1px}
.action:disabled{cursor:progress;opacity:.6}
.ended{font:12px/1.5 system-ui,sans-serif;color:var(--muted,var(--fg));background:var(--card);border:1px solid var(--edge);border-radius:6px;
padding:1px 8px;white-space:nowrap}`;

/** Mounts the terminal of one view into root: the composition of the declared region and overlays, and the terminal session. */
export async function mount(root, context) {
  root.innerHTML = `<style>${css}</style><div id="view" data-expose="terminal.view" tabindex="0"></div>` +
    `<div id="scrollbar" hidden><div id="thumb"></div></div>` +
    `<div id="actions" role="toolbar" aria-label="탭 동작" hidden></div>` +
    ["top", "right", "bottom", "left"].map((side) => `<div id="padding-${side}" class="padding" hidden></div>`).join("");
  const view = root.querySelector("#view");
  const scrollbar = { track: root.querySelector("#scrollbar"), thumb: root.querySelector("#thumb") };
  const actionBar = root.querySelector("#actions");
  const padding = Object.fromEntries(["top", "right", "bottom", "left"].map((side) => [side, root.querySelector(`#padding-${side}`)]));
  // The terminal creates the composition when its input handler exists, and gives that handler at the creation
  // (core docs/spec/surface-composition.md#page-api).
  let composition = null;
  // The composition is disposed once: the terminal detaches it when its start fails after the session opened, and the cleanup of
  // this mount detaches it again, so both calls take the one release.
  let disposing = null;
  const detachRegions = () => composition === null ? undefined : (disposing ??= composition.dispose());
  const attachImage = async (_view, name, { input }) => {
    composition = await context.composition.create({ regions: { view }, overlays: { scrollbar: scrollbar.track, actions: actionBar,
      "padding-top": padding.top, "padding-right": padding.right, "padding-bottom": padding.bottom, "padding-left": padding.left },
      input: { view: input } });
    // A restart of the session attaches the region again after the earlier composition was disposed (docs/spec/tab-launch.md).
    disposing = null;
    return composition.region(name);
  };
  const sidecar = context.runtime.sidecar(SIDECAR);
  let controller;
  try {
    controller = await startTerminal({ id: context.surfaceId, closing: context.closing, view, padding, attachImage,
      detachRegions, sidecar, scrollbar,
      expose: context.exposure, window, theme: context.runtime.theme, settings: context.runtime.settings,
      textSize: context.runtime.textSize, tab: context.tab, origin: context.origin, project: context.project,
      links: context.runtime.links,
      actions: { bar: actionBar },
      reportSurfaceError: (error) => context.status.report("error", error),
      diagnostics: context.diagnostics,
      clipboard: context.runtime.clipboard,
      runtime: { log: context.runtime.log, status: context.runtime.status } });
    if (!controller || typeof controller.dispose !== "function") {
      throw new TypeError("startTerminal must return { dispose() }");
    }
    // A view is a separate document, so its press cannot reach the main document card's focus handler. A failed press is an
    // input error of the terminal, which the command handler has already shown when the failure is its own.
    await context.exposure.bind(view, "terminal.focus", {}, {
      event: "pointerdown", when: (event) => event.button === 0,
      failed: (error) => controller.reportInputError(error),
    });
  } catch (error) {
    const cleanup = await Promise.allSettled([
      controller ? controller.dispose() : detachRegions(),
      context.exposure.dispose(),
    ]);
    const failed = cleanup.filter((result) => result.status === "rejected").map((result) => result.reason);
    if (failed.length) throw new AggregateError([error, ...failed], "terminal mount and cleanup failed");
    throw error;
  }
  context.status.report("ready");
  // controller 의 dispose 는 composition 을 해제한 뒤 사이드카 세션을 끝낸다.
  return { focus: controller.focus, async dispose() {
    await controller.dispose();
    await context.exposure.dispose();
    root.replaceChildren();
  } };
}



/**
 * Mounts the page shell. A failed mount is the error of the tab, which the workbench shows in its toast with the reason and records
 * (core docs/spec/plugins.md, tab.error); the page shows no terminal, so a record through runtime.error alone would reach only the log.
 */
export async function mountPage(context, documentRef = document) {
  const host = documentRef.body.appendChild(documentRef.createElement("div"));
  host.style.cssText = "height:100%";
  try {
    return await mount(host.attachShadow({ mode: "open" }), context);
  } catch (error) {
    context.tab.error(`terminal mount failed: ${error?.message ?? error}`);
    return null;
  }
}
