import assert from "node:assert/strict";
import test from "node:test";
import { SIDECAR } from "../ui/view-sidecar.js";
import { SURFACE, callsOf, openTerminal } from "./fixtures/view-page.mjs";

// The sidecar port of the view is the one the real page builds: each request that it sends and each subscription that it opens
// reaches the plugin API fixture of the page, which records the calls and the sidecar name that each one names.

test("a sidecar send of the view names the declared sidecar in the call runtime.sidecar.send", async (t) => {
  const view = await openTerminal(t);
  const sends = callsOf(view, "calls.request").filter(([command]) => command === "runtime.sidecar.send");
  assert.ok(sends.length > 0, "the view sends a request to its sidecar when it starts");
  for (const [, params] of sends) {
    assert.equal(params.sidecar, SIDECAR);
    assert.equal(params.id, SURFACE);
  }
});

test("the sidecar subscriptions of the view name the declared sidecar", async (t) => {
  const view = await openTerminal(t);
  const subscriptions = view.bridge.rec.calls.filter(({ method }) => method.startsWith("runtime.sidecar("));
  assert.deepEqual(subscriptions.map(({ method }) => method).sort(), [
    `runtime.sidecar(${SIDECAR}).on`,
    `runtime.sidecar(${SIDECAR}).onFailure`,
  ].sort());
  for (const { args } of subscriptions) assert.equal(args[0], SURFACE);
});
