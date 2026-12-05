// The region input of the terminal view before the session opens: the input of the region waits in order until the sidecar state
// opens the session, on the real view page (test/fixtures/view-page.mjs).
import assert from "node:assert/strict";
import test from "node:test";
import { callsOf, compositionCalls, inputEvent, inputInsert, inputKey, inputPreedit, openTerminal, regionInput, sidecarSends, sidecarState } from "./fixtures/view-page.mjs";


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
  assert.deepEqual(sessionSends(view)[0], { operation: "open", image: "view", shell: "/bin/sh", browser: true });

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

// The input sends of the session after the first `from` sends that the page makes, as the native insert family judges them.
const insertSends = (view, from) => inputs(view, from).filter(({ actions }) => actions.some(({ type }) => type === "insert"));

test("a native insert sends committed bytes with its resulting preedit in one sidecar request", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const preedit = {
    text: "ㅏㅏ", markedRange: { location: 0, length: 2 }, selectedRange: { location: 2, length: 0 },
    replacementRange: null, attributed: false,
  };
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputInsert("ㅏㅏ")], preedit, { cids: ["ime.commit"] }));
  const sent = insertSends(view, before);
  assert.equal(sent.length, 1, "the native insert is one VT input operation");
  assert.equal(sent[0].actions[0].text, "ㅏㅏ");
  assert.deepEqual(sent[0].preedit, preedit, "the same request carries the resulting preedit before PTY echo can race its clear");
  assert.deepEqual(await view.exposure.read("terminal.compose"), preedit,
    "the public compose status reflects the insert's resulting input-document snapshot");
});

test("a native insert without a resulting preedit snapshot is rejected before sending bytes", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const prior = await view.exposure.read("terminal.compose");
  const before = sessionSends(view).length;
  await regionInput(view, { type: "input", actions: [inputInsert("ㅏㅏ")], errors: [], cids: ["ime.missing-snapshot"] });
  assert.equal(insertSends(view, before).length, 0, "missing final state cannot be sent as a committed insert");
  assert.deepEqual(await view.exposure.read("terminal.compose"), prior, "invalid insert leaves the prior compose state unchanged");
});

test("a native insert and same-turn Backspace reach the sidecar in callback order", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const emptyPreedit = {
    text: "", markedRange: null, selectedRange: { location: 0, length: 0 }, replacementRange: null, attributed: false,
  };
  const before = sessionSends(view).length;
  // Both callbacks start in the same turn; the page sends them in the order they were given.
  const handled = [
    view.composition.input(inputEvent([inputInsert("a")], emptyPreedit, { cids: ["ime.same-turn-insert"] })),
    view.composition.input(inputEvent([inputKey("Backspace")], emptyPreedit, { cids: ["ime.same-turn-backspace"] })),
  ];
  await Promise.all(handled);
  await view.settled();
  const sent = inputs(view, before);
  assert.equal(sent.length, 2, "both native callbacks reach the sidecar");
  assert.deepEqual(sent[0], { operation: "input", actions: [inputInsert("a")], preedit: emptyPreedit },
    "the first request carries its action and empty preedit");
  assert.deepEqual(sent[1], { operation: "input", actions: [inputKey("Backspace")], preedit: emptyPreedit },
    "the following Backspace remains the second sidecar input");
});

test("native inserts send empty and unchanged preedit snapshots with each commit", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const emptyPreedit = {
    text: "", markedRange: null, selectedRange: { location: 0, length: 0 }, replacementRange: null, attributed: false,
  };
  const unchangedPreedit = {
    text: "same", markedRange: { location: 0, length: 4 }, selectedRange: { location: 4, length: 0 },
    replacementRange: null, attributed: false,
  };
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputInsert("a")], emptyPreedit, { cids: ["ime.empty"] }));
  await regionInput(view, inputEvent([inputInsert("b")], unchangedPreedit, { cids: ["ime.unchanged"] }));
  await regionInput(view, inputEvent([inputInsert("c")], unchangedPreedit, { cids: ["ime.unchanged-again"] }));
  const sent = insertSends(view, before);
  assert.equal(sent.length, 3, "each native commit sends one input request");
  assert.deepEqual(sent.map((body) => body.preedit), [emptyPreedit, unchangedPreedit, unchangedPreedit],
    "empty and unchanged preedit snapshots are transmitted exactly with their commits");
  assert.deepEqual(sent.map((body) => body.actions[0].text), ["a", "b", "c"], "each snapshot remains attached to its own committed bytes");
  assert.deepEqual(await view.exposure.read("terminal.compose"), unchangedPreedit,
    "the current compose status follows the latest native insert snapshot");
});

// The messages of the error records that the page logged, in order.
const errorMessages = (view) => view.events.filter(({ level }) => level === "error").map(({ fields }) => fields?.message);

test("native input transaction submits ordered actions and final preedit once", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const preedit = {
    text: "", markedRange: null, selectedRange: { location: 0, length: 0 }, replacementRange: null, attributed: false,
  };
  const event = {
    type: "input",
    actions: [
      { type: "insert", text: "ㅏ", replacementRange: null, attributed: false },
      { type: "insert", text: "ㅏㅏ", replacementRange: null, attributed: false },
      { type: "command", selector: "deleteBackward" },
    ],
    preedit,
    errors: [],
    cids: ["ime.key.4"],
  };
  const before = sessionSends(view).length;
  await regionInput(view, event);
  const sent = inputs(view, before);
  assert.equal(sent.length, 1, "one native input scope sends one VT request");
  assert.deepEqual(sent[0], { operation: "input", actions: event.actions, preedit },
    "the VT request preserves ordered actions and the final strict snapshot");
  assert.deepEqual(await view.exposure.read("terminal.compose"), preedit, "the final snapshot is applied once to compose status");
  // The focus sync that opens the session carries no identifiers, so the transaction is the input send with its actions.
  const request = sidecarSends(view).find(({ body }) => body.operation === "input" && body.actions.length === event.actions.length);
  assert.deepEqual(request.cids, event.cids, "the native scope correlation identifiers reach the VT request");
});

test("native input validates every action before changing compose or sending", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = await view.exposure.read("terminal.compose");
  const sentBefore = sessionSends(view).length;
  const event = inputEvent([
    inputInsert("committed"),
    { type: "key", key: "Backspace", shift: false, alt: false, ctrl: "invalid" },
  ], inputPreedit("new preedit"));
  await regionInput(view, event);
  assert.deepEqual(await view.exposure.read("terminal.compose"), before, "a malformed later action cannot apply the final preedit");
  assert.equal(inputs(view, sentBefore).length, 0, "a malformed later action cannot send a valid action prefix");
  assert.match(errorMessages(view).at(-1), /modifiers must be booleans/, "the malformed action is reported");
});

test("native input sends valid actions once before reporting ordered errors", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], inputPreedit("marked"), {
    errors: [{ reason: "first native error" }, { reason: "second native error" }],
  }));
  const sent = inputs(view, before);
  assert.equal(sent.length, 1, "a compose-only transaction still sends once");
  assert.deepEqual(sent[0], { operation: "input", actions: [], preedit: inputPreedit("marked") });
  assert.deepEqual(errorMessages(view).slice(-2), ["terminal input failed: first native error", "terminal input failed: second native error"],
    "valid transaction errors are reported in source order after the request");
});

test("native input reports callback errors when its VT request fails", { timeout: 20000 }, async (t) => {
  // The sidecar refuses each input send, as a failed VT request does; the session open and the focus read still answer.
  const view = await openTerminal(t, {
    sidecar: (body) => {
      if (body.operation === "input") throw new Error("input unavailable");
      return null;
    },
  });
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], inputPreedit(), { errors: [{ reason: "native callback failed" }] }));
  const messages = errorMessages(view);
  assert.ok(messages.includes("terminal input failed: input unavailable"), JSON.stringify(messages));
  assert.ok(messages.includes("terminal input failed: native callback failed"), JSON.stringify(messages));
  assert.equal(inputs(view, before).length, 1, "the failed transaction is sent once and its failure is not reported as delivered");
});

// The native insert actions of the session sends after the first `from` sends, in order.
const insertTexts = (view, from) => inputs(view, from).flatMap(({ actions }) => actions.filter(({ type }) => type === "insert").map(({ text }) => text));

test("compose events are sent with ranges and published as preedit state", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  assert.deepEqual(await view.exposure.read("terminal.compose"), {
    text: "", markedRange: null, selectedRange: null, replacementRange: null, attributed: false,
  });
  const expectedCompose = inputPreedit("한글", {
    markedRange: { location: 0, length: 2 }, selectedRange: { location: 2, length: 0 },
    replacementRange: { location: 0, length: 1 }, attributed: true,
  });
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], expectedCompose));
  assert.deepEqual(await view.exposure.read("terminal.compose"), expectedCompose);
  assert.deepEqual(inputs(view, before), [{ operation: "input", actions: [], preedit: expectedCompose }]);
});

test("native insert callbacks preserve compatibility jamo instead of discarding by Unicode range", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([inputInsert("ㅎ")]));
  await regionInput(view, inputEvent([inputInsert("ㄴ")]));
  assert.deepEqual(insertTexts(view, before), ["ㅎ", "ㄴ"],
    "every native insert must be preserved exactly unless the native input client identifies it as preedit");
});

test("a cleared Korean preedit commits insertText and keeps later typing live", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], inputPreedit("한", { attributed: true })));
  await regionInput(view, inputEvent([inputInsert("한")], inputPreedit("한", { attributed: true })));
  await regionInput(view, inputEvent([], inputPreedit()));
  await regionInput(view, inputEvent([inputInsert("글")]));
  assert.deepEqual(insertTexts(view, before), ["한", "글"], "the committed syllable and following character must reach the PTY");
  assert.equal((await view.exposure.read("terminal.compose")).text, "", "insertText must end the stale preedit");
});

test("clearing a native preedit cancels it without writing the uncommitted text to the PTY", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], inputPreedit("한글", { attributed: true })));
  await regionInput(view, inputEvent([], inputPreedit()));
  assert.equal((await view.exposure.read("terminal.compose")).text, "", "the cancelled preedit must clear");
  assert.deepEqual(insertTexts(view, before), [], "a cleared marked string is not committed input");
});

test("an input method's edited syllables reach the PTY once and in order before Enter", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  // The region reports each callback as its own scope; the committed actions keep their order.
  const send = (actions, preedit) => regionInput(view, inputEvent(actions, preedit));
  await send([inputInsert("d")], inputPreedit());
  await send([inputInsert("d")], inputPreedit());
  await send([inputInsert("d")], inputPreedit());
  for (const text of ["ㅎ", "하", "한"]) await send([], inputPreedit(text));
  await send([inputInsert("한")], inputPreedit());
  for (const text of ["ㄱ", "그", "글"]) await send([], inputPreedit(text));
  await send([inputInsert("글")], inputPreedit());
  await send([], inputPreedit(" "));
  await send([inputInsert(" ")], inputPreedit());
  await send([inputKey("Enter")], inputPreedit());
  const written = inputs(view, before).flatMap(({ actions }) => actions.map((action) => (action.type === "insert" ? action.text : `<${action.key}>`)));
  assert.deepEqual(written, ["d", "d", "d", "한", "글", " ", "<Enter>"], "only committed text reaches the PTY, once and in order, before the Enter key");
  assert.equal((await view.exposure.read("terminal.compose")).text, "", "no preedit remains after the commit");
});

test("a partial native insert carries its remaining preedit snapshot", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], inputPreedit("ㅏㅏ"), { cids: ["ime.1"] }));
  await regionInput(view, inputEvent([inputInsert("ㅏ")], inputPreedit("ㅏ"), { cids: ["ime.2"] }));
  assert.equal((await view.exposure.read("terminal.compose")).text, "ㅏ", "the resulting snapshot contains only the remaining preedit");
  assert.deepEqual(inputs(view, before).map(({ actions, preedit }) => [actions[0]?.text ?? null, preedit.text]),
    [[null, "ㅏㅏ"], ["ㅏ", "ㅏ"]], "the transaction carries its final snapshot with committed actions");
  await regionInput(view, inputEvent([], inputPreedit(), { cids: ["ime.3"] }));
  assert.equal((await view.exposure.read("terminal.compose")).text, "", "an empty compose clears the preedit after the committed prefix is sent");
  assert.deepEqual(inputs(view, before).map(({ preedit }) => preedit.text), ["ㅏㅏ", "ㅏ", ""],
    "the next native compose clear remains a distinct valid update");
});

test("native compose forwards the exact UTF-16 markedRange and explicit null", { timeout: 10000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const expected = inputPreedit("A😀B", { markedRange: { location: 1, length: 2 }, selectedRange: { location: 3, length: 0 }, attributed: true });
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([], expected));
  assert.deepEqual(await view.exposure.read("terminal.compose"), expected,
    "terminal.compose keeps the text-relative UTF-16 markedRange independently of the selected range");
  assert.deepEqual(inputs(view, before).at(-1).preedit, expected, "the exact native markedRange reaches the VT compose input");

  const empty = { text: "", markedRange: null, selectedRange: null, replacementRange: null, attributed: false };
  await regionInput(view, inputEvent([], empty));
  assert.deepEqual(await view.exposure.read("terminal.compose"), empty, "an empty native compose explicitly clears the marked range");
  assert.deepEqual(inputs(view, before).at(-1).preedit, empty, "the explicit null reaches the VT compose input");
});

test("native compose rejects missing and out-of-text markedRanges before status or queue changes", { timeout: 20000 }, async (t) => {
  const cases = [
    ["missing", undefined, /native input preedit must contain exactly attributed, markedRange, replacementRange, selectedRange, text/],
    ["negative", { location: -1, length: 1 }, /IME markedRange must contain nonnegative integer location and length/],
    ["outside text", { location: 1, length: 2 }, /IME markedRange must fit text in UTF-16 units/],
    ["grapheme split", { location: 1, length: 1 }, /IME markedRange must align with grapheme boundaries/],
  ];
  for (const [name, markedRange, expectedError] of cases) {
    await t.test(name, { timeout: 5000 }, async (st) => {
      const view = await openTerminal(st);
      await sidecarState(view, OPEN_STATE);
      const before = await view.exposure.read("terminal.compose");
      const sentBefore = sessionSends(view).length;
      // The grapheme split text is "a" with a combining acute accent (two UTF-16 units, one grapheme), so a range of one unit splits it.
      const preedit = { text: name === "grapheme split" ? "a\u0301" : "ab", selectedRange: null, replacementRange: null, attributed: false };
      if (markedRange !== undefined) preedit.markedRange = markedRange;
      await regionInput(view, inputEvent([], preedit));
      assert.match(errorMessages(view).at(-1) ?? "", new RegExp(`terminal input failed: ${expectedError.source}`),
        "the malformed native markedRange is reported");
      assert.deepEqual(await view.exposure.read("terminal.compose"), before, "the malformed native markedRange does not update status");
      assert.equal(inputs(view, sentBefore).length, 0, "the malformed native markedRange is rejected before input is queued");
    });
  }
});

test("accepting native marked text writes it to the PTY exactly once", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  // The order that macOS unmarkText reports: the composition ends, then one committed insert.
  await regionInput(view, inputEvent([], inputPreedit("한글", { attributed: true })));
  await regionInput(view, inputEvent([inputInsert("한글", { replacementRange: { location: 0, length: 2 } })], inputPreedit()));
  assert.equal((await view.exposure.read("terminal.compose")).text, "", "the accepted preedit must clear");
  assert.deepEqual(insertTexts(view, before), ["한글"], "accepted marked text is committed once");
});

test("terminal.compose.update exposes ordered preedit changes without writing partial text to the PTY", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  for (const text of ["ㅎ", "하", "한"]) {
    await view.exposure.run("terminal.compose.update", { text, markedRange: { location: 0, length: text.length },
      selectedRange: { location: text.length, length: 0 }, attributed: true });
    assert.equal((await view.exposure.read("terminal.compose")).text, text);
  }
  const sent = inputs(view, before);
  assert.deepEqual(sent.map(({ preedit }) => preedit.text), ["ㅎ", "하", "한"]);
  assert.deepEqual(sent.map(({ actions }) => actions), [[], [], []], "preedit updates use empty action lists and never become PTY bytes");
});

test("terminal.compose.update rejects malformed ranges instead of replacing them with empty ranges", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const sentBefore = sessionSends(view).length;
  await assert.rejects(view.exposure.run("terminal.compose.update", {
    text: "한", markedRange: { location: 0, length: 1 }, selectedRange: { location: -1, length: 0 },
  }), /IME range must contain nonnegative integer location and length/);
  assert.equal(inputs(view, sentBefore).length, 0, "invalid compose input must not be sent");
});

test("terminal.ime.trace records native transactions and terminal input, and reports overflow", { timeout: 30000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  await view.exposure.run("terminal.ime.trace", { action: "start" });
  const first = inputEvent([inputKey("Char", "d"), inputInsert("d")]);
  const second = inputEvent([], inputPreedit("ㅎ"));
  const third = inputEvent([inputInsert("한")]);
  await regionInput(view, first);
  await regionInput(view, second);
  await regionInput(view, third);
  const result = await view.exposure.run("terminal.ime.trace", { action: "stop" });
  assert.equal(result.overflow, false);
  assert.equal(Object.hasOwn(result, "frames"), false, "the IME input trace does not maintain a parallel screen-frame history");
  assert.deepEqual(result.entries.map(({ kind }) => kind), [
    "native-input", "terminal-input", "native-input", "terminal-input", "native-input", "terminal-input",
  ]);
  assert.deepEqual(result.entries.filter(({ kind }) => kind === "native-input").map(({ input }) => input),
    [first, second, third].map(({ actions, preedit, errors }) => ({ actions, preedit, errors })));

  await view.exposure.run("terminal.ime.trace", { action: "start" });
  for (let i = 0; i < 257; i++) await regionInput(view, inputEvent([inputInsert("x")]));
  const overflow = await view.exposure.read("terminal.ime.trace");
  assert.equal(overflow.enabled, false);
  assert.equal(overflow.overflow, true);
  assert.equal((await view.exposure.read("terminal.session")).error, "IME diagnostic trace capacity exceeded");
  await sidecarState(view, OPEN_STATE);
  assert.equal((await view.exposure.read("terminal.session")).error, "IME diagnostic trace capacity exceeded",
    "a state event hid the trace overflow");
  await view.exposure.run("terminal.ime.trace", { action: "start" });
  assert.equal((await view.exposure.read("terminal.session")).error, undefined, "a new trace did not resolve the overflow");
});

test("native focus transaction and cursor state route without moving an unframed caret", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, { event: "state", sessionId: "s1", cols: 10, rows: 4, cellWidth: 9, cellHeight: 18, cursor: { row: 2, col: 3 } });
  await regionInput(view, inputEvent([{ type: "focus", focused: true }]));
  assert.equal(compositionCalls(view).filter(({ method }) => method === "region.setCaret").length, 0,
    "an unframed state cursor moved the native caret");
  assert.equal((await view.exposure.read("terminal.session")).error, undefined, "a valid focus action was rejected");
  const focusSends = sidecarSends(view).filter(({ body }) => body.operation === "input" && body.actions[0]?.type === "focus");
  assert.deepEqual(focusSends.at(-1).body, { operation: "input", actions: [{ type: "focus", focused: true }], preedit: inputPreedit() });
  await regionInput(view, inputEvent([{ type: "focus", focused: false }]));
  assert.deepEqual(sidecarSends(view).filter(({ body }) => body.operation === "input" && body.actions[0]?.type === "focus").at(-1).body.actions,
    [{ type: "focus", focused: false }], "resign focus is kept as the false focus action");
});

test("modified native character keys preserve their text before and after session open", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  const action = inputKey("Char", "c", { ctrl: true });
  // The key before the session opens waits for it; its handling is awaited after the state.
  const waiting = view.composition.input(inputEvent([action]));
  await view.settled();
  await sidecarState(view, OPEN_STATE);
  await waiting;
  const before = sessionSends(view).length;
  await regionInput(view, inputEvent([action]));
  // The focus sync that the session sends at open is not a key, so only the key sends are compared.
  const keys = inputs(view, 0).filter(({ actions }) => actions[0]?.type === "key").map(({ actions }) => actions[0]);
  assert.deepEqual(keys, [action, action], "the key is sent before and after the session opens");
  assert.equal(inputs(view, before).length, 1, "the key after the open is sent once");
});

test("terminal.input command sends an insert action with current preedit", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await view.exposure.run("terminal.input", { bytes: "ls\r" });
  const sent = inputs(view, before)[0];
  assert.deepEqual(sent.actions, [inputInsert("ls\r")]);
  assert.deepEqual(sent.preedit, { text: "", markedRange: null, selectedRange: null, replacementRange: null, attributed: false });
});

// Delivers a region action (paste, copy or another native action) to the action listener of the composition, and waits until the page has handled it.
async function regionAction(view, name) {
  view.composition.listeners.action({ type: "action", name });
  await view.settled();
}

test("the region's paste action runs terminal.paste once", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t, { arrange: (bridge) => bridge.rec.arrange("runtime.clipboard.read", () => "echo pasted") });
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionAction(view, "paste");
  assert.deepEqual(callsOf(view, "runtime.clipboard.read"), [["text"]], "the paste reads the text clipboard once");
  assert.deepEqual(sessionSends(view).slice(before), [{ operation: "paste", text: "echo pasted" }]);
});

test("the region's copy action runs terminal.copy and writes the sidecar's selection text once", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionAction(view, "copy");
  assert.deepEqual(sessionSends(view).slice(before).map(({ operation }) => operation), ["copy"]);
  await sidecarState(view, { event: "copy", text: "chosen", userInitiated: true });
  assert.deepEqual(callsOf(view, "runtime.clipboard.writeText"), [["chosen"]], "the copied text is written once");

  // A copy with no selection leaves the clipboard unchanged and is not an error.
  await sidecarState(view, { event: "copy", copied: false });
  assert.deepEqual(callsOf(view, "runtime.clipboard.writeText"), [["chosen"]]);
  assert.equal((await view.exposure.read("terminal.session")).error, undefined);
});

test("the region reports an unknown action as an input error", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sessionSends(view).length;
  await regionAction(view, "print");
  assert.match(errorMessages(view).at(-1) ?? "", /unknown native action: print/);
  assert.deepEqual(sessionSends(view).slice(before), [], "an unknown action sends nothing");
});

// The sends of the region input in the session: the input sends that carry an action other than the focus of the region.
const regionInputSends = (view, from = 0) => sidecarSends(view).slice(from).filter(({ body }) => body.operation === "input" && body.actions.some(({ type }) => type !== "focus"));

test("the input of a region event reaches the sidecar with the cids of that event", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sidecarSends(view).length;
  await regionInput(view, inputEvent([inputKey("Enter")], inputPreedit(), { cids: ["b1.7"] }));
  await regionInput(view, inputEvent([inputInsert("x")], inputPreedit(), { cids: ["b1.8"] }));
  await regionInput(view, inputEvent([inputKey("Tab")], inputPreedit(), { cids: ["b1.9"] }));
  assert.deepEqual(regionInputSends(view, before).map(({ cids }) => cids), [["b1.7"], ["b1.8"], ["b1.9"]]);
});

test("the inputs that waited for the session keep their cids when they are sent", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  // The inputs wait for the session, so their handling is awaited after the state.
  const waiting = [
    view.composition.input(inputEvent([inputKey("Enter")], inputPreedit(), { cids: ["b1.7"] })),
    view.composition.input(inputEvent([inputInsert("x")], inputPreedit(), { cids: ["b1.8"] })),
  ];
  await view.settled();
  assert.deepEqual(regionInputSends(view), [], "the inputs are not sent before the session opens");
  await sidecarState(view, OPEN_STATE);
  await Promise.all(waiting);
  assert.deepEqual(regionInputSends(view).map(({ cids }) => cids), [["b1.7"], ["b1.8"]]);
});

test("cids that are no list of identifiers are an observable input error", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const before = sidecarSends(view).length;
  await regionInput(view, { ...inputEvent([inputInsert("x")]), cids: "b1.7" });
  assert.match(errorMessages(view).at(-1) ?? "", /cids/, "the malformed cids are reported");
  assert.deepEqual(regionInputSends(view, before), [], "the malformed input is not sent");
});

test("the events input and send carry the cids of their input", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  await regionInput(view, inputEvent([inputKey("Enter")], inputPreedit(), { cids: ["b1.7"] }));
  const input = view.events.find(({ event, fields }) => event === "input" && fields.kind === "input" && !fields.actions.every(({ type }) => type === "focus"));
  assert.deepEqual(input?.cids, ["b1.7"], "the input event did not carry the cids");
  const send = view.events.find(({ event, fields }) => event === "send" && fields.body?.operation === "input" && fields.body.actions.some(({ type }) => type !== "focus"));
  assert.deepEqual(send?.cids, ["b1.7"], "the send event did not carry the cids");
});

test("the trace records one native input transaction with its actions and final ranges", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  const transaction = inputEvent([
    inputKey("Char", "s"), inputKey("Enter"),
    inputInsert("secret", { replacementRange: { location: 28, length: 1 } }),
  ], inputPreedit("비밀", { markedRange: { location: 0, length: 2 }, selectedRange: { location: 2, length: 0 },
    replacementRange: { location: 4, length: 1 } }));
  await regionInput(view, transaction);
  const ime = view.events.filter(({ event }) => event === "ime").map(({ fields }) => JSON.parse(JSON.stringify(fields)));
  assert.deepEqual(ime, [{ kind: "native-input", input: { actions: transaction.actions, preedit: transaction.preedit, errors: [] }, cids: transaction.cids }]);
});

test("native image errors remain visible after later session state updates", { timeout: 20000 }, async (t) => {
  const view = await openTerminal(t);
  await sidecarState(view, OPEN_STATE);
  view.composition.listeners.error({ reason: "size" });
  await view.settled();
  assert.equal((await view.exposure.read("terminal.session")).error, "native image: size");
  await sidecarState(view, OPEN_STATE);
  assert.equal((await view.exposure.read("terminal.session")).error, "native image: size", "a later state update keeps the native image error");
});

test("an input event dispatched before the composition creation answers reaches the session", { timeout: 20000 }, async (t) => {
  // The create hook runs at the composition.create call before its answer: the input handler is already given to the page, so the
  // event is dispatched in that window and the page holds it until the session opens.
  const view = await openTerminal(t, { create: (elements, page) => {
    page.composition.input(inputEvent([inputInsert("ls")], inputPreedit(), { cids: ["scope-1"] }));
  } });
  await sidecarState(view, OPEN_STATE);
  assert.deepEqual(regionInputSends(view).flatMap(({ body }) => body.actions).filter(({ type }) => type === "insert").map(({ text }) => text), ["ls"]);
});
