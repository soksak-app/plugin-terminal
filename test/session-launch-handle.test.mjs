import assert from "node:assert/strict";
import test from "node:test";
import { launchOf } from "../ui/agent-role.js";

test("the start parameters take deferred beside the program", () => {
  assert.deepEqual(launchOf({ program: "/usr/bin/env", args: ["-i"], deferred: true }), {
    program: "/usr/bin/env",
    args: ["-i"],
    role: null,
    deferred: true,
  });
});

test("a start without deferred is not deferred", () => {
  assert.equal(launchOf({ program: "/usr/bin/env" }).deferred, false);
  assert.equal(launchOf(undefined).deferred, false);
});

test("deferred must be a boolean", () => {
  assert.throws(() => launchOf({ program: "/usr/bin/env", deferred: "yes" }), /launch deferred must be a boolean/);
});

test("the handle start parameter is refused, so no variable is dropped silently", () => {
  assert.throws(
    () => launchOf({ program: "/usr/bin/env", handle: "0123456789abcdef0123456789abcdef" }),
    /start parameter handle is removed; start the staged session with terminal.session.start/,
  );
});
