// The window checks of the terminal surface: its PTY children and shells, padding, titles, notifications, links, history, input and
// output through the terminal sidecar, inline images, theme, cursor, font, native drags, selection, paste, file drop, diagnostic
// entries, session errors and fixed cells during a divider drag.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { basename, dirname, join } from "node:path";
import test from "node:test";

import { APPS, drag, failure, open } from "@soksak/window-check/app.mjs";
import { fresh, POSIX_SHELL } from "./start.mjs";
import { terminalProcessSnapshot } from "./terminal-processes.mjs";
import { currentEventOffsets, readEventErrors } from "@soksak/window-check/event-log.mjs";
import { ensureTerminals, readScreenUntil } from "./terminal-screen.mjs";

const WINDOWS = process.platform === "win32";

// A 1x1 RGBA PNG image.
const PNG = Buffer.from("89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082", "hex");


async function closeTerminalTabs(session) {
  const grid = await session.get("core.grid");
  for (const tab of grid.cards.flatMap((card) => card.tabs).filter((tab) => tab.plugin === "terminal")) {
    await session.run("core.tab.close", { tab: tab.id });
  }
}





async function assertGridFillsPlane(session, message) {
  const grid = await session.get("core.grid");
  assert.ok(grid?.plane, `${message}: grid has no plane measurement`);
  assert.equal(Math.round(grid.width), Math.round(grid.plane.w),
    `${message}: grid width ${grid.width} does not fill plane width ${grid.plane.w}`);
  assert.equal(Math.round(grid.height), Math.round(grid.plane.h),
    `${message}: grid height ${grid.height} does not fill plane height ${grid.plane.h}`);
}

for (const app of Object.values(APPS)) {
  test(`${app.name}: closing terminal tabs reaps every PTY child without killing the shared service`, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    const grid = await s.get("core.grid");
    const tab = grid.cards.flatMap((card) => card.tabs).find((item) => item.plugin === "terminal");
    assert.ok(tab, "the fixture must contain a terminal tab");
    await s.run("core.tab.select", { tab: tab.id });
    const terminals = await ensureTerminals(s, 3);
    assert.equal(terminals.length, 3, "the close test requires three terminal sessions");
    await s.presented();

    const before = terminalProcessSnapshot(app.configDir);
    assert.equal(before.shells.length, 3, "three open terminal sessions must own three PTY children");

    await closeTerminalTabs(s);
    // Layout settlement does not await project persistence. Flush awaits tab
    // cleanup and the persistent service's authoritative retain response.
    await s.run("core.projects.flush");
    await s.until(
      "core.surfaces",
      (current) => current.every((surface) => surface.plugin !== "terminal"),
      "terminal surfaces did not close",
    );
    const after = terminalProcessSnapshot(app.configDir);
    assert.equal(after.service, before.service, "closing tabs must not recreate the shared terminal service");
    assert.deepEqual(after.shells, [], "completed layout retention must reap every PTY child");
  });

  test(`${app.name}: padding settings inset the terminal grid and show the terminal background`, { timeout: 120000 }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    const padding = { top: 6, right: 10, bottom: 14, left: 18 };
    const set = (side, value) => s.run("core.settings.change", { key: `terminal.padding.${side}`, value, scope: "common" });
    s.cleanup(async () => {
      for (const side of Object.keys(padding)) await set(side, 0);
    });
    const before = await s.rect("terminal.view", undefined, surface);
    const { cols, rows } = await s.get("terminal.session", surface);
    for (const [side, value] of Object.entries(padding)) await set(side, value);
    // The grid is set again to fit the drawing region inside the padding.
    await s.until("terminal.session", (session) => session.cols < cols && session.rows < rows,
      "the terminal grid did not shrink inside the padding", { surface });
    const view = await s.rect("terminal.view", undefined, surface);
    const inset = { top: view.y - before.y, right: before.x + before.width - (view.x + view.width),
      bottom: before.y + before.height - (view.y + view.height), left: view.x - before.x };
    assert.deepEqual(inset, padding, `the view is not inset by the padding: ${JSON.stringify({ before, view })}`);
    // The native drawing region follows the inner region.
    const frame = { x: view.document.x + view.x, y: view.document.y + view.y, width: view.width, height: view.height };
    await s.until("host.window", (window) => window.regions.some((region) => region.surface === surface &&
      Object.keys(frame).every((key) => Math.abs(region.frame[key] - frame[key]) <= 1)),
      `the image region did not follow the padded view ${JSON.stringify(frame)}`);
  });

  test(`${app.name}: the login shell setting starts the account's login shell as a login shell`, { skip: POSIX_SHELL }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const existing = await ensureTerminals(s, 1);
    await s.run("core.settings.change", { key: "terminal.shell", value: "login", scope: "common" });
    // A setting applies to sessions that open after it. Opens a new terminal.
    const terminals = await ensureTerminals(s, existing.length + 1);
    const opened = terminals.find((terminal) => !existing.some((item) => item.surface === terminal.surface));
    assert.ok(opened, "no new terminal opened after the setting changed");
    const expected = `-${basename(userInfo().shell)}`;
    await s.run("terminal.input", { bytes: "printf 'ARGV0=%s\\n' \"$0\"\r" }, opened.surface);
    await readScreenUntil(s, opened.surface, (lines) => lines.some((line) => line.trim() === `ARGV0=${expected}`),
      `the new terminal did not start ${userInfo().shell} as a login shell (argv0 ${expected})`);
  });

  for (const shell of ["/bin/zsh", "/bin/bash"]) {
    test(`${app.name}: a resize redraws a wrapped ${basename(shell)} input line without rows of the previous width`, { skip: POSIX_SHELL }, async (t) => {
      const s = await open(t, app);
      await fresh(s);
      s.cleanup(() => closeTerminalTabs(s));
      const existing = await ensureTerminals(s, 1);
      await s.run("core.settings.change", { key: "terminal.shell", value: shell, scope: "common" });
      const terminals = await ensureTerminals(s, existing.length + 1);
      const opened = terminals.find((terminal) => !existing.some((item) => item.surface === terminal.surface));
      assert.ok(opened, "no new terminal opened after the setting changed");
      // The shell integration must report the first prompt so that a size change erases the prompt rows.
      await s.until("terminal.session", (session) => session.vendor?.shell?.marker === "prompt.start",
        `${shell} did not report an OSC 133 prompt start`, { surface: opened.surface });
      const { cols } = await s.get("terminal.session", opened.surface);
      // Rows of the screen state omit the trailing default cells, so each row is padded to the column count. Joining the rows after the output row gives the logical row of the prompt.
      const rowsOf = (lines, width) => lines.map((row) => row.map((cell) =>
        cell.ch === undefined ? " ".repeat(cell.width) : cell.ch).join("").padEnd(width, " "));
      // The output row directly above the prompt must also stay after the size change. A wrong number of rows that the shell moves up overwrites this row.
      const above = "ABOVE-LINE";
      await s.run("terminal.input", { bytes: `printf '${above}\\n'\r` }, opened.surface);
      await s.until("terminal.screen", (lines) => {
        const rows = rowsOf(lines, cols);
        const index = rows.lastIndexOf(above.padEnd(cols, " "));
        return index >= 0 && rows[index + 1]?.trim().length > 0;
      }, `${shell} did not show a prompt after the output line`, { surface: opened.surface });
      // Makes the input take close to two rows without running it. The blanks are only at the start, so they do not fall on a row boundary.
      const input = `true START-${"x".repeat(Math.max(20, cols - 20))}-END`;
      await s.run("terminal.input", { bytes: input }, opened.surface);
      const promptLine = (rows, width) => {
        const index = rows.lastIndexOf(above.padEnd(width, " "));
        return index < 0 ? null : { row: index + 1, text: rows.slice(index + 1).join("") };
      };
      // A reflow that narrows the screen keeps the cursor row and moves the rows above it into the history (the prompt with a project folder path
      // takes several rows at a narrow width). The order of the output row and the prompt is read from the history and the screen in sequence. The history is read
      // by moving the viewport with a declared command and then returns to the latest output.
      const history = async (width) => {
        const { scrollback, rows } = await s.get("terminal.session", opened.surface);
        if (scrollback.history === 0) return [];
        assert.ok(scrollback.history <= rows, `${scrollback.history} history rows do not fit one screen of ${rows} rows`);
        await s.run("terminal.scrollback.set", { offset: scrollback.history }, opened.surface);
        await s.until("terminal.session", (value) => value.scrollback.offset === scrollback.history,
          "the viewport did not move to the oldest history row", { surface: opened.surface });
        const earlier = rowsOf(await s.get("terminal.screen", opened.surface), width).slice(0, scrollback.history);
        await s.run("terminal.scrollback.set", { offset: 0 }, opened.surface);
        await s.until("terminal.session", (value) => value.scrollback.offset === 0,
          "the viewport did not return to the newest output", { surface: opened.surface });
        return earlier;
      };
      // The prompt and the input must continue once on the row right after the output row, and the cursor must be at the end of the input.
      const consistent = async (width, label, prompt) => {
        let measured = "";
        // When the shell redraws, the input appears once on the screen. Before the redraw the engine has erased the prompt row, so
        // there is none. The screen must be of the new width: the message of the width before the change also shows the input
        // once, and a cursor position read from it belongs to the old layout.
        try {
          await s.until("terminal.screen", (lines) => {
            const rows = rowsOf(lines, width);
            const count = rows.join("").split("START-").length - 1;
            measured = `START- ${count} times in ${JSON.stringify(rows.join("").trimEnd())}`;
            return count === 1 && rows.join("").includes(input) && rows.every((row) => row.length === width);
          }, `${label}: the screen did not show the input once`, { surface: opened.surface });
        } catch (error) {
          const { vendor } = await s.get("terminal.session", opened.surface);
          throw new Error(`${label}: the input is not shown once: ${measured}; last shell mark ${JSON.stringify(vendor?.shell)}`);
        }
        // The shell erases its line and draws it again in separate writes, so the cursor stands at the end of the input only
        // when the drawing finished; the rows are read after the cursor, never between the erasing and the drawing.
        const drawn = rowsOf(await s.get("terminal.screen", opened.surface), width);
        const end = drawn.join("").indexOf(input) + input.length;
        try {
          await s.until("terminal.cursor",
            (value) => value.row === Math.floor(end / width) && value.col === end % width,
            `${label}: the cursor is not after the input end at row ${Math.floor(end / width)} col ${end % width}`,
            { surface: opened.surface });
        } catch (error) {
          const { scrollback, cols: liveCols } = await s.get("terminal.session", opened.surface);
          const rows = rowsOf(await s.get("terminal.screen", opened.surface), width);
          error.message += `; the session holds cols ${liveCols} with scrollback ${JSON.stringify(scrollback)} ` +
            `and rows ${JSON.stringify(rows.map((row) => row.trimEnd()))}`;
          throw error;
        }
        const earlier = await history(width);
        const current = rowsOf(await s.get("terminal.screen", opened.surface), width);
        const all = [...earlier, ...current];
        const line = promptLine(all, width);
        const count = all.join("").split("START-").length - 1;
        const starts = line && (prompt === undefined ? line.text.indexOf(input) > 0 : line.text.startsWith(prompt + input));
        assert.ok(count === 1 && starts, `${label}: the prompt line does not follow ${above} once: START- ${count} times in ` +
          `${JSON.stringify(all.map((row) => row.trimEnd()))} (${earlier.length} history rows)`);
        return line.text.slice(0, line.text.indexOf(input));
      };
      const prompt = await consistent(cols, "before the resize");
      const grid = await s.get("core.grid");
      const card = grid.cards.find((item) => item.active === opened.surface);
      assert.ok(card && card.c0 > 0, "the new terminal card has no left boundary");
      const start = grid.lines.x[card.c0];
      await s.run("core.boundary.move", { axis: "x", line: card.c0, position: start + Math.round(card.w / 2) });
      const narrow = (await s.until("terminal.session", (session) => session.cols < cols,
        "the terminal did not narrow", { surface: opened.surface })).cols;
      await consistent(narrow, `after narrowing to ${narrow} columns`, prompt);
      await s.run("core.boundary.move", { axis: "x", line: card.c0, position: start });
      await s.until("terminal.session", (session) => session.cols === cols,
        "the terminal did not return to its width", { surface: opened.surface });
      await consistent(cols, `after widening to ${cols} columns`, prompt);
      // Dragging the boundary changes the size repeatedly, also while the shell redraws.
      await drag(s, { axis: "x", line: card.c0, dx: Math.round(card.w / 2), dy: 0, ms: 96, times: 1 });
      await s.until("terminal.session", (session) => session.cols === cols,
        "the terminal did not return to its width after the drag", { surface: opened.surface });
      await consistent(cols, `after a divider drag`, prompt);
    });
  }

  test(`${app.name}: the terminal tab shows the program title unless the title setting is name`, { skip: POSIX_SHELL }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const [terminal] = await ensureTerminals(s, 1);
    const label = (grid) => grid.cards.flatMap((card) => card.tabs).find((tab) => tab.id === terminal.surface)?.label;
    await s.run("terminal.input", { bytes: "printf '\\033]2;TITLE-CHECK\\007'\r" }, terminal.surface);
    await s.until("core.grid", (grid) => label(grid) === "TITLE-CHECK",
      "the tab did not show the program title");
    await s.run("core.settings.change", { key: "terminal.title", value: "name", scope: "common" });
    await s.until("core.grid", (grid) => label(grid) === null, "the name setting kept the program title");
    await s.run("core.settings.change", { key: "terminal.title", value: "program", scope: "common" });
    await s.until("core.grid", (grid) => label(grid) === "TITLE-CHECK", "the program setting did not show the last title");
    // Resetting the title (an empty title) returns to the tab name.
    await s.run("terminal.input", { bytes: "printf '\\033]2;\\007'\r" }, terminal.surface);
    await s.until("core.grid", (grid) => label(grid) === null, "an empty program title did not remove the title");
  });

  test(`${app.name}: an OSC 9 notification from a terminal out of view becomes a tab notice until the tab is in view`, { skip: POSIX_SHELL }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const [shown, hidden] = await ensureTerminals(s, 2);
    const cardOf = (grid, surface) => grid.cards.find((card) => card.tabs.some((tab) => tab.id === surface));
    const notice = (grid, surface) => cardOf(grid, surface).tabs.find((tab) => tab.id === surface).notice;
    await s.run("core.card.focus", { card: cardOf(await s.get("core.grid"), shown.surface).id });
    await s.until("core.grid", (grid) => cardOf(grid, shown.surface).focused, "the first terminal card did not take focus");
    // No notification is kept for a visible tab (the active tab of the focused card).
    await s.run("terminal.input", { bytes: "printf '\\033]9;SHOWN-NOTICE\\007'\r" }, shown.surface);
    await s.until("terminal.session", (session) => session.vendor?.notification === "SHOWN-NOTICE",
      "the focused terminal did not receive its notification", { surface: shown.surface });
    assert.equal(notice(await s.get("core.grid"), shown.surface), null, "the tab in view received a notice");
    await s.run("terminal.input", { bytes: "printf '\\033]9;NOTICE-CHECK\\007'\r" }, hidden.surface);
    await s.until("core.grid", (grid) => notice(grid, hidden.surface) === "NOTICE-CHECK",
      "the terminal out of view did not show a tab notice");
    await s.run("core.card.focus", { card: cardOf(await s.get("core.grid"), hidden.surface).id });
    await s.until("core.grid", (grid) => notice(grid, hidden.surface) === null,
      "the notice stayed after the tab came into view");
  });

  test(`${app.name}: an OSC 9 notification from a terminal out of view follows the system policy and then the tab policy`, { skip: POSIX_SHELL }, async (t) => {
      const s = await open(t, app);
      await fresh(s);
      s.cleanup(() => closeTerminalTabs(s));
      const [shown, hidden] = await ensureTerminals(s, 2);
      const cardOf = (grid, surface) => grid.cards.find((card) => card.tabs.some((tab) => tab.id === surface));
      await s.run("core.card.focus", { card: cardOf(await s.get("core.grid"), shown.surface).id });
      await s.until("core.grid", (grid) => cardOf(grid, shown.surface).focused, "the first terminal card did not take focus");
      await s.run("core.settings.change", { key: "terminal.notifications", value: "system", scope: "common" });
      // An authorization that the person has not decided makes the post show the system question, and no event of the window
      // answers it, so the check fails before the post with what the person has to do.
      if ((await s.get("core.notifications")).authorization === "notDetermined") {
        throw new Error(`${app.name}: the notification authorization of this application is not decided; answer its system notification prompt once`);
      }
      await s.run("terminal.input", { bytes: "printf '\\033]9;SYSTEM-POLICY\\007'\r" }, hidden.surface);
      await s.until("terminal.session", (session) => session.vendor?.notification === "SYSTEM-POLICY",
        "the system notification policy did not reach the terminal", { surface: hidden.surface });
      // The result of the system policy is one of: posted, native error, or denied permission. A denial is reported only through the permission state, without a post or an error
      // (V5-111). The notification permission of the application bundle is set only when the user answers the system question.
      const decided = (state) => state.posted.includes(hidden.surface) || state.error !== null || state.authorization === "denied";
      await s.until("core.notifications", decided,
        "the system notification policy produced neither a post, a native error, nor a denied authorization");
      assert.equal((await s.get("core.grid")).cards.flatMap((card) => card.tabs).find((tab) => tab.id === hidden.surface).notice,
        null, "the system notification policy fell back to a tab notice");
      await s.run("core.settings.change", { key: "terminal.notifications", value: "tab", scope: "common" });
      const posted = (await s.get("core.notifications")).posted.length;
      await s.run("terminal.input", { bytes: "printf '\\033]9;TAB-NOTICE\\007'\r" }, hidden.surface);
      const notice = (grid, surface) => grid.cards.find((card) => card.tabs.some((tab) => tab.id === surface)).tabs.find((tab) => tab.id === surface).notice;
      await s.until("core.grid", (grid) => notice(grid, hidden.surface) === "TAB-NOTICE",
        "the terminal out of view did not show a tab notice");
      assert.equal((await s.get("core.notifications")).posted.length, posted, "the tab policy posted a system notification");
      await s.run("core.card.focus", { card: cardOf(await s.get("core.grid"), hidden.surface).id });
      await s.until("core.grid", (grid) => notice(grid, hidden.surface) === null,
        "the tab notice stayed after the tab came into view");
    });

  test(`${app.name}: clear leaves no history and hides the scrollbar`, { skip: POSIX_SHELL }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    await s.run("terminal.input", { bytes: "i=0; while [ $i -lt 60 ]; do echo row$i; i=$((i+1)); done\r" }, surface);
    await s.until("terminal.session", (session) => session.scrollback?.history > 0, "the rows did not exceed the screen", { surface });
    // macOS clear sends ED 3 and ED 2. Runs the command with the clear sequence that macOS sends.
    await s.run("terminal.input", { bytes: "clear; printf '\\n한\\n'\r" }, surface);
    await readScreenUntil(s, surface, (lines) => lines.some((line) => line.trim() === "한"), "the output after clear did not render");
    const session = await s.until("terminal.session", (value) => value.scrollback?.history === 0,
      "clear left lines in the history", { surface });
    const track = await s.rect("terminal.scrollbar", undefined, surface);
    assert.equal(track.width, 0, `the scrollbar is shown without history: ${JSON.stringify({ track, scrollback: session.scrollback })}`);
  });

  // P163: the alternate screen holds no scrollback and shows no scrollbar, and the primary track returns with the history.
  test(`${app.name}: the alternate screen shows no scrollbar and the primary track returns with its history`, { skip: POSIX_SHELL }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    await s.run("terminal.input", { bytes: "i=0; while [ $i -lt 60 ]; do echo row$i; i=$((i+1)); done\r" }, surface);
    await s.until("terminal.session", (session) => session.scrollback?.history > 0, "the rows did not exceed the screen", { surface });
    const primary = await s.rect("terminal.scrollbar", undefined, surface);
    assert.ok(primary.width > 0, `the primary screen with history shows no scrollbar: ${JSON.stringify(primary)}`);
    // less holds the alternate screen. Its exit is the key q, sent in the cleanup as well when the check fails before it.
    s.cleanup(() => s.run("terminal.input", { bytes: "q" }, surface));
    await s.run("terminal.input", { bytes: "i=0; while [ $i -lt 200 ]; do printf 'ITEM%03d\\n' $i; i=$((i+1)); done | less\r" }, surface);
    await readScreenUntil(s, surface, (lines) => lines[0] === "ITEM000", "less did not show the first item");
    const alternate = await s.rect("terminal.scrollbar", undefined, surface);
    assert.equal(alternate.width, 0, `the alternate screen shows a scrollbar: ${JSON.stringify(alternate)}`);
    await s.run("terminal.input", { bytes: "q" }, surface);
    await s.until("terminal.session", (session) => session.scrollback?.history > 0,
      "the primary history did not return after the program left the alternate screen", { surface });
    const returned = await s.rect("terminal.scrollbar", undefined, surface);
    assert.ok(returned.width > 0, `the primary track did not return: ${JSON.stringify(returned)}`);
  });

  test(`${app.name}: terminal input returns terminal output through the terminal sidecar`, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    await assertGridFillsPlane(s, "initial terminal layout");

    // Activates the terminal tab. core.grid is a status, so the card and tab come from a status read.
    const grid = await s.get("core.grid");
    const card = grid.cards.find((c) => c.tabs.some((tab) => tab.plugin === "terminal"));
    assert.ok(card, "terminal tab not found");
    const terminalTab = card.tabs.find((tab) => tab.plugin === "terminal");

    // Runs the command that selects the terminal tab.
    await s.run("core.tab.select", { tab: terminalTab.id });

    // Waits until the terminal session is ready.
    let terminalSurface;
    await s.until(
      "core.surfaces",
      (surfaces) => {
        const terminal = surfaces.find(
          (surf) => surf.visible && surf.plugin === "terminal" &&
            surf.exposes.includes("status terminal.session")
        );
        if (!terminal) return false;
        terminalSurface = terminal.surface;
        return true;
      },
      "terminal surface did not become visible"
    );

    // Waits until the terminal sessionId exists.
    await s.until(
      "terminal.session",
      (session) => session.sessionId !== "",
      "terminal session did not report sessionId",
      { surface: terminalSurface }
    );

    // Sends the command.
    await s.run("terminal.input", { bytes: "echo hi\r" }, terminalSurface);

    // Waits until the output line is read.
    // Confirms that the screen was read.
    const screenLines = await readScreenUntil(
      s,
      terminalSurface,
      (screen) => screen.some((line) => line.trim() === "hi"),
      'terminal output does not contain "hi"'
    );

  });

  test(`${app.name}: an explicit PNG paste writes an owned image and inserts its quoted path`, { skip: WINDOWS && "the check sets the clipboard with osascript, which Windows does not have" }, async (t) => {
    const s = await open(t, app, { clipboard: true });
    await fresh(s);
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    s.cleanup(() => closeTerminalTabs(s));
    await readScreenUntil(s, surface, (lines) => lines.some((line) => line.includes("$")), "shell prompt missing");
    const directory = mkdtempSync(join(tmpdir(), "soksak-png-paste-"));
    s.cleanup(() => rmSync(directory, { recursive: true, force: true }));
    const image = join(directory, "one.png");
    writeFileSync(image, PNG);
    execFileSync("osascript", ["-e", `set the clipboard to (read (POSIX file "${image}") as «class PNGf»)`]);

    await s.run("terminal.paste", {}, surface);
    // A long path wraps at the terminal width, so reads the lines joined.
    const quoted = /'([^']*\/pasted-image-[^'/]*\.png)'/;
    const pasted = await readScreenUntil(s, surface, (lines) => quoted.test(lines.join("")),
      "the PNG paste did not insert a quoted image path");
    const line = pasted.join("");
    const saved = quoted.exec(line)[1];
    s.cleanup(() => rmSync(saved, { force: true }));
    assert.equal(dirname(saved), join(realpathSync(app.configDir), "clipboard"), `the image is not owned by the configuration: ${line}`);
    assert.deepEqual(readFileSync(saved), PNG, "the saved image differs from the clipboard PNG");
    assert.equal((await s.get("terminal.session", surface)).error, undefined);

    // Clipboard bytes that do not parse as a PNG become an explicit error on read and are not stored. The refused read is the
    // error of the one display path, which this check causes on purpose.
    s.expectError(/error native clipboard: PNG decode failed/);
    execFileSync("osascript", ["-e", "set the clipboard to «data PNGf706E67»"]);
    await assert.rejects(() => s.run("terminal.paste", {}, surface), /PNG decode failed/);
  });

  test(`${app.name}: terminal file drop pastes quoted paths without executing`, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    const dropped = "'/tmp/dropped file.txt' '/tmp/quote'\\''name.txt'";
    await s.run("terminal.drop", {
      urls: ["file:///tmp/dropped%20file.txt", "file:///tmp/quote%27name.txt"],
    }, surface);
    const lines = await readScreenUntil(s, surface,
      (screen) => screen.some((line) => line.includes(dropped)),
      "terminal file drop did not paste its quoted paths");
    assert.ok(lines.some((line) => line.includes(dropped)), "file drop payload was not visible in the terminal");
    assert.ok(!lines.some((line) => line.includes("command not found")), "file drop must not execute a command");
  });

  // The surface of a diagnostic build has the entries that the plugin diagnostic module (diagnostics.json) registered.
  test(`${app.name}: diagnostic terminal entries inject preedit and record terminal input`, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    assert.deepEqual(await s.run("terminal.ime.trace", { action: "start" }, surface),
      { enabled: true, overflow: false, entries: [] });
    s.cleanup(() => s.run("terminal.ime.trace", { action: "stop" }, surface));
    // The plugin requires markedRange: the marked text of an input method, or null when nothing is marked.
    await s.run("terminal.compose.update",
      { text: "글은", markedRange: { location: 0, length: 2 }, selectedRange: { location: 2, length: 0 } }, surface);
    await s.until("terminal.compose", (compose) => compose.text === "글은" && compose.selectedRange?.location === 2,
      "the injected preedit did not reach terminal.compose", { surface });
    await s.run("terminal.compose.update", { text: "", markedRange: null }, surface);
    await s.until("terminal.compose", (compose) => compose.text === "",
      "the empty preedit did not clear terminal.compose", { surface });
    const trace = await s.run("terminal.ime.trace", { action: "stop" }, surface);
    // Each injected preedit reaches the session as an input operation that carries the preedit.
    assert.deepEqual(trace.entries.map((entry) => [entry.kind, entry.input?.operation, entry.input?.preedit?.text]),
      [["terminal-input", "input", "글은"], ["terminal-input", "input", ""]]);
  });

  // An unrelated event (a theme check) does not clear a session error; only the event that resolves the error (a new trace) clears it.
  test(`${app.name}: a terminal session error stays until the event that resolves it`, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    await s.until("terminal.session", (state) => Boolean(state?.sessionId && state.theme),
      "terminal session did not report its effective theme", { surface });
    const original = (await s.get("core.settings")).values.mode;
    const other = original === "dark" ? "light" : "dark";
    s.cleanup(() => s.run("core.settings.theme", { name: "midnight", mode: original, scope: "common" }));
    await s.run("terminal.ime.trace", { action: "start" }, surface);
    s.cleanup(() => s.run("terminal.ime.trace", { action: "stop" }, surface));
    // The trace capacity is 256. Control-U erases only the input line of the shell.
    for (let i = 0; i < 257; i++) await s.run("terminal.input", { bytes: "\u0015" }, surface);
    const overflow = "IME diagnostic trace capacity exceeded";
    // The overflow is the error of the one display path, which this check causes on purpose.
    s.expectError(/plugin\.terminal\.error: \{"message":"IME diagnostic trace capacity exceeded"/);
    await s.until("terminal.session", (state) => state.error === overflow,
      "the trace overflow did not reach terminal.session", { surface });
    await s.run("core.settings.theme", { name: "midnight", mode: other, scope: "common" });
    const switched = await s.until("terminal.session", (state) => state.theme === other,
      `terminal did not acknowledge ${other} theme`, { surface });
    assert.equal(switched.error, overflow, "a theme acknowledgement hid the trace overflow");
    await s.run("terminal.ime.trace", { action: "start" }, surface);
    await s.until("terminal.session", (state) => state.error === undefined,
      "a new trace did not resolve the trace overflow", { surface });
  });

  // P230: a drag selection with the pointer trace on sends each mouse input and receives its result in order. The emulated pointer of
  // the session drives the drag, and the check fails when a result is reported as unexpected or the event log records one.
  test(`${app.name}: a drag selection with the pointer trace on shows no unexpected mouse inputId`, { skip: POSIX_SHELL, timeout: 120000 }, async (t) => {
    const s = await open(t, app);
    await fresh(s);
    s.cleanup(() => closeTerminalTabs(s));
    const [terminal] = await ensureTerminals(s, 1);
    const surface = terminal.surface;
    await s.until("terminal.session", (state) => Boolean(state?.sessionId && state.rows > 2),
      "terminal session did not open", { surface });
    await s.run("terminal.ime.trace", { action: "start" }, surface);
    await s.run("terminal.input", { bytes: "printf 'alpha beta\\r\\nsecond line\\r\\n'\r" }, surface);
    await readScreenUntil(s, surface, (screen) => screen.some((line) => line.trim() === "second line"),
      'terminal output does not contain "second line"');
    const offsets = currentEventOffsets(app.configDir);
    const view = await s.rect("terminal.view", undefined, surface);
    const { cellWidth, cellHeight } = await s.get("terminal.session", surface);
    // Window points of the center of a cell of the view.
    const at = (col, row) => ({ x: view.document.x + view.x + (col + 0.5) * cellWidth, y: view.document.y + view.y + (row + 0.5) * cellHeight });
    const from = at(0, 0);
    const to = at(6, 1);
    for (let round = 0; round < 3; round += 1) {
      await s.pointer(from.x, from.y, "down");
      for (let step = 1; step <= 8; step += 1) {
        await s.pointer(from.x + ((to.x - from.x) * step) / 8, from.y + ((to.y - from.y) * step) / 8, "drag");
      }
      await s.pointer(to.x, to.y, "up");
    }
    const state = await s.get("terminal.session", surface);
    assert.doesNotMatch(String(state.error ?? ""), /unexpected mouse inputId/, `the drag reported an unexpected mouse result: ${state.error}`);
    const { errors } = readEventErrors(app.configDir, offsets);
    const unexpected = errors.filter((line) => /unexpected mouse inputId/.test(line));
    assert.deepEqual(unexpected, [], `the event log records unexpected mouse results: ${unexpected.join("; ")}`);
  });
}
