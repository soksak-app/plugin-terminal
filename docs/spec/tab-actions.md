# Tab actions

[한국어](tab-actions.ko.md)

A plugin sets an action on a terminal tab, and the terminal shows it as a button over the terminal. A press of the button runs an exposed command that the action names, with the params of the action and the tab. The terminal knows no plugin: it holds the name of a command, runs it through the command call of its view, and judges the owner of the action only by the owner of that name and the plugin state that core reports.

## Commands

- `terminal.action.set {tab, id, label, command, params?}` sets the action `id` on the tab.
  - `tab` is the id of the terminal tab, the surface id of its view. A caller names the same surface in `surface` of `command.run` ([choosing a surface](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). A `tab` other than the tab of the view that answers is refused with `terminal.action.set: tab <tab> is not the tab of this terminal (<id>)`.
  - `id` is 1 to 64 lowercase letters, digits, dots or hyphens that begin with a letter or digit. A plugin begins its ids with its own id, so the ids of two plugins do not meet.
  - `label` is the text of the button: 1 to 40 characters, not only spaces, without control characters.
  - `command` is the name `<owner>.<name>` of an exposed command. The owners `tab` and `runtime` name view calls, not commands, and are refused.
  - `params` is an object, empty when it is absent. It does not name `tab`, because the run adds the tab.
  - A set of an id that the tab holds replaces its label, command and params, and the button keeps its place. A tab holds at most 8 actions; a set of a ninth id is refused with `terminal.action.set: the tab holds 8 actions, the most it holds`.
  - The result is `null`.
- `terminal.action.clear {tab, id}` removes the action `id`. An id that the tab does not hold changes nothing. The result is `null`.
- `terminal.action.run {tab, id}` runs the action, as a press of its button does. It runs `command` with `{...params, tab}` and answers `null` after that command answered. While the action runs, its button is disabled and carries `aria-busy="true"`, and a second run of the action is refused with `terminal.action.run: the action <id> is running`. An id that the tab does not hold is refused with `terminal.action.run: the tab has no action <id>`.

Every refusal is an error that names the command and the reason, and it changes no action.

## Run

The button is bound to `terminal.action.run` through the exposure binder, so each press runs a declared command, as the press on the terminal view runs `terminal.focus`. The run calls the command by its name through the view call ([view calls](https://github.com/soksak-app/core/blob/main/docs/spec/native-surfaces.md#view-surfaces)), so core decides by the owner of the name whether the view may run it: a core command, a command of terminal, and a declared command of a plugin that terminal lists in `dependencies` run; core refuses another owner with `command <name> belongs to <owner>, not terminal`. A failure of the command, a refusal of core included, is the error `terminal.action <id>: <command>: <reason>` of the run, and the terminal shows it in its error display, as `terminal.session` shows an input failure. The next run of an action that succeeds removes that error.

## Owner and removal

The owner of an action is the owner of its `command`: the part of the name before its first dot. The handler of a command receives no caller, so the name of the command is the one owner that the terminal can know, and the owner is the plugin whose command the button runs.

The view follows the core status `core.plugins`. An action stays while the last value that lists the plugin state lists its owner with the state `loaded`; core is always present. When a value lists the owner in another state, such as `disabled` or `reload`, or does not list it, the tab removes the actions of that owner. A value with an `error` lists no plugin state and changes nothing. A set whose owner is not loaded in the last such value is refused with `terminal.action.set: <owner>, the owner of <command>, is not a loaded plugin`.

The actions live in the view: the tab keeps none in its params or its memory. When the view ends, its actions end, and a plugin that wants its action on a later view sets it again.

## Elements

- The bar of the buttons is the overlay `actions` of the composition, at the top right of the terminal, left of the scrollbar. It is a `toolbar` with the name `탭 동작`, and it is hidden while the tab has no action.
- Each button is a `button` element with the element name `terminal.action` (`many`) and `data-action` holding its id, in the order of the first set of each id. It shows its label with the card colors of the theme, and its keyboard focus shows a ring in the accent color.
