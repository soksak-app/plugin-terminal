// Unit checks of the start state of the window checks (e2e/start.mjs): the shell fixtures and the readiness of the start terminal tab.
import assert from "node:assert/strict";
import { accessSync, constants, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { POSIX_SHELL, PROMPT, TERMINAL_ENTRIES, terminalCheckShell, terminalThemed } from "../start.mjs";

// The shell fixtures of the system that runs the test, each with the line that starts its shell. Windows has no POSIX shell and no zsh,
// so its check shell is the command interpreter that ComSpec names, and it has no zsh fixture.
const WINDOWS = process.platform === "win32";
const FIXTURES = WINDOWS
  ? [["check", "check-shell.cmd", '@"%ComSpec%" /d /k prompt check$G']]
  : [["check", "check-shell", "exec /bin/sh"], ["zsh", "check-zsh", "exec /bin/zsh -f"]];

test("the shell of a terminal view is a check shell of this repository", { timeout: 5000 }, () => {
  for (const [shell, file, command] of FIXTURES) {
    const fixture = terminalCheckShell(shell);
    assert.ok(fixture.endsWith(`${path.sep}${path.join("e2e", file)}`), `${shell} is ${fixture}`);
    // Windows decides from the extension of a file whether it runs, and node checks X_OK there as F_OK.
    accessSync(fixture, constants.X_OK);
    assert.ok(readFileSync(fixture, "utf8").split(/\r?\n/).includes(command), `${file} does not run ${command}`);
  }
  assert.equal(terminalCheckShell(), terminalCheckShell("check"));
  assert.throws(() => terminalCheckShell("bash"), new Error('unsupported terminal check shell "bash"'));
  if (WINDOWS) assert.throws(() => terminalCheckShell("zsh"), new Error('unsupported terminal check shell "zsh"'));
});

test("the prompt of the check shell is the fixed prompt that its fixture sets, and only a system without a POSIX shell skips the checks that need one", { timeout: 5000 }, () => {
  assert.equal(PROMPT, WINDOWS ? "check>" : "sh-3.2$");
  if (WINDOWS) assert.match(POSIX_SHELL, /^Windows has no POSIX shell/);
  else assert.equal(POSIX_SHELL, false);
});

test("the start terminal tab has registered its document, session and view and waits for its theme", { timeout: 5000 }, async () => {
  assert.deepEqual(TERMINAL_ENTRIES, ["status core.surface.document", "status terminal.session", "element terminal.view"]);
  const calls = [];
  const s = {
    async until(name, predicate, message, options) {
      calls.push({ name, options });
      assert.equal(predicate({ readyState: "complete", themed: true }), true);
      assert.equal(predicate({ readyState: "complete", themed: false }), false);
      assert.equal(predicate(null), false);
    },
  };
  await terminalThemed(s, "tab-3");
  assert.deepEqual(calls, [{ name: "core.surface.document", options: { surface: "tab-3" } }]);
});
