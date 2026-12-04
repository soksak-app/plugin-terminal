// The actions of a terminal tab (docs/spec/tab-actions.md, P254, P256): another plugin sets a button over the terminal for itself as
// the owner, a press of the button records the press in the status terminal.actions, which the owner follows, and the actions of an
// owner leave the tab with that owner.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { ACTIONS_PER_TAB, LABEL_LIMIT, PRESSES_KEPT, createTerminalActions, loadedPlugins } from "../ui/terminal-actions.js";
import { SURFACE, callsOf, openTerminal, statusValue } from "./fixtures/view-page.mjs";

const TAB = "tab-7";
const SWITCH = { tab: TAB, id: "agents.switch", label: "GUI로 보기", owner: "agents" };
/** A value of core.plugins that lists the plugins of ids as loaded. */
const pluginsValue = (ids, others = []) => ({
  registry: null, error: null,
  plugins: [...ids.map((id) => ({ id, state: "loaded" })), ...others],
});

/** The actions of one tab over a jsdom bar, with the bindings, the core.plugins watch and a clock that counts up from 1000. */
function actionsOf() {
  const { window } = new JSDOM("<!doctype html><html><body><div id=\"actions\" role=\"toolbar\" hidden></div></body></html>");
  const bar = window.document.getElementById("actions");
  const record = { bound: [], watched: [], stopped: 0 };
  let deliver = null;
  let clock = 1000;
  const actions = createTerminalActions({
    tab: TAB,
    bar,
    bind: async (button, params) => {
      record.bound.push({ button, params });
      button.addEventListener("click", () => actions.run(params).catch(() => {}));
    },
    status: { watch: (name, fn) => { record.watched.push(name); deliver = fn; return () => { record.stopped += 1; }; } },
    now: () => (clock += 1),
  });
  return { actions, bar, record, plugins: (value) => deliver(value) };
}

const labels = (bar) => [...bar.querySelectorAll("button")].map((button) => button.textContent);

test("a set shows a button of the action in the bar and lists it in terminal.actions, and a clear removes it (P256)", async () => {
  const { actions, bar, record } = actionsOf();
  assert.equal(bar.hidden, true, "the bar is hidden while the tab has no action");
  assert.deepEqual(actions.read(), { actions: [], presses: [], sequence: 0 });
  const values = [];
  actions.watch((value) => values.push(value));
  assert.equal(await actions.set(SWITCH), null);
  const [button] = bar.querySelectorAll("button");
  assert.deepEqual({ hidden: bar.hidden, label: button.textContent, type: button.type, expose: button.dataset.expose, id: button.dataset.action },
    { hidden: false, label: "GUI로 보기", type: "button", expose: "terminal.action", id: "agents.switch" });
  assert.deepEqual(actions.elements(), [button], "the element terminal.action names each button");
  assert.deepEqual(record.bound.map(({ params }) => params), [{ tab: TAB, id: "agents.switch" }], "the press is bound to terminal.action.run");
  assert.deepEqual(record.watched, ["core.plugins"]);
  assert.deepEqual(actions.read().actions, [{ id: "agents.switch", label: "GUI로 보기", owner: "agents" }]);
  assert.equal(await actions.clear({ tab: TAB, id: "agents.switch" }), null);
  assert.deepEqual({ hidden: bar.hidden, buttons: labels(bar), elements: actions.elements() }, { hidden: true, buttons: [], elements: [] });
  assert.equal(await actions.clear({ tab: TAB, id: "agents.switch" }), null, "a clear of an id that the tab does not hold changes nothing");
  assert.deepEqual(values.map((value) => value.actions.length), [1, 0], "each change of the actions notifies the watchers once");
});

test("a set of an id that the tab holds replaces the action in its place (P256)", async () => {
  const { actions, bar, record } = actionsOf();
  await actions.set(SWITCH);
  await actions.set({ tab: TAB, id: "notes.open", label: "노트", owner: "notes" });
  await actions.set({ ...SWITCH, label: "GUI" });
  assert.deepEqual(labels(bar), ["GUI", "노트"]);
  assert.equal(record.bound.length, 2, "a replaced action keeps its button and its binding");
  assert.deepEqual((await actions.run({ tab: TAB, id: "agents.switch" })).owner, "agents");
});

test("a press records the press in terminal.actions for the owner and calls no command (P256)", async () => {
  const { actions, bar } = actionsOf();
  await actions.set(SWITCH);
  const values = [];
  actions.watch((value) => values.push(value));
  bar.querySelector("button").click();
  await new Promise((resolve) => setImmediate(resolve));
  const press = { tab: TAB, id: "agents.switch", owner: "agents", seq: 1, at: 1001 };
  assert.deepEqual(values, [{ actions: [{ id: "agents.switch", label: "GUI로 보기", owner: "agents" }], presses: [press], sequence: 1 }]);
  assert.deepEqual(await actions.run({ tab: TAB, id: "agents.switch" }), { ...press, seq: 2, at: 1002 },
    "terminal.action.run answers the press it recorded");
  assert.equal(bar.querySelector("button").disabled, false, "a press holds no busy state, because it calls nothing");
  await assert.rejects(actions.run({ tab: TAB, id: "other" }), /the tab has no action other/);
  assert.equal(actions.read().sequence, 2, "a refused press records nothing");
});

test("a follower that receives only the newest value finds every press by its sequence (P256)", async () => {
  const { actions } = actionsOf();
  await actions.set(SWITCH);
  await actions.set({ tab: TAB, id: "agents.stop", label: "멈춤", owner: "agents" });
  // The follower of the owner, as core delivers a status: it reads one value after several presses, the coalesced newest one.
  let handled = 0;
  const seen = [];
  const follow = (value) => {
    for (const press of value.presses) if (press.seq > handled) seen.push(`${press.seq}:${press.id}`);
    handled = value.sequence;
  };
  await actions.run({ tab: TAB, id: "agents.switch" });
  await actions.run({ tab: TAB, id: "agents.stop" });
  await actions.run({ tab: TAB, id: "agents.switch" });
  follow(actions.read());
  await actions.run({ tab: TAB, id: "agents.stop" });
  follow(actions.read());
  assert.deepEqual(seen, ["1:agents.switch", "2:agents.stop", "3:agents.switch", "4:agents.stop"]);
  // The list keeps the last PRESSES_KEPT presses, so a follower that misses more sees a gap above the sequence it handled.
  for (let index = 0; index < PRESSES_KEPT + 3; index += 1) await actions.run({ tab: TAB, id: "agents.switch" });
  const { presses, sequence } = actions.read();
  assert.deepEqual({ kept: presses.length, first: presses[0].seq, last: presses.at(-1).seq, sequence },
    { kept: PRESSES_KEPT, first: 4 + 3 + 1, last: 4 + PRESSES_KEPT + 3, sequence: 4 + PRESSES_KEPT + 3 });
});

test("the action commands refuse another tab and an invalid action (P256)", async () => {
  const { actions, bar } = actionsOf();
  const refusals = [
    [{ ...SWITCH, tab: "tab-8" }, /tab "tab-8" is not the tab of this terminal \(tab-7\)/],
    [{ ...SWITCH, tab: undefined }, /tab undefined is not the tab of this terminal/],
    [{ ...SWITCH, id: "Switch" }, /requires id/],
    [{ ...SWITCH, label: "" }, /requires label/],
    [{ ...SWITCH, label: "x".repeat(LABEL_LIMIT + 1) }, /requires label/],
    [{ ...SWITCH, label: "a\nb" }, /requires label/],
    [{ ...SWITCH, owner: undefined }, /requires owner/],
    [{ ...SWITCH, owner: "Agents" }, /requires owner/],
    [{ ...SWITCH, owner: "agents.session" }, /requires owner/],
    [{ ...SWITCH, owner: "core" }, /requires owner/],
  ];
  for (const [params, refusal] of refusals) await assert.rejects(actions.set(params), refusal, JSON.stringify(params));
  await assert.rejects(actions.clear({ tab: "tab-8", id: "agents.switch" }), /is not the tab of this terminal/);
  await assert.rejects(actions.run({ tab: "tab-8", id: "agents.switch" }), /is not the tab of this terminal/);
  assert.deepEqual({ buttons: labels(bar), value: actions.read() }, { buttons: [], value: { actions: [], presses: [], sequence: 0 } },
    "a refused set shows nothing");
});

test("a tab holds at most eight actions (P254)", async () => {
  const { actions, bar } = actionsOf();
  for (let index = 0; index < ACTIONS_PER_TAB; index += 1) await actions.set({ ...SWITCH, id: `a${index}`, label: `A${index}` });
  await assert.rejects(actions.set({ ...SWITCH, id: "a8" }), /the tab holds 8 actions/);
  await actions.set({ ...SWITCH, id: "a0", label: "again" });
  assert.equal(labels(bar).length, ACTIONS_PER_TAB);
});

test("the actions of an owner leave the tab when core.plugins no longer lists the owner as loaded (P256)", async () => {
  const { actions, bar, plugins } = actionsOf();
  // Before core.plugins lists a plugin state, the owner of a set is not judged.
  await actions.set(SWITCH);
  await actions.set({ tab: TAB, id: "notes.open", label: "노트", owner: "notes" });
  await actions.run({ tab: TAB, id: "agents.switch" });
  plugins(pluginsValue(["agents", "notes", "terminal"]));
  assert.deepEqual(labels(bar), ["GUI로 보기", "노트"]);
  // A value that lists no plugin state, the value of a failed read, changes nothing.
  plugins({ registry: null, error: "plugin state: unreadable", plugins: [] });
  assert.deepEqual(labels(bar), ["GUI로 보기", "노트"]);
  // A disabled owner and a removed owner leave with their actions; the presses recorded before stay listed.
  plugins(pluginsValue(["terminal", "notes"], [{ id: "agents", state: "disabled" }]));
  assert.deepEqual(labels(bar), ["노트"]);
  assert.deepEqual(actions.read().presses.map(({ id }) => id), ["agents.switch"]);
  await assert.rejects(actions.set(SWITCH), /terminal.action.set: agents is not a loaded plugin/);
  plugins(pluginsValue(["terminal"]));
  assert.deepEqual(labels(bar), []);
  plugins(pluginsValue(["agents", "terminal"]));
  await actions.set(SWITCH);
  assert.deepEqual(labels(bar), ["GUI로 보기"]);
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

test("the view page shows a set action over the terminal and its press is listed in terminal.actions, calling no command (P256)", async (t) => {
  const view = await openTerminal(t);
  const root = view.window.document.body.firstElementChild.shadowRoot;
  const bar = root.querySelector("#actions");
  assert.deepEqual({ role: bar.getAttribute("role"), label: bar.getAttribute("aria-label"), hidden: bar.hidden },
    { role: "toolbar", label: "탭 동작", hidden: true });
  const [elements] = callsOf(view, "composition.create")[0];
  assert.equal(elements.overlays.actions, bar, "the bar is the overlay actions of the composition");
  assert.deepEqual(await view.exposure.read("terminal.actions"), { actions: [], presses: [], sequence: 0 });

  assert.equal(await view.exposure.run("terminal.action.set", { ...SWITCH, tab: SURFACE }), null);
  const button = bar.querySelector('[data-expose="terminal.action"]');
  assert.deepEqual({ hidden: bar.hidden, label: button.textContent }, { hidden: false, label: "GUI로 보기" });
  const requestsBefore = callsOf(view, "calls.request").length;
  button.click();
  await view.settled();
  const value = await view.exposure.read("terminal.actions");
  assert.deepEqual(value.presses.map(({ tab, id, owner, seq }) => ({ tab, id, owner, seq })),
    [{ tab: SURFACE, id: "agents.switch", owner: "agents", seq: 1 }]);
  assert.equal(typeof value.presses[0].at, "number");
  assert.deepEqual(callsOf(view, "calls.request").slice(requestsBefore), [], "the press calls no command of another plugin");

  // The tab drops the action when core.plugins no longer lists its owner as loaded.
  await statusValue(view, "core.plugins", pluginsValue(["terminal"]));
  assert.deepEqual({ hidden: bar.hidden, buttons: bar.querySelectorAll("button").length }, { hidden: true, buttons: 0 });
});
