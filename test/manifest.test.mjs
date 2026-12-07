import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../plugin.json", import.meta.url), "utf8"));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const diagnostics = JSON.parse(readFileSync(new URL("../diagnostics.json", import.meta.url), "utf8"));

/** 소스에서 등록한 공개 항목을 `<종류> <이름>` 으로 모은다. */
const registrations = (source) => [
  ...[...source.matchAll(/expose\.status\(\s*["']([^"']+)["']/g)].map((match) => `status ${match[1]}`),
  ...[...source.matchAll(/expose\.command\(\s*["']([^"']+)["']/g)].map((match) => `command ${match[1]}`),
  ...[...source.matchAll(/expose\.element\(\s*["']([^"']+)["']/g)].map((match) => `element ${match[1]}`),
].sort();
const kinds = { status: "status", commands: "command", element: "element" };
const declarations = (exposes) => Object.entries(exposes ?? {})
  .flatMap(([kind, entries]) => entries.map((entry) => `${kinds[kind]} ${entry.name}`))
  .sort();

test("the package publishes the manifest and the view page", () => {
  assert.ok(pkg.files.includes("plugin.json"));
  const page = manifest.surface.composition.page;
  assert.ok(existsSync(new URL(`../${page}`, import.meta.url)), page);
  assert.ok(pkg.files.some((entry) => page === entry || page.startsWith(`${entry}/`)), `${page} is published`);
  assert.equal(manifest.surface.module, undefined, "a view surface has no module");
});

test("compose and cursor preedit schemas use the supported range keywords", () => {
  const statuses = manifest.exposes.status;
  const compose = statuses.find(({ name }) => name === "terminal.compose").schema;
  const cursor = statuses.find(({ name }) => name === "terminal.cursor").schema.properties.preedit;
  const diagnostic = diagnostics.exposes.commands.find(({ name }) => name === "terminal.compose.update").params;
  for (const schema of [compose, cursor, diagnostic]) {
    assert.equal(Object.hasOwn(schema, "required"), false);
    assert.deepEqual(schema.properties.markedRange.type, ["object", "null"]);
    assert.equal(Object.hasOwn(schema.properties.markedRange, "required"), false);
    assert.equal(schema.properties.markedRange.properties.location.type, "integer");
    assert.equal(schema.properties.markedRange.properties.length.type, "integer");
  }
});

test("terminal.cursor declares its nullable screen frame", () => {
  const cursor = manifest.exposes.status.find(({ name }) => name === "terminal.cursor").schema;
  assert.deepEqual(cursor.properties.frame.type, ["object", "null"]);
  assert.deepEqual(Object.keys(cursor.properties.frame.properties).sort(), ["generation", "raster", "sequence"]);
  assert.ok(Object.values(cursor.properties.frame.properties).every(({ type }) => type === "integer"));
});

test("terminal.cursor declares its required nullable frame-effective caret", () => {
  const cursor = manifest.exposes.status.find(({ name }) => name === "terminal.cursor").schema;
  assert.deepEqual(cursor.properties.caret.type, ["object", "null"]);
  assert.deepEqual(Object.keys(cursor.properties.caret.properties).sort(), ["col", "row"]);
  assert.ok(Object.values(cursor.properties.caret.properties).every(({ type }) => type === "integer"));
  assert.match(manifest.exposes.status.find(({ name }) => name === "terminal.cursor").description,
    /frame-effective nullable caret/);
});

test("terminal.cursor declares its required nullable screen render metadata", () => {
  const cursor = manifest.exposes.status.find(({ name }) => name === "terminal.cursor").schema;
  assert.deepEqual(cursor.properties.render.type, ["object", "null"]);
  assert.equal(Object.hasOwn(cursor.properties.render, "description"), false,
    "the manifest schema dialect does not permit description on a schema object");
  assert.match(manifest.exposes.status.find(({ name }) => name === "terminal.cursor").description,
    /required nullable render/);
  assert.match(manifest.exposes.status.find(({ name }) => name === "terminal.cursor").description,
    /null means no matching draw/);
  assert.deepEqual(cursor.properties.render.properties.pixel.properties.format.enum, ["bgra8"]);
  assert.deepEqual(cursor.properties.render.properties.pixel.properties.alpha.enum, ["premultiplied"]);
  assert.deepEqual(cursor.properties.render.properties.underline.properties.colorSource.enum, ["glyph.foreground"]);
  assert.deepEqual(cursor.properties.render.properties.cursor.properties.color.type, ["string", "null"]);
});

test("the view page delegates terminal startup", () => {
  const source = readFileSync(new URL(`../${manifest.surface.composition.page}`, import.meta.url).pathname.replace(/\.html$/, ".js"), "utf8");
  assert.match(source, /startTerminal/);
});

test("registered terminal exposures match manifest declarations", () => {
  const viewSource = readFileSync(new URL("../ui/view.js", import.meta.url), "utf8");
  const terminalSource = readFileSync(new URL("../ui/terminal.js", import.meta.url), "utf8");
  assert.deepEqual(registrations(`${viewSource}\n${terminalSource}`), declarations(manifest.exposes));
});

// Every release holds the diagnostic declaration and its module, and only a diagnostic build reads them (core docs/spec/plugins.md).
test("diagnostics.json declares the entries its module registers and is published", () => {
  const source = readFileSync(new URL(`../${diagnostics.module}`, import.meta.url), "utf8");
  assert.deepEqual(registrations(source), declarations(diagnostics.exposes));
  for (const path of ["diagnostics.json", diagnostics.module]) {
    assert.equal(pkg.files.some((entry) => path === entry || path.startsWith(`${entry}/`)), true, `${path} is not published`);
  }
});

test("diagnostics.json declares the fixed source clock resolution with the supported enum keyword", { timeout: 5000 }, () => {
  const resolution = diagnostics.exposes.commands.find(({ name }) => name === "terminal.view.frames")
    .result.properties.sourceClock.properties.sourceResolutionMs;
  assert.deepEqual(resolution, { type: "number", enum: [1] });
});

test("the diagnostic entries inject preedit and record the IME trace", () => {
  const names = (kind) => diagnostics.exposes[kind].map((entry) => entry.name).sort();
  assert.deepEqual(names("status"), ["terminal.ime.trace", "terminal.pointer.trace", "terminal.view.frames"]);
  assert.deepEqual(names("commands"), ["terminal.compose.update", "terminal.ime.trace", "terminal.pointer.trace", "terminal.pty.pending", "terminal.screen.alter", "terminal.view.frames", "terminal.view.history"]);
});

test("the terminal exposes its session, state, input, preedit, paste, file drop, process list, screen.read, close commands, and view", () => {
  const names = (kind) => manifest.exposes[kind].map((entry) => entry.name).sort();
  assert.deepEqual(names("status"), ["terminal.actions", "terminal.activity", "terminal.compose", "terminal.cursor", "terminal.messages", "terminal.program", "terminal.program-state", "terminal.screen", "terminal.session", "terminal.state"]);
  assert.deepEqual(names("commands"), ["terminal.action.clear", "terminal.action.run", "terminal.action.set", "terminal.close", "terminal.copy", "terminal.cursor.set", "terminal.drop", "terminal.focus", "terminal.image.inline.delete", "terminal.input", "terminal.link.open", "terminal.messages.read", "terminal.messages.wait", "terminal.paste", "terminal.process.list", "terminal.screen.read", "terminal.screen.rows", "terminal.screen.scroll.read", "terminal.scrollback.set", "terminal.session.restart", "terminal.session.stage", "terminal.session.start", "terminal.submit"]);
  assert.deepEqual(names("element"), ["terminal.action", "terminal.ended", "terminal.restart", "terminal.scrollbar", "terminal.scrollbar.thumb", "terminal.view"]);
});

// The messages of core docs/spec/messaging.md#path-of-the-reads: the reads take the cursor {after, registration}, and the status
// names the registered folder. The schema form of a manifest has type, properties, items and enum only, so the descriptions state
// the bound of after and that no other member is accepted.
test("the messages commands declare the cursor parameters and terminal.messages the registered folder and the delivery", () => {
  for (const name of ["terminal.messages.read", "terminal.messages.wait"]) {
    const command = manifest.exposes.commands.find((entry) => entry.name === name);
    assert.ok(command, `${name} is declared`);
    assert.deepEqual(command.params, { type: "object", properties: { after: { type: "integer" }, registration: { type: "string" } } });
    assert.match(command.description, /after is an integer of at least 0/, name);
    assert.match(command.description, /no other member/, name);
  }
  const status = manifest.exposes.status.find((entry) => entry.name === "terminal.messages");
  assert.ok(status, "terminal.messages is declared");
  assert.deepEqual(Object.keys(status.schema.properties), ["folder", "registration", "held", "decided", "dropped", "last"],
    "terminal.messages holds the delivery beside the registration (core docs/spec/messaging.md#delivery)");
  assert.deepEqual(status.schema.properties.held.properties.reason.enum, ["blocked", "notice", "composition", "typing", "input-held"]);
  assert.deepEqual(status.schema.properties.last.properties.state.enum, ["delivered", "reported", "refused", "skipped"]);
  assert.deepEqual(status.schema.properties.decided.items.properties.state.enum, ["held", "delivered", "reported", "refused", "skipped"]);
});

// Core reads the activity of a tab from the status entries that declare activity: true (core docs/spec/activity.md#declaration);
// terminal.activity is the only status of the terminal whose value is an activity (P167-1).
test("the status terminal.activity declares activity for core and no other status does", { timeout: 1000 }, () => {
  const marked = manifest.exposes.status.filter((entry) => entry.activity !== undefined).map((entry) => [entry.name, entry.activity]);
  assert.deepEqual(marked, [["terminal.activity", true]]);
});

test("the context menu of the surface copies and pastes", () => {
  assert.deepEqual(manifest.surface.menu, [
    { command: "terminal.copy", title: "복사" },
    { command: "terminal.paste", title: "붙여넣기" },
  ]);
  for (const { command } of manifest.surface.menu) {
    assert.ok(manifest.exposes.commands.some((entry) => entry.name === command), `${command} is not declared`);
  }
});

test("the image region declares the copy presentation mode", { timeout: 1000 }, () => {
  const [region] = manifest.surface.composition.regions;
  assert.equal(region.kind, "image");
  assert.equal(region.present, "copy");
});

// A range ^0.0.z admits the sidecar 0.0.z and every later 0.0 release (core docs/spec/installation.md#versions-and-ranges).
// The view requires background of each view event, which the VT sidecar carries since 0.0.31 (sidecars/vt S185, P151); the
// owned sessions carry S249 to S253 since 0.0.41, which the members of an agent room need (P217); 0.0.48 has a
// line guard reads a control character of inserted text as its key, so a Ctrl-C of terminal.input discards an untracked line (S269, P233);
// 0.0.49 accepts an open without image after a reconnect (S271, P234); 0.0.51 answers a drawing state of a lower generation (S273) and
// ends a client that closed its connection without an error (S275, P235); the plugin requires 0.0.53, which sends the state of the
// alternate screen after each output that changes it, also while the region draws no frame (S296, P261), 0.0.54, which keeps the
// surface of an ended session with its last screen and starts its next session at an open with restart (P266), and 0.0.55, which takes
// `browser` of the open request (S305, P270) and answers the open of a page whose region is hidden on a surface whose session runs with
// the session event of that session (S304, P271), so the plugin requires 0.0.55 (P281). An installation keeps the
// sidecar version in use while it satisfies every range, so only a raised lower bound installs a newer sidecar (core
// docs/spec/installation.md#version-selection).
test("the plugin requires the VT sidecar release that opens the addresses of a session in its window (P151, P217, P233, P234, P235, P261, P266, P281)", { timeout: 1000 }, () => {
  assert.deepEqual(manifest.dependencies, { "@soksak/sidecar-vt-alacritty": "^0.0.55" });
});

test("the tabs name the status terminal.program-state as their program state (P211)", { timeout: 1000 }, () => {
  assert.equal(manifest.surface.program, "terminal.program-state");
});

// A plugin that requires a terminal names the category, and core lists this plugin among its providers (core docs/spec/plugins.md#plugin-categories, P238).
test("the plugin declares the plugin category terminal (P238)", { timeout: 1000 }, () => {
  assert.deepEqual(manifest.categories, ["terminal"]);
});

test("the plugin declares owned sessions, which its tabs attach to (P210-2)", { timeout: 1000 }, () => {
  assert.equal(manifest.sessions, true);
});

test("the surface declares the tab parameters session, which attaches a tab to an owned session (P215), title, which names the tab (P218), directory, which starts the session there (P223), and program, args and role, which start an agent with a role (P224)", () => {
  assert.deepEqual(manifest.surface.params, {
    type: "object",
    properties: {
      session: { type: "string" },
      title: { type: "string" },
      directory: { type: "string" },
      program: { type: "string" },
      args: { type: "array", items: { type: "string" } },
      role: { type: ["string", "null"] },
      deferred: { type: "boolean" },
    },
  });
});

// A background session starts as the surface of the tab would start it, because the surface that becomes visible attaches to it: in
// the start directory of the tab and with the program, the arguments and the directory of its parameters (core
// docs/spec/plugins.md#background-sessions, P232).
test("the background session takes the start directory and the program parameters of the tab (P232)", { timeout: 1000 }, () => {
  assert.deepEqual(manifest.background, {
    sidecar: "@soksak/sidecar-vt-alacritty",
    operation: "open",
    settings: { shell: "shell", browser: "browser" },
    directory: "directory",
    params: { program: "program", args: "args", directory: "directory" },
  });
});

// A background session gets BROWSER and the open of the window as the session of a shown tab does, from the same setting
// (docs/spec/session-environment.md#web-addresses, P270).
test("the setting browser is a toggle that is on by default and goes to the background session too (P270)", () => {
  const items = manifest.settings.flatMap((page) => page.sections.flatMap((section) => section.items));
  const item = items.find((entry) => entry.key === "browser");
  assert.deepEqual({ component: item?.component, default: item?.default }, { component: "Toggle", default: true });
  assert.equal(manifest.background.settings.browser, "browser");
});

// The settings are declared in the declaration form (docs/spec/settings.md#declarations): a page of sections of items, one item for
// each key the plugin declares, and the maker is declared as the other plugin repositories declare it.
test("the settings are one page of sections of items, one item for each key, and the maker is soksak", () => {
  assert.equal(manifest.maker, "soksak");
  assert.ok(Array.isArray(manifest.settings), "settings is an array of pages");
  assert.deepEqual(manifest.settings.map((page) => page.id), ["terminal"]);
  const keys = manifest.settings[0].sections.flatMap((section) => section.items.map((item) => item.key));
  const declared = [
  "cursor.shape",
  "cursor.blink",
  "cursor.interval",
  "cursor.idleTimeout",
  "cursor.unfocused",
  "clipboard.program",
  "font.family",
  "shell",
  "browser",
  "title",
  "notifications",
  "scrollbar.track",
  "scrollbar.thumb",
  "scrollReadQuiet",
  "scrollbar.width",
  "scrollbar.shape",
  "padding.top",
  "padding.right",
  "padding.bottom",
  "padding.left",
  ];
  assert.deepEqual([...keys].sort(), [...declared].sort());
});
