// The alternate screen in terminal.session follows the screen that the engine shows while the region of the tab draws no frame,
// judged on the events that the vt sidecar sent while claude and codex entered and left the alternate screen
// (test/fixtures/alternate-switch-events.json). The page is the real ui/view.js in the jsdom window of
// test/fixtures/view-page.mjs, and each recorded event is delivered in its order, as the sidecar delivers it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openTerminal, sidecarState } from "./fixtures/view-page.mjs";
import { screenMessage } from "./screen-message.mjs";

const recorded = JSON.parse(readFileSync(new URL("./fixtures/alternate-switch-events.json", import.meta.url), "utf8"));

for (const [program, { entered, left }] of Object.entries(recorded.programs)) {
  test(`terminal.session reports the alternate screen that ${program} enters and leaves while the region draws no frame`, async (t) => {
    const view = await openTerminal(t);
    // A drawn frame sends a view event; the recording holds none, because the region drew no frame.
    assert.equal([...entered, ...left].some(({ event }) => event === "view"), false, "the recording holds no view event");
    for (const body of entered) await sidecarState(view, body);
    const inside = await view.exposure.read("terminal.session");
    assert.deepEqual(inside.alternate, { active: true, history: 0, dropped: 0 }, `${program} draws on the alternate screen`);
    for (const body of left) await sidecarState(view, body);
    const after = await view.exposure.read("terminal.session");
    assert.equal(after.alternate.active, false, `${program} left the alternate screen`);
    assert.equal(after.error ?? null, null, "the page accepted every event");
  });
}

test("an alternate event with a member of another type is refused and changes no state", async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, recorded.programs.claude.entered[0]);
  await sidecarState(view, { event: "alternate", active: "yes", history: 0, dropped: 0 });
  const session = await view.exposure.read("terminal.session");
  assert.deepEqual(session.alternate, { active: false, history: 0, dropped: 0 });
  assert.match(session.error, /invalid alternate from sidecar/);
  await sidecarState(view, { event: "alternate", active: true, history: 2, dropped: 1 });
  const accepted = await view.exposure.read("terminal.session");
  assert.deepEqual(accepted.alternate, { active: true, history: 2, dropped: 1 });
  assert.equal(accepted.error ?? null, null, "a valid event resolves the error");
});

// The open of a page that starts again on the surface of a running session while its region is hidden, such as the tab under a shown
// overlay at a reload of its window, is answered with the session event and no state event, because no configure comes while the region
// is hidden; the screen that the page then reads in full has the size of the running session. The events are those of the recording of
// claude on the alternate screen with its state event, which a hidden open does not receive, replaced by that session event.
test("terminal.session gives the size of the screen of a running session that a hidden open reattached to", async (t) => {
  const { applyScreenMessage, screenHash } = await import("@soksak/plugin-api/screen-hash");
  const view = await openTerminal(t);
  const [state, ...rest] = recorded.programs.claude.entered;
  assert.equal(state.event, "state", "the recording starts with the state of the configure");
  await sidecarState(view, { event: "session", sessionId: state.sessionId });
  for (const body of rest) await sidecarState(view, body);
  const { rows, cols } = state;
  applyScreenMessage.arrange((held, message) => ({ screen: { ...message, rows, cols } }));
  screenHash.arrange(async () => "hash");
  const lines = Array.from({ length: rows }, (_, row) => (row === 0 ? "ENTERED" : ""));
  await sidecarState(view, screenMessage({ event: "screen", base: true, sequence: 1, segment: "s", number: 1, rows, cols, lines }));
  const session = await view.exposure.read("terminal.session");
  assert.deepEqual([session.rows, session.cols], [rows, cols], "terminal.session names the size of the screen that the sidecar holds");
  assert.deepEqual(session.alternate, { active: true, history: 0, dropped: 0 });
});
