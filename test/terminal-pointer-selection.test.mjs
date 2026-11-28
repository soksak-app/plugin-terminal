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
  // The pointer trace asks whether the element holds a capture; a capture is held from its setPointerCapture until the pointer is released.
  element.hasPointerCapture = (pointerId) => captures.includes(pointerId);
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

// Sends one wheel event of the terminal element of the page; the page reads its deltas, mode, position and Shift key.
function wheel(view, init) {
  const element = terminalElement(view);
  const event = new view.window.WheelEvent("wheel", { bubbles: true, cancelable: true, composed: true, ...init });
  element.dispatchEvent(event);
  return event;
}

// The scroll sends of the session, in order.
const scrollSends = (view) => sidecarSends(view).map(({ body }) => body).filter(({ operation }) => operation === "scroll");

test("wheel input is sent as whole scroll lines at the pointer cell", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  // A cell is 8 by 16 pixels. 48 pixels upward is three lines of the older output.
  const up = wheel(view, { deltaY: -48, deltaMode: 0, clientX: 20, clientY: 40 });
  assert.equal(up.defaultPrevented, true, "the wheel does not scroll the page");
  // A move smaller than a line accumulates.
  wheel(view, { deltaY: 10, deltaMode: 0, clientX: 20, clientY: 40 });
  wheel(view, { deltaY: 10, deltaMode: 0, clientX: 20, clientY: 40 });
  wheel(view, { deltaY: 2, deltaMode: 1, clientX: 20, clientY: 40 });
  await view.settled();
  assert.deepEqual(scrollSends(view).slice(0), [
    { operation: "scroll", lines: 3, col: 2, row: 2, shift: false },
    { operation: "scroll", lines: -1, col: 2, row: 2, shift: false },
    { operation: "scroll", lines: -2, col: 2, row: 2, shift: false },
  ]);

  // A wheel gesture with Shift sends shift true; the carry of -0.25 lines plus 2 lines leaves 1 whole line.
  wheel(view, { deltaY: -32, deltaMode: 0, clientX: 20, clientY: 40, shiftKey: true });
  await view.settled();
  assert.deepEqual(scrollSends(view).slice(3), [{ operation: "scroll", lines: 1, col: 2, row: 2, shift: true }]);
});

test("the trace records each wheel gesture with its deltas, the cell height and the lines it sends", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  // A move smaller than a line sends nothing and is recorded with the carry that waits for the next move.
  wheel(view, { deltaY: 10, deltaMode: 0, clientX: 20, clientY: 40 });
  wheel(view, { deltaY: -48, deltaMode: 0, clientX: 20, clientY: 40 });
  await view.settled();
  // The log stores JSON, so a zero line count is compared as the value it is stored as.
  const wheels = view.events.filter(({ event }) => event === "wheel").map(({ fields, level }) => [JSON.parse(JSON.stringify(fields)), level]);
  assert.deepEqual(wheels, [
    [{ deltaY: 10, deltaMode: 0, cellHeight: 16, lines: 0, carry: -0.625 }, "debug"],
    [{ deltaY: -48, deltaMode: 0, cellHeight: 16, lines: 2, carry: 0.375 }, "debug"],
  ]);
});

// The selection sends of the session since the given send, as the operation with its position and overflow.
const selectionSends = (view, from) => sidecarSends(view).slice(from).map(({ body }) => body).filter(({ operation }) => operation.startsWith("selection."))
  .map(({ operation, x, y, overflow }) => (overflow === undefined ? { operation, x, y } : { operation, x, y, overflow }))
  .map((send) => Object.fromEntries(Object.entries(send).filter(([, value]) => value !== undefined)));

// A drag that leaves the view selects to the nearest point of the view. The view is 800 by 600 pixels, so a point outside it is clamped to
// the edge, and the overflow is the vertical distance from that point to the pointer.
test("a drag that leaves the view selects to the nearest edge point", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  browserPointerInputs(view);
  const before = sidecarSends(view).length;
  pointer(view, "pointerdown", { button: 0, pointerId: 9, clientX: 44, clientY: 20 });
  pointer(view, "pointermove", { pointerId: 9, clientX: -30, clientY: 20 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 900, clientY: 700 });
  pointer(view, "pointerup", { pointerId: 9, clientX: -30, clientY: -5 });
  await view.settled();
  assert.deepEqual(selectionSends(view, before), [
    { operation: "selection.start", x: 44, y: 20 },
    { operation: "selection.update", x: 0, y: 20, overflow: 0 },
    { operation: "selection.update", x: 799, y: 599, overflow: 101 },
    { operation: "selection.end" },
  ]);
  assert.equal(view.events.filter(({ level }) => level === "error").length, 0, "the drag records no error");
});

// A drag past the top or the bottom edge sends its overflow, and each move outside the view is its own update. The sidecar scrolls the
// history by the rows of the overflow of each update, so a move outside the view is not merged into the waiting update.
test("a drag past the top or the bottom edge sends its overflow, and each move outside the view is its own update", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  browserPointerInputs(view);
  const before = sidecarSends(view).length;
  pointer(view, "pointerdown", { button: 0, pointerId: 9, clientX: 44, clientY: 20 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: -10 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: -30 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: 40 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: 50 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: 620 });
  pointer(view, "pointerup", { pointerId: 9, clientX: 44, clientY: 620 });
  await view.settled();
  assert.deepEqual(selectionSends(view, before), [
    { operation: "selection.start", x: 44, y: 20 },
    { operation: "selection.update", x: 44, y: 0, overflow: -10 },
    { operation: "selection.update", x: 44, y: 0, overflow: -30 },
    { operation: "selection.update", x: 44, y: 50, overflow: 0 },
    { operation: "selection.update", x: 44, y: 599, overflow: 21 },
    { operation: "selection.end" },
  ]);
  // The program receives the nearest point: a mouse operation carries no overflow.
  const mouse = sidecarSends(view).slice(before).map(({ body }) => body).filter(({ operation }) => operation === "mouse");
  assert.ok(mouse.every((body) => !Object.hasOwn(body, "overflow")), JSON.stringify(mouse));
  assert.deepEqual(mouse.map((body) => [body.phase, body.y]), [["down", 20], ["move", 0], ["move", 40], ["move", 50], ["move", 599], ["up", 599]]);
});

// The nearest point of a move above a press on the top row is the pressed point; the overflow still makes it a movement.
test("a drag that leaves the view at its pressed point starts the selection with its overflow", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  browserPointerInputs(view);
  const before = sidecarSends(view).length;
  pointer(view, "pointerdown", { button: 0, pointerId: 9, clientX: 44, clientY: 0 });
  pointer(view, "pointermove", { pointerId: 9, clientX: 44, clientY: -8 });
  pointer(view, "pointerup", { pointerId: 9, clientX: 44, clientY: -8 });
  await view.settled();
  assert.deepEqual(selectionSends(view, before), [
    { operation: "selection.start", x: 44, y: 0 },
    { operation: "selection.update", x: 44, y: 0, overflow: -8 },
    { operation: "selection.end" },
  ]);
});

// A click that does not move ends an empty selection at the pressed cell, which clears the previous selection (docs/spec/terminal-runtime.md).
test("a terminal click clears the selection with an empty selection at the pressed cell", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  browserPointerInputs(view);
  const before = sidecarSends(view).length;
  pointer(view, "pointerdown", { button: 0, pointerId: 8, clientX: 10, clientY: 12 });
  pointer(view, "pointerup", { pointerId: 8, clientX: 10, clientY: 12 });
  await view.settled();
  const sends = selectionSends(view, before);
  assert.deepEqual(sends.map(({ operation }) => operation), ["selection.start", "selection.end"], "a click must end an empty selection so that the previous selection is cleared");
  assert.equal(sends[0].x, 10);
});
