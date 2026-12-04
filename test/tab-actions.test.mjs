// The actions of a terminal tab (docs/spec/tab-actions.md, P254): another plugin sets a button over the terminal, the button runs
// the exposed command of the action with its params and the tab, and the actions of an owner leave the tab with that owner.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { ACTIONS_PER_TAB, LABEL_LIMIT, createTerminalActions, loadedPlugins } from "../ui/terminal-actions.js";
import { SURFACE, callsOf, openTerminal, statusValue } from "./fixtures/view-page.mjs";

const TAB = "tab-7";
const SWITCH = { tab: TAB, id: "switch", label: "GUI로 보기", command: "agents.session.switch", params: { session: "s-1" } };
/** A value of core.plugins that lists the plugins of ids as loaded. */
const pluginsValue = (ids, others = []) => ({
  registry: null, error: null,
  plugins: [...ids.map((id) => ({ id, state: "loaded" })), ...others],
});

/** The actions of one tab over a jsdom bar, with the calls, the bindings, the shown failures and the core.plugins watch. */
function actionsOf({ call = async () => null } = {}) {
  const { window } = new JSDOM("<!doctype html><html><body><div id=\"actions\" role=\"toolbar\" hidden></div></body></html>");
  const bar = window.document.getElementById("actions");
  const record = { calls: [], bound: [], failures: [], successes: 0, watched: [], stopped: 0 };
  let deliver = null;
  const actions = createTerminalActions({
    tab: TAB,
    bar,
    call: (name, params) => { record.calls.push({ name, params }); return call(name, params); },
    bind: async (button, params) => {
      record.bound.push({ button, params });
      button.addEventListener("click", () => actions.run(params).catch(() => {}));
    },
    status: { watch: (name, fn) => { record.watched.push(name); deliver = fn; return () => { record.stopped += 1; }; } },
    failed: (text) => record.failures.push(text),
    succeeded: () => { record.successes += 1; },
  });
  return { actions, bar, record, plugins: (value) => deliver(value) };
}

const labels = (bar) => [...bar.querySelectorAll("button")].map((button) => button.textContent);

test("a set shows a button of the action in the bar, and a clear removes it (P254)", async () => {
  const { actions, bar, record } = actionsOf();
  assert.equal(bar.hidden, true, "the bar is hidden while the tab has no action");
  assert.equal(await actions.set(SWITCH), null);
  const [button] = bar.querySelectorAll("button");
  assert.deepEqual({ hidden: bar.hidden, label: button.textContent, type: button.type, expose: button.dataset.expose, id: button.dataset.action },
    { hidden: false, label: "GUI로 보기", type: "button", expose: "terminal.action", id: "switch" });
  assert.deepEqual(actions.elements(), [button], "the element terminal.action names each button");
  assert.deepEqual(record.bound.map(({ params }) => params), [{ tab: TAB, id: "switch" }], "the press is bound to terminal.action.run");
  assert.deepEqual(record.watched, ["core.plugins"]);
  assert.equal(await actions.clear({ tab: TAB, id: "switch" }), null);
  assert.deepEqual({ hidden: bar.hidden, buttons: labels(bar), elements: actions.elements() }, { hidden: true, buttons: [], elements: [] });
  assert.equal(await actions.clear({ tab: TAB, id: "switch" }), null, "a clear of an id that the tab does not hold changes nothing");
});

test("a set of an id that the tab holds replaces the action in its place (P254)", async () => {
  const { actions, bar, record } = actionsOf();
  await actions.set(SWITCH);
  await actions.set({ tab: TAB, id: "stop", label: "멈춤", command: "agents.session.stop" });
  await actions.set({ ...SWITCH, label: "GUI", params: { session: "s-2" } });
  assert.deepEqual(labels(bar), ["GUI", "멈춤"]);
  assert.equal(record.bound.length, 2, "a replaced action keeps its button and its binding");
  await actions.run({ tab: TAB, id: "switch" });
  assert.deepEqual(record.calls, [{ name: "agents.session.switch", params: { session: "s-2", tab: TAB } }]);
});

test("a press runs the command of the action with its params and the tab (P254)", async () => {
  let finish;
  const { actions, bar, record } = actionsOf({ call: () => new Promise((resolve) => { finish = resolve; }) });
  await actions.set(SWITCH);
  const button = bar.querySelector("button");
  button.click();
  assert.deepEqual(record.calls, [{ name: "agents.session.switch", params: { session: "s-1", tab: TAB } }]);
  assert.deepEqual({ disabled: button.disabled, busy: button.getAttribute("aria-busy") }, { disabled: true, busy: "true" },
    "the button waits for the run");
  await assert.rejects(actions.run({ tab: TAB, id: "switch" }), /the action switch is running/);
  finish(null);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual({ disabled: button.disabled, busy: button.getAttribute("aria-busy"), successes: record.successes, calls: record.calls.length },
    { disabled: false, busy: null, successes: 1, calls: 1 });
});

test("a failed command of an action is shown and is the error of the run (P254)", async () => {
  const { actions, record } = actionsOf({ call: async () => { throw new Error("command agents.session.switch belongs to agents, not terminal"); } });
  await actions.set(SWITCH);
  await assert.rejects(actions.run({ tab: TAB, id: "switch" }),
    { message: "terminal.action switch: agents.session.switch: command agents.session.switch belongs to agents, not terminal" });
  assert.deepEqual(record.failures, ["terminal.action switch: agents.session.switch: command agents.session.switch belongs to agents, not terminal"]);
  await assert.rejects(actions.run({ tab: TAB, id: "other" }), /the tab has no action other/);
});

test("the action commands refuse another tab and an invalid action (P254)", async () => {
  const { actions, bar } = actionsOf();
  const refusals = [
    [{ ...SWITCH, tab: "tab-8" }, /tab "tab-8" is not the tab of this terminal \(tab-7\)/],
    [{ ...SWITCH, tab: undefined }, /tab undefined is not the tab of this terminal/],
    [{ ...SWITCH, id: "Switch" }, /requires id/],
    [{ ...SWITCH, label: "" }, /requires label/],
    [{ ...SWITCH, label: "x".repeat(LABEL_LIMIT + 1) }, /requires label/],
    [{ ...SWITCH, label: "a\nb" }, /requires label/],
    [{ ...SWITCH, command: "switch" }, /requires command/],
    [{ ...SWITCH, command: "tab.title" }, /requires command/],
    [{ ...SWITCH, command: "runtime.links.open" }, /requires command/],
    [{ ...SWITCH, params: [] }, /params must be an object/],
    [{ ...SWITCH, params: { tab: "tab-9" } }, /params must not name tab/],
  ];
  for (const [params, refusal] of refusals) await assert.rejects(actions.set(params), refusal, JSON.stringify(params));
  await assert.rejects(actions.clear({ tab: "tab-8", id: "switch" }), /is not the tab of this terminal/);
  await assert.rejects(actions.run({ tab: "tab-8", id: "switch" }), /is not the tab of this terminal/);
  assert.deepEqual(labels(bar), [], "a refused set shows nothing");
});

test("a tab holds at most eight actions (P254)", async () => {
  const { actions, bar } = actionsOf();
  for (let index = 0; index < ACTIONS_PER_TAB; index += 1) await actions.set({ ...SWITCH, id: `a${index}`, label: `A${index}` });
  await assert.rejects(actions.set({ ...SWITCH, id: "a8" }), /the tab holds 8 actions/);
  await actions.set({ ...SWITCH, id: "a0", label: "again" });
  assert.equal(labels(bar).length, ACTIONS_PER_TAB);
});

test("the actions of an owner leave the tab when core.plugins no longer lists the owner as loaded (P254)", async () => {
  const { actions, bar, plugins } = actionsOf();
  // Before core.plugins lists a plugin state, the owner of a set is not judged.
  await actions.set(SWITCH);
  await actions.set({ tab: TAB, id: "home", label: "홈", command: "core.projects.browse" });
  await actions.set({ tab: TAB, id: "note", label: "노트", command: "notes.open" });
  plugins(pluginsValue(["agents", "notes", "terminal"]));
  assert.deepEqual(labels(bar), ["GUI로 보기", "홈", "노트"]);
  // A value that lists no plugin state, the value of a failed read, changes nothing.
  plugins({ registry: null, error: "plugin state: unreadable", plugins: [] });
  assert.deepEqual(labels(bar), ["GUI로 보기", "홈", "노트"]);
  // A disabled owner and a removed owner leave with their actions; core is always present.
  plugins(pluginsValue(["terminal"], [{ id: "agents", state: "disabled" }]));
  assert.deepEqual(labels(bar), ["홈"]);
  await assert.rejects(actions.set(SWITCH), /agents, the owner of agents.session.switch, is not a loaded plugin/);
  plugins(pluginsValue(["agents", "terminal"]));
  await actions.set(SWITCH);
  assert.deepEqual(labels(bar), ["홈", "GUI로 보기"]);
});

test("loadedPlugins reads the loaded plugins of a value of core.plugins, and nothing of a value without a plugin state", () => {
  assert.deepEqual([...loadedPlugins(pluginsValue(["a"], [{ id: "b", state: "reload" }]))], ["a"]);
  assert.equal(loadedPlugins({ registry: null, error: "x", plugins: [] }), null);
  assert.equal(loadedPlugins(null), null);
  assert.equal(loadedPlugins({ error: null }), null);
});

test("the dispose of the actions removes the buttons and stops the core.plugins watch", async () => {
  const { actions, bar, record } = actionsOf();
  await actions.set(SWITCH);
  actions.dispose();
  assert.deepEqual({ buttons: labels(bar), hidden: bar.hidden, stopped: record.stopped }, { buttons: [], hidden: true, stopped: 1 });
});

test("the view page shows a set action over the terminal and its press calls the command with the tab (P254)", async (t) => {
  const view = await openTerminal(t, {
    arrange: (bridge) => {
      const answer = bridge.rec;
      const before = answer.answer.bind(answer);
      // The command call of the button answers as core answers a command of another owner that ran.
      bridge.calls.request = (command, params) => command === "agents.session.switch"
        ? before("calls.request:agents", [command, params]) : before("calls.request", [command, params]);
      answer.arrange("calls.request:agents", () => Promise.resolve(null));
    },
  });
  const root = view.window.document.body.firstElementChild.shadowRoot;
  const bar = root.querySelector("#actions");
  assert.deepEqual({ role: bar.getAttribute("role"), label: bar.getAttribute("aria-label"), hidden: bar.hidden },
    { role: "toolbar", label: "탭 동작", hidden: true });
  const [elements] = callsOf(view, "composition.create")[0];
  assert.equal(elements.overlays.actions, bar, "the bar is the overlay actions of the composition");

  assert.equal(await view.exposure.run("terminal.action.set", { ...SWITCH, tab: SURFACE }), null);
  const button = bar.querySelector('[data-expose="terminal.action"]');
  assert.deepEqual({ hidden: bar.hidden, label: button.textContent }, { hidden: false, label: "GUI로 보기" });
  button.click();
  await view.settled();
  assert.deepEqual(callsOf(view, "calls.request:agents"), [["agents.session.switch", { session: "s-1", tab: SURFACE }]]);

  // The tab drops the action when core.plugins no longer lists its owner as loaded.
  await statusValue(view, "core.plugins", pluginsValue(["terminal"]));
  assert.deepEqual({ hidden: bar.hidden, buttons: bar.querySelectorAll("button").length }, { hidden: true, buttons: 0 });
});
