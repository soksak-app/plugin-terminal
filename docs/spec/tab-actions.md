# Tab actions

[한국어](tab-actions.ko.md)

A plugin sets an action on a terminal tab, and the terminal shows it as a button in the bar above the terminal. A press of the button is published in the status `terminal.actions` of the tab, and the plugin that owns the action follows that status and reacts. The terminal knows no plugin: it calls no command of another plugin, and it judges the owner of an action only by the plugin id that the set names and the plugin state that core reports.

## Commands

- `terminal.action.set {tab, id, label, owner}` sets the action `id` on the tab.
  - `tab` is the id of the terminal tab, the surface id of its view. A caller names the same surface in `surface` of `command.run` ([choosing a surface](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). A `tab` other than the tab of the view that answers is refused with `terminal.action.set: tab <tab> is not the tab of this terminal (<id>)`.
  - `id` is 1 to 64 lowercase letters, digits, dots or hyphens that begin with a letter or digit. A plugin begins its ids with its own id, so the ids of two plugins do not meet.
  - `label` is the text of the button: 1 to 40 characters, not only spaces, without control characters.
  - `owner` is the id of the plugin that follows the presses of the action: a plugin id of the form `[a-z][a-z0-9-]*` other than `core`, which names the core root and no plugin. Another value is refused with `terminal.action.set requires owner, the id of the plugin that follows the presses`.
  - A set of an id that the tab holds replaces its label and owner, and the button keeps its place. A tab holds at most 8 actions; a set of a ninth id is refused with `terminal.action.set: the tab holds 8 actions, the most it holds`.
  - The result is `null`.
- `terminal.action.clear {tab, id}` removes the action `id`. An id that the tab does not hold changes nothing. The result is `null`.
- `terminal.action.run {tab, id}` presses the action, as a press of its button does. It records the press in `terminal.actions` and answers it, `{tab, id, owner, seq, at}`. It calls no command. An id that the tab does not hold is refused with `terminal.action.run: the tab has no action <id>`.

Every refusal is an error that names the command and the reason, and it changes no action and records no press.

## Status

`terminal.actions` is `{actions, presses, sequence}`:

- `actions` lists the actions of the tab as `{id, label, owner}`, in the order of the first set of each id.
- `presses` lists the last 32 presses, the oldest first, each `{tab, id, owner, seq, at}`: the tab, the id and the owner of the pressed action, the sequence number `seq` of the press and the time `at` in milliseconds since the epoch.
- `sequence` is the `seq` of the last press, 0 before the first.

The sequence numbers count from 1 and have no gap. Each set, clear, removal and press notifies the watchers once with the new value. A watch may deliver only the newest of several values, so the owner keeps the last `seq` it handled and handles each listed press whose `seq` is above it, in the order of the list. A press is lost only when more than 32 presses happen between two values that the owner receives; the owner sees that loss as a first listed `seq` above its last handled `seq` plus 1. A press of an action that a later set gave another owner, or that a later clear removed, stays listed with the owner of its time.

The owner follows the status of the tab by naming the tab in `surface` of its status watch ([choosing a surface](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#choosing-a-surface)). Whether a view of the owner may follow a status of terminal is the rule of core ([view surfaces](https://github.com/soksak-app/core/blob/main/docs/spec/native-surfaces.md#view-surfaces)).

## Press

The button is bound to `terminal.action.run` through the exposure binder, so each press runs a declared command, as the press on the terminal view runs `terminal.focus`. The run only records the press, so it does not wait for the owner, the button holds no busy state, and two quick presses are two presses with consecutive sequence numbers.

### Decision: a press is published, not called

An action could name a command of its owner that the press calls, and the first form of tab actions (P254) did so. That call runs from the view of terminal, and core lets a view call only a command of core, of its own plugin or of a plugin in its `dependencies`, so the button of any other plugin failed with `command <name> belongs to <owner>, not terminal`. Making it work would require terminal to name every plugin that sets an action in its `dependencies`, or core to let a view call any plugin, and either would make terminal run commands of plugins that it does not know.

A published press reverses the direction: terminal declares one status and changes nothing outside its own state, and the owner, which knows terminal through its own declaration, follows that status and runs its own work. The owner then decides what a press does and reports its failure in its own surface. The cost is that a press is a fact for the owner to observe, not a call with an answer, so the status carries sequence numbers to keep each press across the coalescing of a watch.

## Owner and removal

The handler of a command receives no caller, so the terminal cannot know which plugin ran `terminal.action.set`. The set names the owner, and the terminal holds it as the plugin whose presence keeps the action.

The view follows the core status `core.plugins`. An action stays while the last value that lists the plugin state lists its owner with the state `loaded`. When a value lists the owner in another state, such as `disabled` or `reload`, or does not list it, the tab removes the actions of that owner. A value with an `error` lists no plugin state and changes nothing. A set whose owner is not loaded in the last such value is refused with `terminal.action.set: <owner> is not a loaded plugin`; before the first such value the owner is not judged.

The actions and the presses live in the view: the tab keeps none in its params or its memory. When the view ends, its actions and presses end, and a plugin that wants its action on a later view sets it again.

## Elements

- The bar of the buttons is the overlay `actions` of the composition, a strip of 32 points at the top of the tab above the terminal, its buttons at the right. It is a `toolbar` with the name `탭 동작`, and it is hidden while the tab has no action and its session runs. While it shows, the region of the terminal begins below the strip, so the grid has fewer rows and the bar covers no row of the screen.
- Each button is a `button` element with the element name `terminal.action` (`many`) and `data-action` holding its id, in the order of the first set of each id. It shows its label with the card colors of the theme, and its keyboard focus shows a ring in the accent color.
