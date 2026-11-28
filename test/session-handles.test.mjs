import assert from "node:assert/strict";
import test from "node:test";
import { createSessionHandles } from "../ui/session-handles.js";

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("a staged handle redeems its variables once and then refuses", (t) => {
  const handles = createSessionHandles();
  t.after(() => handles.clear());
  const variables = [{ name: "SOKSAK_TEST_KEY", value: "value-41c" }];
  const handle = handles.stage(variables);
  assert.match(handle, /^[0-9a-f]{32}$/);
  assert.deepEqual(handles.redeem(handle), variables);
  assert.throws(() => handles.redeem(handle), /session handle is not staged/);
});

test("an unknown handle is refused without a value", (t) => {
  const handles = createSessionHandles();
  t.after(() => handles.clear());
  assert.throws(() => handles.redeem("0".repeat(32)), /session handle is not staged/);
});

test("a handle that is not redeemed expires and reports the expiry", async (t) => {
  const expired = [];
  const handles = createSessionHandles({ lifetime: 20, onExpire: (handle) => expired.push(handle) });
  t.after(() => handles.clear());
  const handle = handles.stage([{ name: "SOKSAK_TEST_KEY", value: "value-41c" }]);
  await pause(60);
  assert.deepEqual(expired, [handle]);
  assert.throws(() => handles.redeem(handle), /session handle is not staged/);
});

test("clear removes every staged handle and cancels its expiry", async () => {
  const expired = [];
  const handles = createSessionHandles({ lifetime: 20, onExpire: (handle) => expired.push(handle) });
  const handle = handles.stage([{ name: "SOKSAK_TEST_KEY", value: "value-41c" }]);
  handles.clear();
  await pause(60);
  assert.deepEqual(expired, []);
  assert.throws(() => handles.redeem(handle), /session handle is not staged/);
});

test("invalid variables are refused with the index and the member, never the value", (t) => {
  const handles = createSessionHandles();
  t.after(() => handles.clear());
  const secret = "value-41c-secret";
  for (const [variables, reason] of [
    [{ SOKSAK_TEST_KEY: secret }, "session variables must be an array of {name, value} objects"],
    [[{ name: "SOKSAK_TEST_KEY", value: 7 }], "session variable[0] must be an object with the text members name and value"],
    [[{ name: "A=B", value: secret }], "session variable[0].name must be a non-empty text without '=' or NUL"],
    [[{ name: "", value: secret }], "session variable[0].name must be a non-empty text without '=' or NUL"],
    [[{ name: "SOKSAK_TEST_KEY", value: `${secret}\u0000` }], "session variable[0].value must not contain NUL"],
  ]) {
    assert.throws(
      () => handles.stage(variables),
      (error) => error.message === reason && !error.message.includes(secret),
      `variables ${JSON.stringify(variables)}`,
    );
  }
});
