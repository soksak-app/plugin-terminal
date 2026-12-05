// The actions of a terminal tab (docs/spec/tab-actions.md): another plugin sets a button over the terminal with terminal.action.set,
// naming itself as the owner, and a press of the button runs terminal.action.run, which records the press in the status
// terminal.actions. The owner follows that status and reacts; the terminal calls no command of another plugin. The terminal knows no
// plugin: the actions of an owner leave the tab when core no longer lists that owner as a loaded plugin. This module imports nothing,
// so a test loads it alone.

/** The most actions that one tab holds. */
export const ACTIONS_PER_TAB = 8;
/** The longest label of an action, in characters. */
export const LABEL_LIMIT = 40;
/** The most presses that the status terminal.actions lists, the newest last. */
export const PRESSES_KEPT = 32;

const ID = /^[a-z0-9][a-z0-9.-]{0,63}$/;
// A plugin id (core docs/spec/plugins.md, manifest): `core` is reserved for the core root and is no plugin.
const PLUGIN = /^[a-z][a-z0-9-]*$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * The ids of the plugins that a value of core.plugins lists as loaded, or null for a value that lists no plugin state: a value
 * with an error, or one without a plugin list, says nothing about which plugins are loaded.
 */
export function loadedPlugins(value) {
  if (!isRecord(value) || value.error !== null || !Array.isArray(value.plugins)) return null;
  return new Set(value.plugins.filter((plugin) => isRecord(plugin) && plugin.state === "loaded").map((plugin) => plugin.id));
}

/**
 * Creates the actions of one tab.
 *
 *     tab        the id of the tab, which is the surface id of the terminal
 *     bar        the element that holds the buttons, the overlay `actions` of the composition; hidden while the tab has no action
 *     bind       bind(button, params): binds the press of a button to terminal.action.run with params {tab, id}
 *     status     the status watch of the view runtime, {watch(name, fn)}, which delivers core.plugins
 *     now        now(): the time of a press in milliseconds since the epoch; Date.now by default
 *     restart    restart(button, params): binds the press of a button to terminal.session.restart with the launch params
 *     shown      shown(visible): called when the bar shows or hides, so the terminal leaves its strip free while it shows
 *
 * Returns {set, clear, run, read, watch, elements, plugins, dispose}: set, clear and run are the handlers of terminal.action.set,
 * terminal.action.clear and terminal.action.run, read and watch serve the status terminal.actions, elements returns the buttons
 * for the element terminal.action, and plugins takes a value of core.plugins.
 */
export function createTerminalActions({ tab, bar, bind, status, now = Date.now, restart = null, shown = () => {} }) {
  if (typeof tab !== "string" || tab === "") throw new TypeError("terminal actions require the tab id");
  if (bar === null || typeof bar !== "object") throw new TypeError("terminal actions require the bar element");
  if (typeof bind !== "function") throw new TypeError("terminal actions require bind(button, params)");
  if (typeof now !== "function") throw new TypeError("terminal actions require now()");
  const document = bar.ownerDocument;
  // The actions in the order of their first set: id -> {id, label, owner, button}.
  const actions = new Map();
  // The last presses, the oldest first, and the sequence of the last press (0 before the first).
  const presses = [];
  let sequence = 0;
  // The loaded plugins of the last value of core.plugins that listed them, or null before such a value.
  let loaded = null;
  const watchers = new Set();

  const read = () => ({
    actions: [...actions.values()].map(({ id, label, owner }) => ({ id, label, owner })),
    presses: presses.map((press) => ({ ...press })),
    sequence,
  });
  // The notice of a session that ended (docs/spec/tab-launch.md#ended-sessions): {row, button}, or null while the session runs.
  let ended = null;
  const showBar = () => {
    const hidden = actions.size === 0 && ended === null;
    if (bar.hidden === hidden) return;
    bar.hidden = hidden;
    shown(!hidden);
  };
  const changed = () => {
    showBar();
    const value = read();
    for (const fn of watchers) fn(value);
  };

  const checkTab = (command, params) => {
    if (!isRecord(params)) throw new Error(`${command} requires {tab, id}`);
    if (params.tab !== tab) throw new Error(`${command}: tab ${JSON.stringify(params.tab) ?? "undefined"} is not the tab of this terminal (${tab})`);
    if (typeof params.id !== "string" || !ID.test(params.id)) {
      throw new Error(`${command} requires id, 1 to 64 lowercase letters, digits, dots or hyphens that begin with a letter or digit`);
    }
  };

  const set = async (params) => {
    checkTab("terminal.action.set", params);
    const { id, label, owner } = params;
    if (typeof label !== "string" || label.trim() === "" || [...label].length > LABEL_LIMIT || CONTROL.test(label)) {
      throw new Error(`terminal.action.set requires label, a text of 1 to ${LABEL_LIMIT} characters without control characters`);
    }
    if (typeof owner !== "string" || !PLUGIN.test(owner) || owner === "core") {
      throw new Error("terminal.action.set requires owner, the id of the plugin that follows the presses");
    }
    if (loaded !== null && !loaded.has(owner)) throw new Error(`terminal.action.set: ${owner} is not a loaded plugin`);
    const before = actions.get(id);
    if (before === undefined && actions.size >= ACTIONS_PER_TAB) {
      throw new Error(`terminal.action.set: the tab holds ${ACTIONS_PER_TAB} actions, the most it holds`);
    }
    const button = before?.button ?? document.createElement("button");
    if (before === undefined) {
      button.type = "button";
      button.className = "action";
      button.dataset.expose = "terminal.action";
      button.dataset.action = id;
      bar.append(button);
    }
    button.textContent = label;
    actions.set(id, { id, label, owner, button });
    changed();
    // A new button is bound after it is held, so a second set of the same id while the binding is pending replaces it.
    if (before === undefined) await bind(button, { tab, id });
    return null;
  };

  const remove = (id) => {
    const action = actions.get(id);
    if (action === undefined) return false;
    action.button.remove();
    actions.delete(id);
    return true;
  };

  const clear = async (params) => {
    checkTab("terminal.action.clear", params);
    if (remove(params.id)) changed();
    return null;
  };

  // A press: the next sequence number, recorded in the status. A watcher that receives only the newest of several values still
  // finds each press in the list, because the list keeps the last PRESSES_KEPT presses and the sequence numbers have no gap.
  const run = async (params) => {
    checkTab("terminal.action.run", params);
    const action = actions.get(params.id);
    if (action === undefined) throw new Error(`terminal.action.run: the tab has no action ${params.id}`);
    sequence += 1;
    const press = { tab, id: action.id, owner: action.owner, seq: sequence, at: now() };
    presses.push(press);
    if (presses.length > PRESSES_KEPT) presses.splice(0, presses.length - PRESSES_KEPT);
    changed();
    return { ...press };
  };

  // An action stays while core lists its owner as a loaded plugin.
  const plugins = (value) => {
    const next = loadedPlugins(value);
    if (next === null) return;
    loaded = next;
    let removed = false;
    for (const action of [...actions.values()]) {
      if (!loaded.has(action.owner)) removed = remove(action.id) || removed;
    }
    if (removed) changed();
  };

  // Shows that the session of the tab ended, before the actions, with the button that starts the launch again when launch is
  // given; the tab of an owned session has no launch of its own and shows the notice only. hideEnded removes it.
  const showEnded = async (launch) => {
    if (ended !== null) return;
    const row = document.createElement("span");
    row.className = "ended";
    row.dataset.expose = "terminal.ended";
    row.textContent = "세션이 끝났습니다";
    let button = null;
    if (launch !== null && typeof restart === "function") {
      button = document.createElement("button");
      button.type = "button";
      button.className = "action";
      button.dataset.expose = "terminal.restart";
      button.textContent = "다시 시작";
    }
    ended = { row, button };
    bar.prepend(...(button === null ? [row] : [row, button]));
    showBar();
    if (button !== null) await restart(button, launch);
  };
  const hideEnded = () => {
    if (ended === null) return;
    ended.row.remove();
    ended.button?.remove();
    ended = null;
    showBar();
  };

  const stopPlugins = status.watch("core.plugins", plugins);
  bar.hidden = true;

  return {
    set,
    clear,
    run,
    read,
    watch(fn) {
      watchers.add(fn);
      return () => watchers.delete(fn);
    },
    plugins,
    showEnded,
    hideEnded,
    elements: () => [...actions.values()].map((action) => action.button),
    endedElements: () => (ended === null ? [] : [ended.row]),
    restartElements: () => (ended?.button ? [ended.button] : []),
    dispose() {
      if (typeof stopPlugins === "function") stopPlugins();
      for (const id of [...actions.keys()]) remove(id);
      hideEnded();
      showBar();
      watchers.clear();
    },
  };
}
