// Start state of the window checks of this plugin: the start state of @soksak/window-check/start.mjs (core
// docs/spec/plugins.md#window-checks-of-a-plugin). The start layout that the environment of the application declares focuses a card
// with a terminal tab, which this plugin fills, so the start tab is that terminal tab; the start probe of window-check replaces each
// placeholder tab, the tab of a plugin that the run does not install, and a check selects it to hide a terminal tab. The shell of the
// terminal is a fixed fixture of this repository.
import { fileURLToPath } from "node:url";
import { fresh as start, START_PROBE } from "@soksak/window-check/start.mjs";

export { cardSidebar, reading } from "@soksak/window-check/start.mjs";

/** The plugin under check. */
export const PLUGIN = "terminal";

/** The tab of another plugin that a check selects to hide a terminal tab: the start probe of @soksak/window-check. */
export const PROBE = START_PROBE;

/** The entries that a terminal tab has registered when a check can read its document, its session and its view. */
export const TERMINAL_ENTRIES = Object.freeze(["status core.surface.document", `status ${PLUGIN}.session`, `element ${PLUGIN}.view`]);

const WINDOWS = process.platform === "win32";

/**
 * The shells of the window-check terminal. They avoid a prompt that depends on the profile of the login shell. Windows has no POSIX
 * shell: its login shell is the command interpreter that ComSpec names (sidecar-vt docs/spec/vt-core.md#windows-platform), and the
 * shell setting there names a file whose extension is one of PATHEXT, so its check shell is check-shell.cmd, which starts that
 * interpreter without its AutoRun commands and with a fixed prompt. Windows has no zsh, so it has no zsh fixture.
 */
const SHELLS = WINDOWS
  ? { check: fileURLToPath(new URL("./check-shell.cmd", import.meta.url)) }
  : { check: fileURLToPath(new URL("./check-shell", import.meta.url)), zsh: fileURLToPath(new URL("./check-zsh", import.meta.url)) };

/** The prompt of the check shell: that of /bin/sh, or the fixed prompt that check-shell.cmd sets on Windows. */
export const PROMPT = WINDOWS ? "check>" : "sh-3.2$";

/**
 * The skip reason of a check that types commands of the POSIX shell language (printf, read, a loop) or runs POSIX programs (stty, od,
 * mkfifo, seq, less) in the check shell, or false where the check shell is a POSIX shell.
 */
export const POSIX_SHELL = WINDOWS
  ? "Windows has no POSIX shell: the check types POSIX shell commands, and the check shell on Windows is the command interpreter"
  : false;

/** The shell fixture `shell` (`check`, or `zsh` for the tracked ZLE case) as the value of the setting `terminal.shell`. */
export function terminalCheckShell(shell = "check") {
  if (Object.hasOwn(SHELLS, shell)) return SHELLS[shell];
  throw new Error(`unsupported terminal check shell ${JSON.stringify(shell)}`);
}

/** Waits until the document of the terminal tab `surface` applied the theme. */
export async function terminalThemed(s, surface) {
  await s.until("core.surface.document", (doc) => doc !== null && doc.readyState === "complete" && doc.themed,
    `terminal ${surface} did not apply its theme`, { surface });
}

/**
 * Puts the window in the start state of a check and returns the start terminal tab `{surface, plugin}`: window-check fresh with the
 * terminal tab of the focused card as its start tab, which registered TERMINAL_ENTRIES and applied the theme, the start probe in place
 * of each placeholder tab and the shell fixture `shell` (terminalCheckShell) as `terminal.shell`. The other options are those of
 * window-check fresh.
 */
export async function fresh(s, { shell = "check", ...options } = {}) {
  const tab = await start(s, { startPlugin: PLUGIN, startEntries: TERMINAL_ENTRIES, placeholderPlugin: START_PROBE, ...options,
    settings: { ...options.settings, [`${PLUGIN}.shell`]: terminalCheckShell(shell) } });
  await terminalThemed(s, tab.surface);
  return tab;
}
