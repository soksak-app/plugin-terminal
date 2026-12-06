// make check-range checks the commit messages and the checklist history of a range, because a published commit is kept
// (F274-terminal, P122). CI runs it on the commits since the previous release tag, whatever started the run, and no git hook
// runs at a push (P276, core docs/spec/installation.md#release-checks).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const makefile = readFileSync(new URL("../Makefile", import.meta.url), "utf8");
const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");

test("make check-range runs only the commit message check and the checklist history check of RANGE (F274-terminal, P122, P276)", () => {
  const target = /^check-range:([^\n]*)\n((?:\t[^\n]*\n)+)/m.exec(makefile);
  assert.ok(target, "the Makefile has no check-range target");
  assert.equal(target[1].trim(), "", `check-range depends on ${target[1].trim()}`);
  assert.deepEqual(target[2].trim().split("\n").map((line) => line.trim()), [
    '@test -n "$(RANGE)" || { echo "make check-range RANGE=<revision range>" >&2; exit 2; }',
    'pnpm exec sok-check commits "$(RANGE)"',
    'pnpm exec sok-check docs --range "$(RANGE)"',
  ]);
});

test("CI runs make check-range on the commits since the previous release tag and no kit command of its own (P122, P276)", () => {
  assert.match(ci, /^ {10}fetch-depth: 0$/m, "the checkout of ci.yml must fetch every commit and tag");
  const step = /^ {6}- name: Commits since the previous release\n {8}run: ([^\n]*)$/m.exec(ci);
  assert.ok(step, "ci.yml has no step for the commits since the previous release");
  assert.equal(step[1], 'make check-range RANGE="$(git describe --tags --abbrev=0)..HEAD"');
  assert.doesNotMatch(ci, /github\.event/, "no step of ci.yml may depend on the event that started it");
  assert.doesNotMatch(ci, /sok-check/, "ci.yml must run the kit commands through the Makefile");
});

test("no git hook runs at a push (P276)", () => {
  assert.equal(existsSync(new URL("../.githooks/pre-push", import.meta.url)), false, "a pre-push hook runs checks at a push");
});
