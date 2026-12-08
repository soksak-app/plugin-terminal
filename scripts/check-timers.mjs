#!/usr/bin/env node
// Finds the timers of the page and requires the reason of each (docs/spec/timers.md). A timer stands where no event ends a wait, and
// its reason names which of three it is: a delay that gathers or defers what follows a named event, a bound on the wait for a named
// event, or time itself as the input together with the event that it gives. A function that arms a timer for its caller states that it
// is a port, and each call of the port states its own reason.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The code of the page: the modules and the document of ui/. The tests, the window checks and the scripts are check code. */
const PRODUCT = /^ui\/[^/]+\.(?:js|mjs|html)$/;

/** The calls that arm a timer. */
const TIMER = /\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/;
/** A reading of a clock: Date.now(), performance.now(), now() or the now() of any clock. */
const CLOCK = /(?:\bDate\.now|\bperformance\.now|(?<![\w$])now|\.now)\s*\(/;

/** The reason opens a comment: `timer after|bound|clock <event>: <reason>`, or `timer port: <reason>`; the reason has ten characters. */
const REASON = /^timer (?:(?:after|bound|clock) [^:\s][^:]*|port): .{10,}$/;
/** A comment that opens with the marker in any other form fails, so a malformed reason is never taken for prose. */
const MARKER_WORD = /^timer(?:\s+(?:after|bound|clock|port)\b[^:]*)?:/i;

const COMMENT_LINE = /^\s*(?:\/\/|\*|\/\*)/;

/** The text of a comment on the line: the part after `//`, or the text of a line inside a block comment. */
function commentOf(line) {
  const at = line.indexOf("//");
  if (at >= 0) return line.slice(at + 2).trim();
  const block = /^\s*(?:\/\*+|\*+)(.*?)(?:\*\/)?\s*$/.exec(line);
  return block ? block[1].trim() : null;
}

/** The code of a line without its `//` comment. */
const codeOf = (line) => (COMMENT_LINE.test(line) ? "" : line.replace(/\/\/.*$/, ""));

/**
 * The text inside the parentheses that open at index `open` of text, or null when they do not close in text. Strings are skipped, so a
 * parenthesis inside a string does not count.
 */
function parenthesized(text, open) {
  let depth = 0;
  let quote = null;
  for (let at = open; at < text.length; at += 1) {
    const char = text[at];
    if (quote !== null) {
      if (char === "\\") at += 1;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "(") depth += 1;
    else if (char === ")") {
      depth -= 1;
      if (depth === 0) return text.slice(open + 1, at);
    }
  }
  return null;
}

/** The parts of a for head at its top level, split at the semicolons outside parentheses, brackets and braces. */
function topLevelParts(head) {
  const parts = [""];
  let depth = 0;
  for (const char of head) {
    if ("([{".includes(char)) depth += 1;
    else if (")]}".includes(char)) depth -= 1;
    if (char === ";" && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts;
}

/**
 * The indexes of the loops of code whose condition reads a clock: the condition of a while (also of a do while) and the condition
 * part of a for with three parts. A clock read in the body of a loop does not count, and a for of or a for in has no condition.
 */
function clockLoops(code) {
  const found = [];
  for (const match of code.matchAll(/\b(while|for)\s*\(/g)) {
    const head = parenthesized(code, match.index + match[0].length - 1);
    if (head === null) continue;
    let condition = null;
    if (match[1] === "while") condition = head;
    else {
      const parts = topLevelParts(head);
      if (parts.length === 3) condition = parts[1];
    }
    if (condition !== null && CLOCK.test(condition)) found.push(match.index);
  }
  return found;
}

/** The reason of the line at index: on the line itself or in the comment lines directly above it. */
function reasonAt(lines, index) {
  const own = commentOf(lines[index]);
  if (own !== null && REASON.test(own)) return true;
  for (let at = index - 1; at >= 0 && COMMENT_LINE.test(lines[at]); at -= 1) {
    const text = commentOf(lines[at]);
    if (text !== null && REASON.test(text)) return true;
  }
  return false;
}

/** text with the characters inside its string literals replaced by spaces, so a loop or a clock named in a string does not count. */
function blankStrings(text) {
  let out = "";
  let quote = null;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quote === null) {
      if (char === '"' || char === "'" || char === "`") quote = char;
      out += char;
    } else if (char === "\\" && at + 1 < text.length) {
      out += "  ";
      at += 1;
    } else if (char === quote) {
      quote = null;
      out += char;
    } else {
      out += char === "\n" ? "\n" : " ";
    }
  }
  return out;
}

/** The line index of a character index of text. */
const lineOf = (starts, offset) => {
  let line = 0;
  while (line + 1 < starts.length && starts[line + 1] <= offset) line += 1;
  return line;
};

/** Finds the timers and the clock loops without a reason and the malformed markers of the files. read(file) returns the text of a file. */
export function findTimers(files, read) {
  const found = [];
  for (const file of files) {
    if (!PRODUCT.test(file)) continue;
    const lines = read(file).split("\n");
    // The code of the file without its comments, one line per line, so a loop head that spans lines is read whole.
    const code = lines.map(codeOf);
    const starts = [];
    let offset = 0;
    for (const line of code) {
      starts.push(offset);
      offset += line.length + 1;
    }
    const loops = new Set(clockLoops(blankStrings(code.join("\n"))).map((at) => lineOf(starts, at)));
    lines.forEach((line, index) => {
      const text = commentOf(line);
      if (text !== null && MARKER_WORD.test(text) && !REASON.test(text)) {
        found.push(`${file}:${index + 1}: timer marker without the form \`timer after|bound|clock <event>: <reason>\` or \`timer port: <reason>\`: ${line.trim()}`);
      }
      const timer = TIMER.exec(code[index])?.[1] ?? (loops.has(index) ? "loop on a clock" : null);
      if (timer !== null && !reasonAt(lines, index)) found.push(`${file}:${index + 1}: ${timer} without a stated reason: ${line.trim()}`);
    });
  }
  return found;
}

function trackedFiles() {
  return execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error("usage: node scripts/check-timers.mjs");
    process.exit(2);
  }
  const found = findTimers(trackedFiles(), (file) => readFileSync(join(ROOT, file), "utf8"));
  if (found.length > 0) {
    for (const line of found) console.error(line);
    console.error(`${found.length} timers have no stated reason. Wait for an event, or state on the line or in the comment lines right above it: timer after <event>: <reason>, timer bound <event>: <reason>, timer clock <event>: <reason> or timer port: <reason> (docs/spec/timers.md).`);
    process.exit(1);
  }
  console.log("Timer checks passed");
}
