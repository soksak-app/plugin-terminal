import assert from "node:assert/strict";
import { test } from "node:test";
import { openTerminal, sidecarState, sidecarSends, terminalElement } from "./fixtures/view-page.mjs";

const OPEN_STATE = { event: "state", sessionId: "s1", cols: 100, rows: 50, cellWidth: 8, cellHeight: 16 };

// A view event of the sidecar with the given history of the primary and the alternate screen (docs/spec/terminal-read.md).
function viewEvent(sequence, { scrollback, alternate }) {
  return {
    event: "view", frame: { generation: 1, raster: 1, sequence }, rows: 50, cols: 100, scrollback, alternate,
    cursor: { col: 0, row: 0, visible: true, focused: true, shape: "Block", blinking: false, blinkVisible: true, caret: { row: 0, col: 0 }, preedit: null },
    background: "#1e1e1e",
  };
}

// The scrollbar of the view: the track that the page hides, and the thumb it places.
function scrollbarOf(view) {
  const host = view.window.document.body.firstElementChild;
  return { track: host.shadowRoot.querySelector("#scrollbar"), thumb: host.shadowRoot.querySelector("#thumb") };
}

// Sends one wheel event of the terminal element of the page.
function wheel(view, init) {
  const event = new view.window.WheelEvent("wheel", { bubbles: true, cancelable: true, composed: true, ...init });
  terminalElement(view).dispatchEvent(event);
  return event;
}

// The program on the alternate screen scrolls its own view: the track is hidden, the wheel goes to the program as a scroll operation,
// and the primary track returns with the thumb at the bottom when the program leaves the alternate screen.
test("the alternate screen shows no scrollbar, sends the wheel to the program and the primary track returns at the newest output", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  await sidecarState(view, viewEvent(2, { scrollback: { offset: 0, history: 150, dropped: 0 }, alternate: { active: false, history: 0, dropped: 0 } }));
  const { track, thumb } = scrollbarOf(view);
  assert.equal(track.hidden, false, "the primary screen with history shows its track");

  // The program switches to the alternate screen, which keeps no history: the sidecar reports a history of 0 for it.
  await sidecarState(view, viewEvent(3, { scrollback: { offset: 0, history: 0, dropped: 0 }, alternate: { active: true, history: 0, dropped: 0 } }));
  assert.equal(track.hidden, true, "the alternate screen shows no scrollbar");

  // The wheel is a scroll operation for the sidecar, which routes it to the program, and the page moves no viewport.
  const before = sidecarSends(view).length;
  const event = wheel(view, { deltaY: -48, deltaMode: 0, clientX: 20, clientY: 40 });
  await view.settled();
  assert.equal(event.defaultPrevented, true, "the wheel does not scroll the page");
  const scrolls = sidecarSends(view).slice(before).map(({ body }) => body).filter(({ operation }) => operation === "scroll");
  assert.deepEqual(scrolls, [{ operation: "scroll", lines: 3, col: 2, row: 2, shift: false }]);

  // The program leaves the alternate screen: the primary history returns and the thumb ends at the bottom of the track.
  await sidecarState(view, viewEvent(4, { scrollback: { offset: 0, history: 150, dropped: 0 }, alternate: { active: false, history: 0, dropped: 0 } }));
  assert.equal(track.hidden, false, "the primary track returns");
  // jsdom serializes the CSS calc of the placement as a sum; the thumb ends at the bottom of the track either way.
  assert.equal(thumb.style.top, "min(-max(16px, 25%) + 100%, 75%)", "the thumb is at the newest output");
});
