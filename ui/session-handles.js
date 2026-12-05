// The one-time handles of the environment of a session start (docs/spec/session-environment.md). A handle names variables that the
// page staged; redeeming it returns them and forgets them, so one handle opens at most one session. The handles live in the memory
// of the page: they are never stored in a layout, a status value, or a log record.

/** How long a staged handle stays redeemable when no session redeems it (docs/spec/session-environment.md#lifetime). */
export const HANDLE_LIFETIME_MS = 60000;

const NAME_PATTERN = /^[^=\u0000]+$/;

/** Returns the variables of a stage request, or throws with the index and the member of the first invalid one, never its value. */
function checkedVariables(variables) {
  if (!Array.isArray(variables)) throw new Error("session variables must be an array of {name, value} objects");
  variables.forEach((variable, index) => {
    const name = variable?.name;
    const value = variable?.value;
    if (typeof name !== "string" || typeof value !== "string") {
      throw new Error(`session variable[${index}] must be an object with the text members name and value`);
    }
    if (name.length === 0 || !NAME_PATTERN.test(name)) {
      throw new Error(`session variable[${index}].name must be a non-empty text without '=' or NUL`);
    }
    if (value.includes("\u0000")) throw new Error(`session variable[${index}].value must not contain NUL`);
  });
  return variables.map(({ name, value }) => ({ name, value }));
}

/** A handle of 128 random bits, as 32 lowercase hexadecimal characters. */
function newHandle() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * The store of staged handles. `lifetime` is the milliseconds that an unredeemed handle stays; `onExpire(handle)` is called when
 * one expires; `clear()` forgets every handle and cancels every expiry, as the page does at its unload.
 */
export function createSessionHandles({ lifetime = HANDLE_LIFETIME_MS, onExpire = () => {} } = {}) {
  const staged = new Map();
  const forget = (handle) => {
    const entry = staged.get(handle);
    if (entry === undefined) return undefined;
    clearTimeout(entry.timer);
    staged.delete(handle);
    return entry;
  };
  return {
    stage(variables) {
      const entry = { variables: checkedVariables(variables), timer: null };
      const handle = newHandle();
      // timer clock staged handle: a handle that no session redeems gives no event, so its lifetime ends it and onExpire names it.
      entry.timer = setTimeout(() => {
        if (forget(handle) !== undefined) onExpire(handle);
      }, lifetime);
      staged.set(handle, entry);
      return handle;
    },
    redeem(handle) {
      const entry = forget(handle);
      if (entry === undefined) throw new Error("session handle is not staged");
      return entry.variables;
    },
    clear() {
      for (const handle of [...staged.keys()]) forget(handle);
    },
  };
}

/**
 * Clears the handles when the surface closes (its `closing` signal aborts) and when the page is hidden for its unload (the pagehide
 * event of `page`). The variables then leave the memory of the page with the page or with the surface.
 */
export function clearOnPageEnd(handles, { closing, page }) {
  closing.addEventListener("abort", () => handles.clear(), { once: true });
  page.addEventListener("pagehide", () => handles.clear(), { once: true });
}
