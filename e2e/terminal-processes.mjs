// Counts only the services and children that belong to the check configuration. Sessions of other running apps are not touched.
import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { processTable } from "@soksak/window-check/process-group.mjs";

// The service is the process whose pid the endpoint file publishes, and its children are the rows whose parent is that pid. The
// process table of window-check holds pid, parent, group and state, and no command, so the service is not matched by its command line.
export function terminalProcessSnapshot(configDir) {
  const serviceDir = join(realpathSync(configDir), "services", "sok-vt-alacritty");
  const endpoint = JSON.parse(readFileSync(join(serviceDir, "endpoint.json"), "utf8"));
  assert.equal(endpoint.protocol, 1, "terminal service protocol does not match");
  assert.ok(Number.isInteger(endpoint.pid) && endpoint.pid > 0, "terminal service PID is missing");
  const rows = processTable();
  const service = rows.find((row) => row.pid === endpoint.pid);
  assert.ok(service, "the published terminal service PID is not a running process");
  assert.equal(service.state.includes("Z"), false, "terminal service is a zombie");
  const shells = rows.filter((row) => row.ppid === endpoint.pid);
  for (const shell of shells) {
    assert.equal(shell.state.includes("Z"), false, `terminal child ${shell.pid} is a zombie`);
  }
  return { service: endpoint.pid, shells: shells.map(({ pid }) => pid).sort((a, b) => a - b) };
}
