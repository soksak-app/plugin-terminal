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
