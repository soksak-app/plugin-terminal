// The plain text of the rows of terminal.screen.rows, judged on the answer that the vt sidecar sent for a real terminal tab
// (test/fixtures/screen-rows-blanks.json). The page is the real ui/view.js in the jsdom window of test/fixtures/view-page.mjs, and
// the recorded answer is delivered under the correlation identifier of the read, as the sidecar delivers it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openTerminal, sidecarState } from "./fixtures/view-page.mjs";

const recorded = JSON.parse(readFileSync(new URL("./fixtures/screen-rows-blanks.json", import.meta.url), "utf8"));

test("terminal.screen.rows keeps each blank cell of a recorded screen as a space at its column", async (t) => {
  const { answer } = recorded;
  const view = await openTerminal(t, {
    sidecar: (body) => (body.operation === "screen.read" && body.screen === answer.screen && body.from === answer.from &&
      body.count === answer.count ? { reply: answer } : null),
  });
  await sidecarState(view, { event: "state", sessionId: "s1", cols: recorded.cols, rows: 7, cellWidth: 8, cellHeight: 16 });
  const result = await view.exposure.run("terminal.screen.rows", { screen: answer.screen, from: answer.from, count: answer.count });
  assert.deepEqual(result.rows, answer.rows, "the rows are the cells that the sidecar sent");
  // The program wrote "❯ 1. Apple", "  2. Banana", a blank line, "> Write a 4000-word essay   " (wrapped at 13 columns) and
  // "한글 a  b". A cell without a character is a blank and reads as a space; the cell of width 0 after a wide character holds no
  // character of its own; the blanks at the end of a row are not part of its text.
  assert.deepEqual(result.text, ["❯ 1. Apple", "  2. Banana", "", "> Write a 400", "0-word essay", "한글 a  b", ""]);
});
