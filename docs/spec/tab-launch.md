# Tab launch

[한국어](tab-launch.ko.md)

A terminal tab whose program is an agent CLI has no shell: when the agent ends, the session of the tab ends with it, and no prompt is
left to type a line into. The declared command `terminal.session.restart` starts a new session in such a tab, in the same tab, so the
tab, its card and the pages drawn over it ([tab overlays](https://github.com/soksak-app/core/blob/main/docs/spec/plugins.md#tab-overlays))
follow the new session, such as the resume of the conversation that ended.

## Command

- `terminal.session.restart {program?, args?, directory?}` on the surface of a tab of its own session takes a launch, the members of the
  start parameters of core ([start parameters](https://github.com/soksak-app/core/blob/main/docs/spec/agent-roles.md#start-parameters)) and
  of [tab directory](tab-directory.md): the program with its arguments, or without `program` the shell of the setting `shell`, in
  `directory`, or without `directory` in the directory of the origin rule. The launch is checked as a tab start checks it, with the same
  texts: `args require program`, `launch program must be a non-empty text`, `launch args must be an array of texts` and
  `tab directory must be an absolute path: <value>`.
- `terminal.session.restart {session}` on the surface of a tab that shows an owned session takes `session`, an open owned session of core
  ([owned sessions](owned-sessions.md)), which the tab shows from then on.
- Another member is refused with `terminal.session.restart of a tab takes program, args and directory, not <members>`, or for a tab of
  an owned session `... takes session, not <members>`.
- A tab whose session has not ended is refused with `the session of this tab has not ended`, a deferred tab with `a deferred tab starts
  its session with terminal.session.start`, because a restart does not hold the variables that its caller staged for it
  ([session environment](session-environment.md)), and a second restart while one runs with `the session of this tab is restarting`.
  A refused restart changes nothing.

## Steps

1. The page replaces the members `program`, `args` and `directory`, or `session`, of the tab parameters with those of the call with the
   view call `tab.params`; each member that the call leaves out is removed, and the other members, such as `title` and `role`, stay. The
   parameters are the identity of the tab for its restore, so a restore of the tab starts the same session.
2. The surface of the ended session stays with its last screen and its image region (VT sidecar 0.0.54,
   [ended surface](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md#ended-surface)), so the next session starts in it.
3. A tab with a role gives the role to the new program as to a launch: it clears the role and sets it again with `core.tab.role {tab,
   role: null}` and `core.tab.role {tab, role}` on its own surface, so the role is `pending` at its first generation, the new program
   receives the first message when it reports its first state, and the reread requests follow until it confirms the role
   ([agent roles](agent-roles.md)).
4. It runs the bootstrap of the session: the `open` of the launch with `restart: true`, the only open that starts the next session of an
   ended surface, or the `attach` of the owned session, then the screen read, the theme, the font and the cursor policy, and registers its
   messages folder again.
5. The command answers `null` when the new session opens, at the `state` event of the sidecar or the answer of the attach. It is refused
   with the reason of the sidecar when the session does not open: `session open failed: <reason>` for an `openFailed` answer, the answer
   of an [ended session](#ended-sessions), the reason of a `sessionRunning` answer, `the sidecar connection ended` and `the tab closed before its new session opened`.

## Ended sessions

A session ends when its program or shell exits, when the owned session that the tab shows ends, or by the answers below.

- The tab keeps the screen of the session and shows above the terminal, in the bar of the overlay `actions`, which takes its own strip so that it covers no row of the screen ([tab actions](tab-actions.md)), the notice `세션이 끝났습니다` (element
  `terminal.ended`). A tab of its own session that is not deferred also shows the button `다시 시작` (element `terminal.restart`), whose
  press runs `terminal.session.restart` with the launch of the tab. The tab of an owned session has no launch of its own and shows the
  notice only; the plugin that owns its session can set an action on the tab ([tab actions](tab-actions.md)). The notice leaves when a
  new session opens.
- The end is no error of the tab: nothing is shown through the error display, and no text names a session identifier.
- The page sends no input to an ended session. The input of the person is dropped and written to the log as `input.ended`; the input of
  a caller, such as `terminal.input`, `terminal.paste` or `terminal.submit`, is refused with `the session of this tab has ended`.

The sidecar keeps the surface of an ended session until its close and tells a page that starts on it that its session ended, after a
reload of the view or a restart of the application while the service stays: it sends `exit`, answers the `open` of the page with
`exit` and starts nothing, and answers a `configure` with the `state` event whose `ended` is true. The page reads `ended` of each `state`
into `exited`, so the open of each start of the page never starts an ended program again. A request of the program of an ended surface is
answered `{error: "sessionEnded", reason, request}`, and a surface whose actor a failure ended answers
`surface <id> has no live session: its surface actor has ended`. The page reads either answer for its own surface as the end of its
session: `exited` of `terminal.session` becomes true, the errors of the earlier answers of the same end are resolved, a request of the
messages folder is refused with `<name>: the session of the tab has ended` and shows no error, and the event `session.ended.answer` is
written once.

## Changed files

- `ui/terminal.js`: the command, the mutable launch, the open with `restart`, the role relaunch, `ended` of the state, and the ended answers.
- `plugin.json`: the VT sidecar `^0.0.55`, which holds the ended surface of 0.0.54.
- `ui/view-context.js`: the view call `tab.params` as `tab.replaceParams`.
- `plugin.json` and `events.json`: the command and the events `session.restart` and `session.ended.answer`.
