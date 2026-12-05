# Timers

[한국어](timers.ko.md)

A timer is a wait that ends because time passed, and no event starts it. The page arms one only when no event can end the wait, and
states why next to the call. `make check` runs `node scripts/check-timers.mjs`, which finds each timer of the page (the files of
`ui/`; the tests, the window checks, the acceptance and the scripts are check code) and fails when one has no reason.

## What is a timer

- A call of `setTimeout`, `setInterval` or `requestAnimationFrame`, also as a member of a window or a view.
- A loop whose condition reads a clock (`Date.now()`, `performance.now()`, `now()` or the `now()` of a clock): the condition of a
  `while` or a `do … while`, and the condition part of a `for` with three parts. A clock that the body of a loop or the start of a
  `for` reads does not make the loop a timer, and a `for … of` or a `for … in` has no condition.
- A function that arms a timer for its caller is a timer port: its timer states `timer port`, and each call of the port states its
  own reason.

## The reason

The reason opens a comment on the line of the timer or in the comment lines directly above it, in one of these forms; the text after
the colon has at least ten characters:

- `timer after <event>: <reason>`: the timer defers or gathers what follows the named event, such as the size sent after a resize.
- `timer bound <event>: <reason>`: the timer bounds a wait for the named event, which may never come, such as an answer.
- `timer clock <event>: <reason>`: elapsed time is the input itself, such as the lifetime of a staged handle, and the reason names
  the event that the timer gives.
- `timer port: <reason>`: the function arms the timer of its caller.

A comment that opens with `timer:`, or with `timer`, one of the four kinds and a colon, in any case and in any other form, fails, so
a malformed reason is never taken for prose. A wait that has an event uses the event and no timer: a poll does not fit any of the
three reasons.
