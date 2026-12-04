// The words of the tracked files of this repository: a stand-in of a test is called a mock, and no tracked file names or
// holds the rejected word for it, in any case, in its path or its text. The word is assembled here, so this file does not hold it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const rejected = ["f", "a", "k", "e"].join("");
const pattern = new RegExp(rejected, "i");

test("no tracked file names or holds the rejected word for a mock (P260)", () => {
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  assert.ok(files.length > 0, "git lists the tracked files");
  const found = [];
  for (const file of files) {
    if (pattern.test(file)) found.push(`${file}: path`);
    let text;
    try {
      text = readFileSync(join(root, file), "utf8");
    } catch {
      continue; // A tracked path removed from the working tree holds no text.
    }
    text.split("\n").forEach((line, index) => {
      if (pattern.test(line)) found.push(`${file}:${index + 1}`);
    });
  }
  assert.deepEqual(found, [], `use "mock" in place of "${rejected}"`);
});
