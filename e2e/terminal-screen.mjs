// Helper with which a window check reads the terminal screen lines.
import assert from "node:assert/strict";

export function textLines(screen) {
  assert.ok(screen && Array.isArray(screen.lines), `invalid terminal screen: ${JSON.stringify(screen)}`);
  return screen.lines.map((row) => row.map((cell) => {
    assert.ok(Number.isInteger(cell.width) && cell.width >= 0, "cell width is required");
    return cell.ch === undefined ? " ".repeat(cell.width) : cell.ch;
  }).join("").trimEnd());
}

/**
 * Whether the rows show the command `echo <marker>` followed directly by its output `<marker>`. A terminal narrower than
 * the command wraps it and its output over rows, so the rows are compared joined and without spaces: the marker holds no
 * space, and the output still has to follow the command.
 */
export function echoed(lines, marker) {
  return lines.join("").replace(/\s+/g, "").includes(`echo${marker}${marker}`);
}

export async function readScreenUntil(session, surface, predicate, message) {
  // Reads the current screen once and waits for the later output by notification. A resize is also reflected in this read.
  await session.run("terminal.screen.read", {}, surface);
  const screen = await session.until("terminal.screen",
    (lines) => predicate(textLines({ lines })), message, { surface });
  return textLines({ lines: screen });
}

export async function ensureTerminals(session, count) {
  // The terminal card of the fixture starts with the first terminal tab active. Before measuring the visible native terminal surface,
  // the declared terminal is selected. Waiting for an inactive tab would turn a mistake in test preparation
  // into a false runtime failure.
  const initialGrid = await session.get("core.grid");
  const terminalTab = initialGrid.cards.flatMap((card) => card.tabs)
    .find((tab) => tab.plugin === "terminal");
  assert.ok(terminalTab, "the fixture has no terminal tab");
  const owner = initialGrid.cards.find((card) => card.tabs.some((tab) => tab.id === terminalTab.id));
  if (owner?.active !== terminalTab.id) await session.run("core.tab.select", { tab: terminalTab.id });
  await session.until(
    "core.surfaces",
    (surfaces) => surfaces.some((item) => item.visible && item.plugin === "terminal"),
    "the fixture terminal did not register before splitting",
  );
  let terminals = (await session.surfaces("terminal")).length;
  while (terminals < count) {
    // Splits the largest terminal card along its longer side. The fixed sidebar and the card sidebar take space, so splitting in only one direction
    // would hit the minimum size rule.
    const grid = await session.get("core.grid");
    const [card] = grid.cards.filter((item) => item.active && item.tabs.some((tab) => tab.plugin === "terminal"))
      .sort((a, b) => b.w * b.h - a.w * a.h);
    assert.ok(card, "a visible terminal card was not found for splitting");
    await session.run("core.card.split", { card: card.id, side: card.w >= card.h ? "right" : "bottom", plugin: "terminal" });
    await session.until(
      "core.surfaces",
      (surfaces) => surfaces.filter((item) => item.visible && item.plugin === "terminal").length >= terminals + 1,
      `terminal count did not reach ${terminals + 1}`
    );
    terminals = (await session.get("core.surfaces"))
      .filter((item) => item.visible && item.plugin === "terminal").length;
  }
  await session.until(
    "core.surfaces",
    (surfaces) => {
      const visible = surfaces.filter((item) => item.visible && item.plugin === "terminal");
      return visible.length >= count && visible.every((item) =>
        item.exposes.includes("status terminal.session"));
    },
    `terminal native surfaces did not reach ${count} with terminal.session registered`
  );
  return session.surfaces("terminal");
}

/**
 * Reads the screen of the terminal of plugin (terminal or term) and waits until its image region presents the frame that
 * shows that screen: the `frame` of the screen read names it ({generation, raster, sequence}), and `host.window` reports
 * the presented frame of each region. A pixel read after it shows the screen of the read, not an earlier frame. Returns the screen.
 */
export async function presentedScreen(session, surface, plugin = "terminal") {
  const screen = await session.run(`${plugin}.screen.read`, {}, surface);
  const frame = screen?.frame;
  assert.ok(frame && Number.isInteger(frame.generation) && Number.isInteger(frame.raster) && Number.isInteger(frame.sequence),
    `the screen read of ${surface} names no frame: ${JSON.stringify(frame)}`);
  await session.until("host.window", (host) => host.regions.some((region) => region.surface === surface &&
    region.name === "view" && region.presented && region.presented.generation === frame.generation &&
    region.presented.raster === frame.raster && region.presented.sequence >= frame.sequence),
  `the image region of ${surface} did not present frame ${JSON.stringify(frame)}`);
  return screen;
}
