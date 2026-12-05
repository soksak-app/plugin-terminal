// The timer check finds each timer of the page and each loop whose condition reads a clock, and requires its reason (P273,
// docs/spec/timers.md).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { findTimers } from "../scripts/check-timers.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const scan = (files) => findTimers(Object.keys(files), (file) => files[file]).map((line) => line.split(": ").slice(0, 2).join(": "));

test("the timers of the page without a stated reason are found (P273)", () => {
  assert.deepEqual(scan({
    "ui/a.js": "setTimeout(run, 10);\nview.setInterval(run, 10);\nrequestAnimationFrame(draw);\nwindow.setTimeout(run, 0);\n",
    "ui/terminal.html": "<script>\nsetTimeout(run, 10);\n</script>\n",
  }), [
    "ui/a.js:1: setTimeout without a stated reason", "ui/a.js:2: setInterval without a stated reason",
    "ui/a.js:3: requestAnimationFrame without a stated reason", "ui/a.js:4: setTimeout without a stated reason",
    "ui/terminal.html:2: setTimeout without a stated reason",
  ]);
});

test("a reason of the three kinds or of a port, on the line or in the comment lines right above it, accepts a timer (P273)", () => {
  assert.deepEqual(scan({
    "ui/a.js": [
      "// timer after resize: the size is sent once the drag of the window ends.",
      "save = setTimeout(store, 200);",
      "// The handle is forgotten after its lifetime.",
      "// timer clock staged handle: a handle that no session redeems ends with its lifetime.",
      "expire = setTimeout(forget, lifetime);",
      "late = setTimeout(fail, bound); // timer bound sidecar answer: a request that is not answered gives no event.",
      "/**",
      " * timer port: the frame of the view; each caller states the reason of its frame.",
      " */",
      "export const frame = (f) => requestAnimationFrame(f);",
    ].join("\n"),
  }), []);
});

test("a reason that is not right above the timer, has no event, is too short or has another form does not accept it (P273)", () => {
  assert.deepEqual(scan({
    "ui/a.js": [
      "// timer after resize: the size is sent once the drag ends.",
      "const unrelated = 1;",
      "setTimeout(store, 200);",
      "// timer after: the size is sent once the drag ends.",
      "setTimeout(store, 200);",
      "// timer clock span: short",
      "setTimeout(store, 200);",
      "// Timer after resize: the size is sent once the drag ends.",
      "setTimeout(store, 200);",
      "// timer: coalesce after resize: the size is sent once the drag ends.",
      "setTimeout(store, 200);",
    ].join("\n"),
  }), [
    "ui/a.js:3: setTimeout without a stated reason",
    "ui/a.js:4: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:5: setTimeout without a stated reason",
    "ui/a.js:6: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:7: setTimeout without a stated reason",
    "ui/a.js:8: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:9: setTimeout without a stated reason",
    "ui/a.js:10: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:11: setTimeout without a stated reason",
  ]);
});

test("the cases of agent-gui G77 hold here: three refusals name a malformed marker, and a kind that is not one is no marker (P273)", () => {
  assert.deepEqual(scan({
    "ui/a.js": [
      "// timer after: a burst of keys of the field.",
      "setTimeout(write, 300);",
      "// timer poll every second: the state of the tab.",
      "setInterval(read, 1000);",
      "// timer after the input event: short.",
      "setTimeout(write, 300);",
      "// timer: coalesce after the input event of the field: one write for a burst of keys.",
      "setTimeout(write, 300);",
      "for (const fn of observers) fn({ time: performance.now(), ...entry });",
      "while (pending.length > 0) handle(pending.shift(), Date.now());",
    ].join("\n"),
  }), [
    "ui/a.js:1: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:2: setTimeout without a stated reason",
    "ui/a.js:4: setInterval without a stated reason",
    "ui/a.js:5: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:6: setTimeout without a stated reason",
    "ui/a.js:7: timer marker without the form `timer after|bound|clock <event>",
    "ui/a.js:8: setTimeout without a stated reason",
  ]);
});

test("a loop whose condition compares a clock is a timer, and its reason accepts it (P273)", () => {
  assert.deepEqual(scan({
    "ui/a.js": [
      "while (performance.now() < end) step();",
      "for (let at = Date.now(); Date.now() - at < 100; ) step();",
      "do { step(); } while (clock.now() < at);",
      "while (",
      "  queue.length > 0 &&",
      "  now() < deadline",
      ") step();",
      "// timer bound frame: the frame of a step that does not come ends the wait at the deadline of the step.",
      "while (performance.now() < end) step();",
    ].join("\n"),
  }), [
    "ui/a.js:1: loop on a clock without a stated reason",
    "ui/a.js:2: loop on a clock without a stated reason",
    "ui/a.js:3: loop on a clock without a stated reason",
    "ui/a.js:4: loop on a clock without a stated reason",
  ]);
});

test("a loop that reads a clock only in its body or its start is not a timer (P273)", () => {
  // The observers of a pointer entry in ui/terminal.js read the time of the entry in the body of a for of.
  assert.deepEqual(scan({
    "ui/a.js": [
      "for (const fn of pointerObservers) fn({ time: performance.now(), ...entry });",
      "while (queue.length > 0) { const at = performance.now(); run(queue.shift(), at); }",
      "for (let index = 0, started = Date.now(); index < count; index += 1) record(index, started);",
      "for (const key in values) stamp[key] = Date.now();",
      "const text = \"while (Date.now() < end)\";",
    ].join("\n"),
  }), []);
  const terminal = readFileSync(new URL("../ui/terminal.js", import.meta.url), "utf8");
  assert.match(terminal, /^ {4}for \(const fn of pointerObservers\) fn\(\{ time: performance\.now\(\), \.\.\.entry \}\);$/m);
});

test("the tests, the window checks, the acceptance and the scripts are not code of the page (P273)", () => {
  assert.deepEqual(scan({
    "test/a.test.mjs": "setTimeout(run, 10);",
    "e2e/start.mjs": "setTimeout(run, 10);",
    "acceptance/agent-role.test.mjs": "setTimeout(run, 10);",
    "scripts/tool.mjs": "while (Date.now() < end) {}",
    "ui/fixtures/a.js": "setTimeout(run, 10);",
    "ui/a.js": "// setTimeout(run, 10) is not called here.\n",
  }), []);
});

test("the page states a reason for every timer, and make check runs the check (P273)", () => {
  const output = spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/check-timers.mjs", import.meta.url))], { cwd: ROOT, encoding: "utf8" });
  assert.equal(output.status, 0, output.stderr);
  assert.match(output.stdout, /^Timer checks passed$/m);
  const makefile = readFileSync(new URL("../Makefile", import.meta.url), "utf8");
  assert.match(makefile, /^check: check-manifest check-timers$/m);
  assert.match(makefile, /^check-timers:\n\tnode scripts\/check-timers\.mjs$/m);
});
