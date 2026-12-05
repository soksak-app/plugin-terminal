// Checks terminal.session.restart (docs/spec/tab-launch.md): a tab whose session ended starts a new session with the launch of the call,
// the program, the arguments and the directory, in the same tab: the page closes the ended session, attaches its region again, whose
// attachment configures the surface of the new session, opens the new launch, and names it in the tab parameters for a restore.
import assert from "node:assert/strict";
import test from "node:test";
import { compositionCalls, openTerminal, requests, sidecarSends, sidecarState } from "./fixtures/view-page.mjs";

const RESUME = { program: "/usr/bin/env", args: ["CODEX_HOME=/accounts/b", "codex", "--no-daemon", "resume", "thread-1"], directory: "/work/app" };
const operations = (view) => sidecarSends(view).map(({ body }) => body.operation).filter((operation) => operation !== undefined);
const opens = (view) => sidecarSends(view).filter(({ body }) => body.operation === "open").map(({ body }) => body);
// The sidecar answers each open with the state event of the session that it opened, as the sidecar of a view does.
let sessions = 0;
const answering = (body) => (body.operation === "open" ? { reply: { event: "state", sessionId: `s-${++sessions}`, cols: 80, rows: 24, cellWidth: 7, cellHeight: 14 } } : null);

test("a tab whose program ended starts the new launch in the same tab and names it in its parameters", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude", args: ["--model", "opus"], directory: "/work/old", title: "agent" }, sidecar: answering });
  await sidecarState(view, { event: "exit" });
  const before = operations(view).length;
  const created = compositionCalls(view).filter(([method]) => method === "composition.create").length;
  assert.equal(await view.bridge.runCommand("terminal.session.restart", RESUME), null);
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), [{ params: { title: "agent", ...RESUME } }], "the launch members are replaced and the title is kept");
  const after = operations(view).slice(before);
  assert.deepEqual(after.slice(0, 2), ["close", "open"], "the ended session is closed before the new one opens");
  assert.deepEqual(opens(view).at(-1), { operation: "open", image: "view", ...RESUME });
  const calls = compositionCalls(view).map(([method]) => method);
  assert.equal(calls.filter((method) => method === "composition.dispose").length, 1, "the region of the ended session is detached");
  assert.equal(calls.filter((method) => method === "composition.create").length, created + 1, "the region is attached again for the new session");
  assert.ok(calls.lastIndexOf("composition.dispose") < calls.lastIndexOf("composition.create"));
  assert.deepEqual(view.events.filter(({ event }) => event === "session.restart").map(({ fields }) => fields),
    [{ program: RESUME.program, args: RESUME.args, directory: RESUME.directory }]);
  // The command answered after the new session answered with its state, and the tab shows a running session again.
  assert.equal((await view.exposure.read("terminal.session")).exited, false);
});

test("a launch without program starts the shell of the setting, and an absent member is removed from the parameters", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude", args: ["--continue"], directory: "/work/old", title: "agent" }, settings: { shell: "/bin/zsh" }, sidecar: answering });
  await sidecarState(view, { event: "exit" });
  await view.bridge.runCommand("terminal.session.restart", {});
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), [{ params: { title: "agent" } }]);
  assert.deepEqual(opens(view).at(-1), { operation: "open", image: "view", shell: "/bin/zsh" });
});

test("a shell tab whose shell ended starts a program", async (t) => {
  const view = await openTerminal(t, { sidecar: answering });
  await sidecarState(view, { event: "exit" });
  await view.bridge.runCommand("terminal.session.restart", { program: "claude", args: ["--resume", "s-1"] });
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), [{ params: { program: "claude", args: ["--resume", "s-1"] } }]);
  assert.deepEqual(opens(view).at(-1), { operation: "open", image: "view", program: "claude", args: ["--resume", "s-1"] });
});

test("a tab whose session runs is refused, and nothing changes", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" } });
  const before = sidecarSends(view).length;
  await assert.rejects(view.bridge.runCommand("terminal.session.restart", RESUME), /^Error: the session of this tab has not ended$/u);
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), []);
  assert.equal(sidecarSends(view).length, before);
});

// A deferred tab starts with the variables that its caller staged for it, which a restart does not hold (session-environment.md).
test("a deferred tab is refused, and nothing changes", async (t) => {
  const view = await openTerminal(t, { params: { program: "/usr/bin/env", deferred: true } });
  await sidecarState(view, { event: "exit" });
  const before = sidecarSends(view).length;
  await assert.rejects(view.bridge.runCommand("terminal.session.restart", RESUME), /^Error: a deferred tab starts its session with terminal.session.start$/u);
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), []);
  assert.equal(sidecarSends(view).length, before);
});

test("a launch that a tab start would refuse is refused with the same text, and nothing changes", async (t) => {
  const cases = [
    [{ args: ["-l"] }, /args require program/u],
    [{ program: "" }, /launch program must be a non-empty text/u],
    [{ program: "claude", args: "--resume" }, /launch args must be an array of texts/u],
    [{ program: "claude", directory: "work/app" }, /tab directory must be an absolute path: work\/app/u],
    [{ program: "claude", role: "reviewer" }, /terminal.session.restart of a tab takes program, args and directory, not role/u],
  ];
  const view = await openTerminal(t, { params: { program: "claude" } });
  await sidecarState(view, { event: "exit" });
  const before = sidecarSends(view).length;
  for (const [params, refusal] of cases) {
    await assert.rejects(view.bridge.runCommand("terminal.session.restart", params), refusal, JSON.stringify(params));
  }
  await view.settled();
  assert.deepEqual(requests(view, "tab.params"), []);
  assert.equal(sidecarSends(view).length, before);
});

// A tab whose session ended while no page showed it, such as an ended tab of a window that starts again while the service of the sidecar
// stays, receives the answer of the sidecar that its surface holds no live session (vt-core.md#owned-sessions of the sidecar), not an exit
// event; the page reads that answer as the end of the session, so the tab shows an ended session and a restart starts a new one.
test("the answer that the surface has no live session ends the session of the tab, and a restart starts a new one", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" }, sidecar: answering });
  await sidecarState(view, { error: "surface terminal-1 has no live session: its surface actor has ended" });
  const ended = await view.exposure.read("terminal.session");
  assert.equal(ended.exited, true, "the session of the tab has ended");
  assert.equal(ended.error ?? null, null, "an ended session is no sidecar error");
  await view.bridge.runCommand("terminal.session.restart", RESUME);
  await view.settled();
  assert.deepEqual(opens(view).at(-1), { operation: "open", image: "view", ...RESUME });
});

test("the answer that another surface has no live session does not end the session of the tab", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" } });
  await sidecarState(view, { error: "surface terminal-2 has no live session: its surface actor has ended" });
  assert.equal((await view.exposure.read("terminal.session")).exited, false);
});

test("the answer of a window that starts again while the service stays ends the session of the tab", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" } });
  await sidecarState(view, { error: "persistent surface actor closed before reconnect" });
  const ended = await view.exposure.read("terminal.session");
  assert.equal(ended.exited, true);
  assert.equal(ended.error ?? null, null);
});

test("a restart whose new session does not open is refused with the answer of the sidecar", async (t) => {
  const refusals = [
    { error: "openFailed", reason: "program not found: claude" },
    { error: "persistent surface actor closed before reconnect" },
  ];
  for (const refusal of refusals) {
    await t.test(refusal.error, async (t) => {
      let restarted = false;
      const view = await openTerminal(t, {
        params: { program: "claude" },
        sidecar: (body) => (body.operation === "open" && restarted ? { reply: refusal } : null),
      });
      await sidecarState(view, { event: "exit" });
      restarted = true;
      await assert.rejects(view.bridge.runCommand("terminal.session.restart", { program: "claude" }),
        new RegExp(refusal.reason === undefined ? refusal.error : `session open failed: ${refusal.reason}`, "u"));
      await view.close();
    });
  }
});
