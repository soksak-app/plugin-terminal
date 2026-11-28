import assert from "node:assert/strict";
import { test } from "node:test";
import { openTerminal, sidecarSends, sidecarState, terminalElement } from "./fixtures/view-page.mjs";

const OPEN_STATE = { event: "state", sessionId: "s1", cols: 100, rows: 50, cellWidth: 8, cellHeight: 16 };

// jsdom has no layout and no pointer capture. The page measures the view for each pointer point and captures the pointer before a
// selection, so the element gets those two browser inputs: a view of 800 by 600 CSS pixels at the origin, and a capture that
// records the pointer id. The page code that reads them is the real code.
function browserPointerInputs(view) {
  const element = terminalElement(view);
  const captures = [];
  element.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600, x: 0, y: 0 });
  element.setPointerCapture = (pointerId) => { captures.push(pointerId); };
  element.releasePointerCapture = () => {};
  return captures;
}

// Sends one pointer event of the terminal element of the page. The page reads the event's coordinates and its pointer id.
function pointer(view, type, init) {
  const element = terminalElement(view);
  const { pointerId, ...mouse } = init;
  const event = new view.window.MouseEvent(type, { bubbles: true, cancelable: true, composed: true, ...mouse });
  // jsdom's MouseEvent has no pointerId, so the id that a browser PointerEvent carries is defined on the event.
  Object.defineProperty(event, "pointerId", { value: pointerId ?? 1 });
  element.dispatchEvent(event);
  return event;
}

// The bodies of the sidecar sends after the open state, as the page reports them.
const bodiesFrom = (view, from) => sidecarSends(view).slice(from).map(({ body }) => body);

// Before the session opens, no selection starts, so the default prevention of the pointerdown comes only from the focus rule.
test("terminal pointerdown prevents DOM focus and preserves propagation", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  browserPointerInputs(view);
  let bubbled = 0;
  view.window.document.body.addEventListener("pointerdown", () => { bubbled += 1; });
  const event = pointer(view, "pointerdown", { button: 0, pointerId: 4, clientX: 20, clientY: 40 });
  assert.equal(event.defaultPrevented, true, "the pointerdown does not move the DOM focus");
  assert.equal(bubbled, 1, "the pointerdown still reaches the ancestors");
});

test("terminal pointer drag sends one complete selection gesture to the sidecar", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const captures = browserPointerInputs(view);
  const before = sidecarSends(view).length;
  pointer(view, "pointerdown", { button: 0, pointerId: 4, clientX: 10, clientY: 12 });
  pointer(view, "pointermove", { pointerId: 4, clientX: 42, clientY: 12 });
  pointer(view, "pointerup", { pointerId: 4, clientX: 42, clientY: 12 });
  await view.settled();
  const bodies = bodiesFrom(view, before);
  assert.deepEqual(captures, [4], "the pointer is captured once, by the pointer of the drag");
  assert.deepEqual(bodies.map((body) => (body.operation === "mouse" ? `mouse.${body.phase}` : body.operation)), [
    "mouse.down", "mouse.move", "selection.start", "selection.update", "selection.end", "mouse.up",
  ]);
  assert.deepEqual(bodies[0], { inputId: bodies[0].inputId, operation: "mouse", phase: "down", x: 10, y: 12, pressed: true, shift: false, alt: false, ctrl: false });
  assert.deepEqual(bodies[1], { inputId: bodies[1].inputId, operation: "mouse", phase: "move", x: 42, y: 12, pressed: true, shift: false, alt: false, ctrl: false });
  assert.equal(bodies[2].x, 10);
  assert.equal(bodies[3].x, 42);
  assert.deepEqual(bodies[5], { inputId: bodies[5].inputId, operation: "mouse", phase: "up", x: 42, y: 12, pressed: false, shift: false, alt: false, ctrl: false });
});
