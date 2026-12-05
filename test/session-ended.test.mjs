// Checks the ended session of a tab (docs/spec/tab-launch.md#ended-sessions): the tab keeps its screen and shows over it that its
// session ended, with the button that starts its launch again for a tab of its own session; an ended session shows no error, the
// input of the person is not sent, and the input of a caller is refused without naming an internal session.
import assert from "node:assert/strict";
import test from "node:test";
import { inputEvent, inputInsert, openTerminal, regionInput, requests, sidecarSends, sidecarState, terminalElement } from "./fixtures/view-page.mjs";

const bar = (view) => terminalElement(view).getRootNode().getElementById("actions");
const notice = (view) => bar(view).querySelector('[data-expose="terminal.ended"]');
const restartButton = (view) => bar(view).querySelector('[data-expose="terminal.restart"]');
const STATE = { event: "state", sessionId: "s-1", cols: 80, rows: 24, cellWidth: 7, cellHeight: 14 };

test("a tab whose program ended shows that its session ended, with the button that starts its launch again", async (t) => {
  let restarted = false;
  const view = await openTerminal(t, {
    params: { program: "claude", args: ["--model", "opus"], directory: "/work/app" },
    sidecar: (body) => (body.operation === "open" && restarted ? { reply: { ...STATE, sessionId: "s-2" } } : null),
  });
  await sidecarState(view, STATE);
  assert.equal(bar(view).hidden, true, "a running session shows no notice");
  await sidecarState(view, { event: "exit" });
  assert.equal(bar(view).hidden, false);
  assert.equal(notice(view).textContent, "세션이 끝났습니다");
  assert.equal(restartButton(view).textContent, "다시 시작");
  const binding = view.bound.find(({ element }) => element === restartButton(view));
  assert.deepEqual([binding.name, binding.params], ["terminal.session.restart", { program: "claude", args: ["--model", "opus"], directory: "/work/app" }]);
  restarted = true;
  await view.bridge.runCommand("terminal.session.restart", binding.params);
  await view.settled();
  assert.equal(bar(view).hidden, true, "the notice leaves when the new session opens");
  assert.equal(notice(view), null);
});

test("an ended session shows no error, does not send the input of the person, and refuses the input of a caller", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" } });
  await sidecarState(view, STATE);
  await sidecarState(view, { event: "exit" });
  const before = sidecarSends(view).length;
  await regionInput(view, inputEvent([inputInsert("late")]));
  await assert.rejects(view.exposure.run("terminal.input", { bytes: "late" }), /^Error: the session of this tab has ended$/u);
  await view.settled();
  assert.equal(sidecarSends(view).length, before, "nothing is sent to the ended session");
  assert.deepEqual(requests(view, "tab.error").filter((text) => text !== null), [], "an ended session is no error of the tab");
  assert.equal((await view.exposure.read("terminal.session")).error ?? null, null);
});

// The VT sidecar 0.0.54 keeps a surface whose session ended (vt-core.md#ended-surface of the sidecar): a configure answers its state with
// ended true, an input answers sessionEnded, and only an open with restart starts the next session in the same surface.
test("a state of an ended surface marks the session ended, and an input that it refuses with sessionEnded shows no error", async (t) => {
  const view = await openTerminal(t, { params: { program: "claude" } });
  await sidecarState(view, { ...STATE, ended: true });
  assert.equal((await view.exposure.read("terminal.session")).exited, true, "the state of an ended surface is an ended session");
  assert.equal(notice(view).textContent, "세션이 끝났습니다");
  await sidecarState(view, { error: "sessionEnded", reason: "the session of surface terminal-1 has ended", request: { operation: "input" } });
  assert.deepEqual(requests(view, "tab.error").filter((text) => text !== null), []);
  assert.equal((await view.exposure.read("terminal.session")).error ?? null, null);
});

test("a restart sends open with restart on the same surface, and the state of the new session opens it", async (t) => {
  let restarted = false;
  const view = await openTerminal(t, {
    params: { program: "claude", directory: "/work/app" },
    sidecar: (body) => (body.operation === "open" && body.restart === true ? (restarted = true, { reply: { ...STATE, sessionId: "s-2", ended: false } }) : null),
  });
  await sidecarState(view, STATE);
  await sidecarState(view, { event: "exit" });
  const before = sidecarSends(view).length;
  await view.bridge.runCommand("terminal.session.restart", { program: "claude", args: ["--resume", "s-1"], directory: "/work/app" });
  await view.settled();
  const sent = sidecarSends(view).slice(before).map(({ body }) => body);
  assert.equal(restarted, true);
  assert.equal(sent.some((body) => body.operation === "close"), false, "the ended surface is not closed");
  assert.deepEqual(sent.find((body) => body.operation === "open"),
    { operation: "open", image: "view", program: "claude", args: ["--resume", "s-1"], directory: "/work/app", restart: true, browser: true });
  assert.equal((await view.exposure.read("terminal.session")).exited, false);
});

// The notice of an ended session and the actions of the tab do not cover the screen: while the bar shows, the terminal region begins
// below its strip, so the grid has fewer rows and every row of the last screen stays readable (docs/spec/tab-launch.md#ended-sessions).
test("the bar of the notice takes a strip above the terminal, which the region leaves free while it shows", async (t) => {
  let restarted = false;
  const view = await openTerminal(t, {
    params: { program: "claude" },
    sidecar: (body) => (body.operation === "open" && body.restart === true ? (restarted = true, { reply: { ...STATE, sessionId: "s-2", ended: false } }) : null),
  });
  await sidecarState(view, STATE);
  const region = terminalElement(view);
  assert.equal(region.style.top, "0px", "a running session takes the whole height");
  await sidecarState(view, { event: "exit" });
  assert.equal(region.style.top, "32px", "the region begins below the strip of the bar");
  assert.equal(bar(view).style.top, "0px");
  assert.equal(bar(view).style.height, "32px");
  await view.bridge.runCommand("terminal.session.restart", { program: "claude" });
  await view.settled();
  assert.equal(restarted, true);
  assert.equal(region.style.top, "0px", "the region takes the whole height again when the bar leaves");
});
