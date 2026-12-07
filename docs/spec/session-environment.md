# Session environment

[한국어](session-environment.ko.md)

A terminal tab can start its program with variables whose values the caller does not put in the tab start parameters. The caller
stages the variables on the page of the tab with the declared command `terminal.session.stage`, which returns a handle, and starts
the session on the same page with `terminal.session.start {handle}`, which redeems the handle. The values reach the program only as
the environment of its process, in the open request to the vt sidecar ([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md)).

## Deferred start

- A tab whose start parameters take `deferred: true` opens no session when its page loads. Its session opens only with
  `terminal.session.start`. Without `deferred`, the start parameters open the session at page load, and no variables reach it.
  Reason: a session opened at page load starts its program before the caller can stage variables.
- `terminal.session.start` on a tab without `deferred` is refused with `session is not deferred`. A second start on a tab is refused
  with `session already started`, and no session opens.

## Handle

- A handle is 128 random bits from `crypto.getRandomValues`, written as 32 lowercase hexadecimal characters. It identifies nothing
  outside the page that staged it: a handle is valid only on the page of the tab that staged it.
- `terminal.session.stage {variables: [{name, value}]}` keeps the variables in the memory of the page and returns `{handle}`. The
  `variables` parameter is declared with `"secret": true`, so the command runtime records the variables only as the secret mark
  ([command parameters](https://github.com/soksak-app/core/blob/main/https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#command-parameters)). A variable that is not
  an object with the text members `name` and `value` is refused, and so is a `name` that is empty or contains `=` or NUL, and a `value`
  that contains NUL. A refusal names the index and the member, never the value.
- `terminal.session.start {handle}` redeems the handle once: it removes the staged variables from the store before it opens the session
  with them. A handle that is unknown, used, expired, or staged on another page is refused with `session handle is not staged`, and
  no session opens.
- The page keeps the redeemed variables in its memory for the life of the tab, so that a reconnect of the sidecar opens the program
  with the same variables. They are never written to a layout, a status value, a log record, or the start parameters, and they leave
  the memory when the surface closes or the page unloads.

## Lifetime

- An unredeemed handle expires 60 seconds after it is staged. No event source reports a staged handle that is never redeemed, so
  the expiry is a timer. When it fires, the page removes the handle and writes the log record `session.handle.expired` with no
  handle or value.
- The surface closing (its `closing` signal) and the page unload (`pagehide`) clear every staged handle, cancel its expiry, and
  clear the redeemed variables.

## Open request

- A start with a handle sends the open request to the vt sidecar with `env`, an array of `{name, value}` objects, beside `program` and `args`.
- The log record `session.open` carries the program, the arguments, the directory, and the count of the variables in `environment`.
  It never carries a value.

## Web addresses

- The setting `browser` (웹 주소를 창에서 열기, a Toggle, on by default) adds `browser: true` to the open request of each session of a tab,
  and the plugin maps it to the request field `browser` of its background sessions (`background.settings`), so a session that starts
  without a view gets it too. With the setting off the request has no member `browser`.
- With `browser: true` the vt sidecar gives the session `BROWSER`, a command that hands one `http` or `https` address to `sok open`, and an
  `open` first on `PATH` that does the same for one such address and passes every other call to the opener of the system unchanged
  ([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md), vt S305). `sok open` opens the address in the web
  plugin of the window of the session, as a modal by default; a program of the session chooses another place with `BROWSER_TARGET`
  (core [opening an address](https://github.com/soksak-app/core/blob/main/docs/spec/cli.md#opening-an-address)), for example `export BROWSER_TARGET=split:right` or `modal,tab=split:bottom`.
- A change of the setting applies to sessions opened after it, as the shell setting does.
- `plugin.json` requires the VT sidecar `^0.0.55`: 0.0.55 is the first release that takes `browser` of the open request, and 0.0.54
  ignores it, so its sessions get neither `BROWSER` nor the `open` of the integration.

## Changed files

- `ui/session-handles.js`: the store of staged handles, the expiry, and the page-end clearing.
- `ui/agent-role.js`: the start parameters `program`, `args`, `role` and `deferred`; the `handle` start parameter is removed.
- `ui/terminal.js`: the deferred start, the commands `terminal.session.stage` and `terminal.session.start`, the `env` of the open target,
  and the log record without values.
- `plugin.json`: the commands `terminal.session.stage` and `terminal.session.start`, and the start parameter `deferred`.
