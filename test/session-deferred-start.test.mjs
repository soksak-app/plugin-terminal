import assert from "node:assert/strict";
import test from "node:test";
import { openTerminal, sidecarSends } from "./fixtures/view-page.mjs";

const VARIABLE = { name: "SOKSAK_TEST_KEY", value: "value-41c" };
const UNKNOWN_HANDLE = "0".repeat(32);

test("a deferred tab opens no session when its page loads", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env", deferred: true } });
  assert.equal(sidecarSends(view).some(({ body }) => body.operation === "open"), false, "no open request before the start command");
});

test("the staged variables reach the session that the start command opens", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env", args: ["-i"], deferred: true } });
  const { handle } = await view.bridge.runCommand("terminal.session.stage", { variables: [VARIABLE] });
  assert.match(handle, /^[0-9a-f]{32}$/);
  await view.bridge.runCommand("terminal.session.start", { handle });
  await view.settled();
  const open = sidecarSends(view).find(({ body }) => body.operation === "open");
  assert.ok(open, "the start command sends the open request");
  assert.deepEqual(open.body, { operation: "open", image: "view", program: "/usr/bin/env", args: ["-i"], env: [VARIABLE], browser: true });
});

test("a start command on a tab that is not deferred is refused with no session", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env" } });
  await assert.rejects(view.bridge.runCommand("terminal.session.start", { handle: UNKNOWN_HANDLE }), /session is not deferred/);
});

test("a start command refuses a handle that is not staged on this page", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env", deferred: true } });
  await assert.rejects(view.bridge.runCommand("terminal.session.start", { handle: UNKNOWN_HANDLE }), /session handle is not staged/);
});

test("a second start command of a tab is refused and opens no second session", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env", deferred: true } });
  const { handle } = await view.bridge.runCommand("terminal.session.stage", { variables: [VARIABLE] });
  await view.bridge.runCommand("terminal.session.start", { handle });
  await assert.rejects(view.bridge.runCommand("terminal.session.start", { handle: UNKNOWN_HANDLE }), /session already started/);
  await view.settled();
  assert.equal(sidecarSends(view).filter(({ body }) => body.operation === "open").length, 1);
});
