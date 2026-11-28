import assert from "node:assert/strict";
import test from "node:test";
import { clearOnPageEnd, createSessionHandles } from "../ui/session-handles.js";
import { pageWindow } from "./fixtures/page-window.mjs";

const VARIABLES = [{ name: "SOKSAK_TEST_KEY", value: "value-41c" }];

test("the surface closing clears every staged handle", () => {
  const handles = createSessionHandles();
  const closing = new AbortController();
  clearOnPageEnd(handles, { closing: closing.signal, page: pageWindow({}) });
  const handle = handles.stage(VARIABLES);
  closing.abort();
  assert.throws(() => handles.redeem(handle), /session handle is not staged/);
});

test("the page unload clears every staged handle", () => {
  const handles = createSessionHandles();
  const page = pageWindow({});
  clearOnPageEnd(handles, { closing: new AbortController().signal, page });
  const handle = handles.stage(VARIABLES);
  page.dispatchEvent(new page.Event("pagehide"));
  assert.throws(() => handles.redeem(handle), /session handle is not staged/);
});

test("the clearing does not run before the page ends", () => {
  const handles = createSessionHandles();
  const page = pageWindow({});
  const closing = new AbortController();
  clearOnPageEnd(handles, { closing: closing.signal, page });
  const handle = handles.stage(VARIABLES);
  assert.deepEqual(handles.redeem(handle), VARIABLES);
});
