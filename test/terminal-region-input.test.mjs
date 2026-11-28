// The region input of the terminal view before the session opens: the input of the region waits in order until the sidecar state
// opens the session, on the real view page (test/fixtures/view-page.mjs).
import assert from "node:assert/strict";
import test from "node:test";
import { openTerminal, regionInput, sidecarSends, sidecarState } from "./fixtures/view-page.mjs";

let nativeInputSequence = 0;
const inputPreedit = (text = "", fields = {}) => ({
  text,
  markedRange: text ? { location: 0, length: text.length } : null,
  selectedRange: { location: text.length, length: 0 },
  replacementRange: null,
  attributed: false,
  ...fields,
});
const inputInsert = (text, fields = {}) => ({ type: "insert", text, replacementRange: null, attributed: false, ...fields });
const inputKey = (key, text, fields = {}) => ({
  type: "key", key, ...(text === undefined ? {} : { text }), shift: false, alt: false, ctrl: false, ...fields,
});
const inputEvent = (actions = [], preedit = inputPreedit(), fields = {}) => ({
  type: "input", actions, preedit, errors: [], cids: [`terminal.input.${++nativeInputSequence}`], ...fields,
});

// The sends of the session that are not render sync: the font, cursor and screen reads are the page's drawing, as in terminal.test.mjs.
const sessionSends = (view) => sidecarSends(view).map(({ body }) => body).filter(({ operation }) => !["font", "cursor", "screen.read"].includes(operation));
// The input of the region is the sends with the operation input; open, theme and the state reads are not input.
// The input sends of the session, or those after the first `from` sends of the session.
const inputs = (view, from = 0) => sessionSends(view).slice(from).filter(({ operation }) => operation === "input");

test("region input is buffered in order until sidecar state opens the session", { timeout: 20000 }, async (t) => {
  // The jsdom page has no layout, so the view has the size 0 before the first state of the session.
  const view = await openTerminal(t);
  // The page holds each input until the session opens, so the handling of the inputs is not awaited before the state.
  const handled = [
    view.composition.input(inputEvent([inputInsert("a")])),
    view.composition.input(inputEvent([inputKey("Enter")])),
  ];
  await view.settled();
  assert.equal(inputs(view).length, 0, "no input is sent before the session exists");
  assert.deepEqual(sessionSends(view).map(({ operation }) => operation), ["open", "theme"], "open and theme are sent before the session exists");
  assert.deepEqual(sessionSends(view)[0], { operation: "open", image: "view", shell: "/bin/sh" });

  await sidecarState(view, { event: "state", sessionId: "s1", cols: 100, rows: 50, cellWidth: 8, cellHeight: 16 });
  await Promise.all(handled);
  // The opened session reads the current focus of the region first, then takes the buffered input in order (ui/terminal.js).
  const sent = inputs(view);
  assert.equal(sent.length, 3, "the focus of the region and the two buffered inputs are sent after state");
  assert.deepEqual(sent[0].actions, [{ type: "focus", focused: false }], "the focus of the region is sent first");
  assert.deepEqual(sent[1].actions, [inputInsert("a")], "the first buffered input is sent second");
  assert.deepEqual(sent[2].actions, [inputKey("Enter")], "the second buffered input is sent third");
});

// The state of an open session: the region input after this point is sent at once.
const OPEN_STATE = { event: "state", sessionId: "s1", cols: 100, rows: 50, cellWidth: 8, cellHeight: 16 };

test("region insert event sends its input transaction to the sidecar", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputInsert("ls\r")]));
  const sent = inputs(view, before);
  assert.equal(sent.length, 1, "one input transaction is sent for the region insert");
  assert.deepEqual(sent[0].actions, [inputInsert("ls\r")], "the insert action is sent unchanged");
});

test("region key event for Enter sends the Enter key", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputKey("Enter")]));
  const sent = inputs(view, before);
  assert.equal(sent.length, 1, "one input transaction is sent for the Enter key");
  assert.deepEqual(sent[0].actions, [inputKey("Enter")], "Enter key formatted correctly");
});

test("region key event for ArrowUp sends the Up key without escape sequences", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputKey("Up")]));
  const sent = inputs(view, before);
  assert.equal(sent.length, 1, "one input transaction is sent for the Up key");
  assert.equal(sent[0].actions[0].key, "Up", "Up key sent");
  for (const action of sent[0].actions) {
    if (action.type === "insert") assert.notMatch(action.text, /\x1b\[/, "no escape sequences in inserted text");
  }
});
