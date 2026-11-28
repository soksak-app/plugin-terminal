# Session environment

[한국어](session-environment.ko.md)

A terminal tab can start its program with variables whose values the caller does not put in the tab start parameters. The caller
stages the variables under a one-time handle, and the tab names the handle in its start parameters. The values reach the program
only as the environment of its process, in the open request to the vt sidecar ([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.md)).

## Handle

- The start parameters of a tab take `handle`, a string of 32 lowercase hexadecimal characters, beside `program`, `args` and `role`.
  A handle without `program` is refused with `handle requires program`, and a malformed handle with `launch handle must be 32 lowercase hexadecimal characters`.
- A handle is 128 random bits from `crypto.getRandomValues`. It identifies nothing outside the page that staged it.
- The page redeems a handle once: the redeem removes the staged variables from the store before it returns them. A handle that is
  unknown, used, or expired refuses the open with `session handle is not staged`, and no session opens.
- The page keeps the redeemed variables in its memory for the life of the tab, so that a reconnect of the sidecar opens the program
  with the same variables. They are never written to a layout, a status value, or a log record, and they leave the memory when the
  surface closes or the page unloads.

## Lifetime

- An unredeemed handle expires 60 seconds after it is staged. No event source reports a staged handle that is never redeemed, so
  the expiry is a timer. When it fires, the page removes the handle and writes the log record `session.handle.expired` with no
  handle or value.
- The surface closing (its `closing` signal) and the page unload (`pagehide`) clear every staged handle and cancel its expiry.

## Open request

- With a redeemed handle, the open request to the vt sidecar carries `env`, an array of `{name, value}` objects, beside `program` and `args`.
- The log record `session.open` carries the program, the arguments, the directory, and the count of the variables in `environment`.
  It never carries a value.
- A name is a non-empty text without `=` or NUL, and a value is a text without NUL. A refusal names the index and the member, never the value.

## Staging

- A declared command of the terminal plugin stages the variables: `{variables: [{name, value}]}` returns `{handle}`.
  The command is declared with its `variables` parameter as a secret value, so the command runtime never records the values
  ([command parameters](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.md#command-parameters)). The stage command is not declared yet.

## Changed files

- `ui/session-handles.js`: the store of staged handles, the expiry, and the page-end clearing.
- `ui/agent-role.js`: the `handle` member of the launch parameters.
- `ui/terminal.js`: the redeem at session start, the `env` of the open target, and the log record without values.
