// The page that a test passes to startTerminal as its window: the members the terminal reads, and the event API that the page
// end clearing of the session handles adds a listener to (ui/session-handles.js clearOnPageEnd).

/** A fake page with the given members and an event target for its listeners. */
export function fakePage(members) {
  return Object.assign(new EventTarget(), members);
}
