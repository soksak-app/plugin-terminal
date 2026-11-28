// The page window that a test passes to startTerminal: a real DOM window of jsdom, so its event targets, its pagehide event and its
// addEventListener are the ones of a page. The members of the terminal that the page provides are added to it.
import { JSDOM } from "jsdom";

/** A DOM window with the given members. */
export function pageWindow(members) {
  const { window } = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "soksak://terminal/ui/terminal.html" });
  return Object.assign(window, members);
}
