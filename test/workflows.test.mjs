// The workflows run make check after make test (core F238-c-24): ci.yml runs make test first, then make check, and release.yml
// runs ci.yml as its checks before it runs make pack.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/** The make targets that the run steps of a workflow file invoke, in order. */
function makeTargets(file) {
  return readFileSync(path.join(ROOT, ".github", "workflows", file), "utf8").split("\n")
    .map((line) => /^\s*-?\s*run:\s*(.*)$/.exec(line)?.[1] ?? "")
    .filter((command) => /^make(\s|$)/.test(command))
    .map((command) => command.split(/\s+/)[1]);
}

for (const file of ["ci.yml"]) {
  test(`${file} runs make check after make test`, () => {
    const targets = makeTargets(file);
    const test = targets.indexOf("test");
    const check = targets.indexOf("check");
    assert.ok(test !== -1, `${file} runs make test (targets: ${targets.join(", ") || "none"})`);
    assert.ok(check > test, `${file} runs make check after make test (targets: ${targets.join(", ") || "none"})`);
  });
}

test("release.yml runs make pack", () => {
  const targets = makeTargets("release.yml");
  assert.ok(targets.includes("pack"), `release.yml runs make pack (targets: ${targets.join(", ") || "none"})`);
});

// A person starts the release (gh workflow run release.yml --ref main), and a push to main runs only ci.yml. The release
// runs ci.yml and the release gate, and writes the release with pnpm pack; it downloads
// no core release, and no workflow checks out another repository; the plugin declares no dependency on the plugin API of core
// (core docs/spec/plugins.md).
const RELEASE_TEXT = readFileSync(path.join(ROOT, ".github", "workflows", "release.yml"), "utf8");
const PACKAGE = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));

test("a person starts the release, a push to main runs only the checks, and the release runs ci.yml and the release gate", { timeout: 1000 }, () => {
  assert.match(RELEASE_TEXT, /^on:\n {2}workflow_dispatch:\n(?! )/m, "release.yml must start only on workflow_dispatch");
  assert.doesNotMatch(RELEASE_TEXT, /^ {2}push:/m, "release.yml must not start on a push");
  assert.doesNotMatch(RELEASE_TEXT, /^\s*tags:/m, "release.yml must not start on a pushed tag");
  assert.match(RELEASE_TEXT, /^\s*uses: \.\/\.github\/workflows\/ci\.yml$/m, "release.yml must run ci.yml as its checks");
  const ci = readFileSync(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8");
  assert.match(ci, /^on:\n(?: {2}.+\n)* {2}workflow_call:/m, "ci.yml must be callable by release.yml");
  assert.match(ci, /^on:\n {2}push:\n {4}branches: \[main\]\n/m, "ci.yml must run on a push to main");
  assert.match(ci, /github\.event_name == 'push' && github\.event\.before/, "the pushed range step must run only on a push or a pull request");
  assert.match(RELEASE_TEXT, /sok-check release package\.json docs\/features\.md/, "release.yml must run the release gate");
  assert.match(RELEASE_TEXT, /git ls-remote origin refs\/heads\/main/, "the release must require the run commit to be the head of main");
  assert.match(RELEASE_TEXT, /git ls-remote --tags origin "refs\/tags\/v\$VERSION"/, "the release must require the tag to be absent");
});

test("the release writes the pnpm pack file of the plugin and downloads no core release", { timeout: 1000 }, () => {
  assert.match(RELEASE_TEXT, /^\s*run: make pack OUT=dist$/m, "release.yml must run make pack OUT=dist");
  for (const [pattern, what] of [[/gh release download/, "a release download"], [/CORE_RELEASE|CORE_HOST/, "a core release variable"],
    [/SOK=/, "a sok path"], [/go build|cargo build/, "a build of sok"]]) {
    assert.doesNotMatch(RELEASE_TEXT, pattern, `release.yml must not hold ${what}`);
  }
});

test("make pack writes the release with pnpm pack into the folder that OUT names", { timeout: 5000 }, () => {
  const result = spawnSync("make", ["-n", "pack", "OUT=/releases"], { cwd: ROOT, encoding: "utf8", timeout: 4000 });
  assert.equal(result.status, 0, result.stderr);
  const commands = result.stdout.trim().split("\n");
  assert.equal(commands.at(-1), "pnpm pack --pack-destination /releases", `make pack runs ${JSON.stringify(commands)}`);
  // check-candidate-install runs the sok of an installed application that SOK names; no pack target uses it.
  assert.doesNotMatch(readFileSync(path.join(ROOT, "Makefile"), "utf8"), /plugin pack|PACK_FLAGS/, "the Makefile must not pack with a sok");
});

test("the release holds diagnostics.json and its module, which the hosts of a diagnostic build read", { timeout: 1000 }, () => {
  const { module } = JSON.parse(readFileSync(path.join(ROOT, "diagnostics.json"), "utf8"));
  for (const file of ["diagnostics.json", module]) {
    assert.ok(PACKAGE.files.some((entry) => file === entry || file.startsWith(`${entry}/`)), `package.json files must list ${file}: ${JSON.stringify(PACKAGE.files)}`);
  }
});

test("no workflow checks out another repository", { timeout: 1000 }, () => {
  const folder = path.join(ROOT, ".github", "workflows");
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".yml"))) {
    assert.doesNotMatch(readFileSync(path.join(folder, file), "utf8"), /^\s*repository:/m, `${file} checks out another repository`);
  }
});

test("no workflow names the plugin API of core (P144)", { timeout: 1000 }, () => {
  const folder = path.join(ROOT, ".github", "workflows");
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".yml"))) {
    assert.doesNotMatch(readFileSync(path.join(folder, file), "utf8"), /plugin-api/, `${file} names the plugin API`);
  }
});

// The checks are the commands of the kit releases and check-manifest, which reads the manifest with the readers of the plugin API
// release that package.json pins (P157); no check reads a core checkout or another tool of core. The target create-dev-links is an
// installation step that links a developer's core checkout (core docs/operations/install.md#local-development-links), and CI does
// not run it, so its recipe is not a check and is left out of the scan.
const withoutDevLinkRecipe = (makefile) => makefile.replace(/^create-dev-links:\n(?:\t.*\n)+/m, "");
test("the checks come from the kit releases and the manifest check of the pinned plugin API release", { timeout: 1000 }, () => {
  for (const file of ["Makefile", ".githooks/commit-msg", ".githooks/pre-commit"]) {
    let text = readFileSync(path.join(ROOT, file), "utf8");
    if (file === "Makefile") text = withoutDevLinkRecipe(text);
    assert.doesNotMatch(text, /CORE_PLUGIN_API_DIR|soksak-exposure|soksak-engines|soksak-view-check|view-check|node_modules\/@soksak|check-test-cases/,
      `${file} must run only the commands of the kit releases and the manifest check`);
  }
});
