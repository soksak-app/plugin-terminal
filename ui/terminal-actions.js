// The actions of a terminal tab (docs/spec/tab-actions.md): another plugin sets a button over the terminal with terminal.action.set,
// and a press of the button runs terminal.action.run, which runs the exposed command that the action names with its params and the
// tab. The terminal knows no plugin: the
// owner of an action is the owner of its command name, and the actions of an owner leave the tab when core no longer lists that
// owner as a loaded plugin. This module imports nothing, so a test loads it alone.

/** The most actions that one tab holds. */
export const ACTIONS_PER_TAB = 8;
/** The longest label of an action, in characters. */
export const LABEL_LIMIT = 40;

const ID = /^[a-z0-9][a-z0-9.-]{0,63}$/;
// A command name is `<owner>.<name>` in the name syntax of the exposure: lowercase letters, digits, dots and hyphens.
const COMMAND = /^[a-z0-9][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
// The names of the view call that are no exposed command (core docs/spec/native-surfaces.md#view-surfaces, view calls).
const NOT_COMMANDS = new Set(["tab", "runtime"]);

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/** The owner of a command name: the part before its first dot. */
export const ownerOf = (command) => command.slice(0, command.indexOf("."));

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
 *     call       call(name, params): runs an exposed command through the command call of the view and resolves with its result
 *     bind       bind(button, params): binds the press of a button to terminal.action.run with params {tab, id}
 *     status     the status watch of the view runtime, {watch(name, fn)}, which delivers core.plugins
 *     failed     failed(text): shows the failure of a pressed action
 *     succeeded  succeeded(): a pressed action ran, so a failure shown before is removed
 *
 * Returns {set, clear, run, elements, plugins, dispose}: set, clear and run are the handlers of terminal.action.set,
 * terminal.action.clear and terminal.action.run, elements returns the buttons for the element terminal.action, and plugins takes a value of core.plugins.
 */
export function createTerminalActions({ tab, bar, call, bind, status, failed, succeeded }) {
  if (typeof tab !== "string" || tab === "") throw new TypeError("terminal actions require the tab id");
  if (bar === null || typeof bar !== "object") throw new TypeError("terminal actions require the bar element");
  if (typeof call !== "function") throw new TypeError("terminal actions require call(name, params)");
  if (typeof bind !== "function") throw new TypeError("terminal actions require bind(button, params)");
  if (typeof failed !== "function" || typeof succeeded !== "function") throw new TypeError("terminal actions require failed and succeeded");
  const document = bar.ownerDocument;
  // The actions in the order of their first set: id -> {id, label, command, params, owner, button}.
  const actions = new Map();
  // The ids of the actions whose command runs now.
  const running = new Set();
  // The loaded plugins of the last value of core.plugins that listed them, or null before such a value.
  let loaded = null;

  const show = () => { bar.hidden = actions.size === 0; };

  const checkTab = (command, params) => {
    if (!isRecord(params)) throw new Error(`${command} requires {tab, id}`);
    if (params.tab !== tab) throw new Error(`${command}: tab ${JSON.stringify(params.tab) ?? "undefined"} is not the tab of this terminal (${tab})`);
    if (typeof params.id !== "string" || !ID.test(params.id)) {
      throw new Error(`${command} requires id, 1 to 64 lowercase letters, digits, dots or hyphens that begin with a letter or digit`);
    }
  };

  const set = async (params) => {
    checkTab("terminal.action.set", params);
    const { id, label, command } = params;
    if (typeof label !== "string" || label.trim() === "" || [...label].length > LABEL_LIMIT || CONTROL.test(label)) {
      throw new Error(`terminal.action.set requires label, a text of 1 to ${LABEL_LIMIT} characters without control characters`);
    }
    if (typeof command !== "string" || !COMMAND.test(command) || NOT_COMMANDS.has(ownerOf(command))) {
      throw new Error("terminal.action.set requires command, the name <owner>.<name> of an exposed command");
    }
    const extra = params.params ?? {};
    if (!isRecord(extra)) throw new Error("terminal.action.set params must be an object");
    if (Object.hasOwn(extra, "tab")) throw new Error("terminal.action.set params must not name tab: the button adds the tab");
    const owner = ownerOf(command);
    if (owner !== "core" && loaded !== null && !loaded.has(owner)) {
      throw new Error(`terminal.action.set: ${owner}, the owner of ${command}, is not a loaded plugin`);
    }
    const before = actions.get(id);
    if (before === undefined && actions.size >= ACTIONS_PER_TAB) {
      throw new Error(`terminal.action.set: the tab holds ${ACTIONS_PER_TAB} actions, the most it holds`);
    }
    const button = before?.button ?? document.createElement("button");
    const action = { id, label, command, params: structuredClone(extra), owner, button };
    if (before === undefined) {
      button.type = "button";
      button.className = "action";
      button.dataset.expose = "terminal.action";
      button.dataset.action = id;
      bar.append(button);
    }
    button.textContent = label;
    actions.set(id, action);
    show();
    // A new button is bound after it is held, so a second set of the same id while the binding is pending replaces it.
    if (before === undefined) await bind(button, { tab, id });
    return null;
  };

  const remove = (id) => {
    const action = actions.get(id);
    if (action === undefined) return;
    action.button.remove();
    actions.delete(id);
  };

  const clear = async (params) => {
    checkTab("terminal.action.clear", params);
    remove(params.id);
    show();
    return null;
  };

  // The run of an action: its command with its params and the tab. The button waits for the run, so a press during a run does not
  // run the command twice. A failure of the command is shown and is the error of the run.
  const run = async (params) => {
    checkTab("terminal.action.run", params);
    const action = actions.get(params.id);
    if (action === undefined) throw new Error(`terminal.action.run: the tab has no action ${params.id}`);
    if (running.has(action.id)) throw new Error(`terminal.action.run: the action ${params.id} is running`);
    running.add(action.id);
    action.button.disabled = true;
    action.button.setAttribute("aria-busy", "true");
    try {
      await call(action.command, { ...action.params, tab });
      succeeded();
      return null;
    } catch (error) {
      const text = `terminal.action ${action.id}: ${action.command}: ${error instanceof Error ? error.message : String(error)}`;
      failed(text);
      throw new Error(text);
    } finally {
      running.delete(action.id);
      action.button.disabled = false;
      action.button.removeAttribute("aria-busy");
    }
  };

  // An action stays while core lists its owner as a loaded plugin; core itself is always present.
  const plugins = (value) => {
    const next = loadedPlugins(value);
    if (next === null) return;
    loaded = next;
    for (const action of [...actions.values()]) {
      if (action.owner !== "core" && !loaded.has(action.owner)) remove(action.id);
    }
    show();
  };

  const stopPlugins = status.watch("core.plugins", plugins);
  show();

  return {
    set,
    clear,
    run,
    plugins,
    elements: () => [...actions.values()].map((action) => action.button),
    dispose() {
      if (typeof stopPlugins === "function") stopPlugins();
      for (const id of [...actions.keys()]) remove(id);
      show();
    },
  };
}
