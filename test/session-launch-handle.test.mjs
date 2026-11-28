import assert from "node:assert/strict";
import test from "node:test";
import { launchOf } from "../ui/agent-role.js";

const HANDLE = "0123456789abcdef0123456789abcdef";

test("the start parameters carry a staged handle beside the program", () => {
  assert.deepEqual(launchOf({ program: "/usr/bin/env", args: ["-i"], handle: HANDLE }), {
    program: "/usr/bin/env",
    args: ["-i"],
    role: null,
    handle: HANDLE,
  });
});

test("a start without a handle has no handle", () => {
  assert.equal(launchOf({ program: "/usr/bin/env" }).handle, null);
  assert.equal(launchOf(undefined).handle, null);
});

test("a handle needs a program and the shape of a handle", () => {
  assert.throws(() => launchOf({ handle: HANDLE }), /handle requires program/);
  for (const handle of [7, "", "0123", HANDLE.toUpperCase(), `${HANDLE}0`]) {
    assert.throws(
      () => launchOf({ program: "/usr/bin/env", handle }),
      /launch handle must be 32 lowercase hexadecimal characters/,
      `handle ${JSON.stringify(handle)}`,
    );
  }
});
