// Installs the terminal plugin of the window checks into a disposable configuration directory through sok (makefile target check-app):
// terminal from TERMINAL_RELEASE (`make pack OUT=<folder>`) and its sidecar from TERMINAL_SIDECAR_RELEASE (`make release OUT=<folder>` of
// sidecars/vt). The plugin release is a `pnpm pack` release and the sidecar release an `npm pack` release (core
// docs/operations/install.md). The registry is a local folder that `sok registry build` checks and writes as index.json, and
// `sok registry use` sets it, so `sok plugin install` reads the releases of this check.
// Usage: node e2e/fixtures/install.mjs --sok <sok> --config-dir <dir> --work <dir> --plugin <tgz> --sidecar <tgz>
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { startGithubStub } from "@soksak/kit/github-stub";

// The plugins of the check in the order of their installation.
const PLUGINS = ["terminal"];

const { values } = parseArgs({
  options: {
    sok: { type: "string" },
    "config-dir": { type: "string" },
    work: { type: "string" },
    plugin: { type: "string", multiple: true },
    sidecar: { type: "string", multiple: true },
  },
});
for (const name of ["sok", "config-dir", "work", "plugin", "sidecar"]) {
  if (!values[name] || values[name].length === 0) throw new Error(`install.mjs: --${name} is required`);
}
const SOK = resolve(values.sok);
const CONFIG = resolve(values["config-dir"]);
const WORK = resolve(values.work);
const PLATFORM = `${process.platform}-${process.arch}`;

/** Runs sok with the configuration directory of the check; a failing command throws with its output. */
const sok = (...args) => execFileSync(SOK, ["--config-dir", CONFIG, ...args], { encoding: "utf8" });

/** Runs sok with the environment variables env and resolves with its output; a failing command rejects with its error output. */
function sokWith(args, env) {
  return new Promise((resolvePromise, reject) => {
    execFile(SOK, ["--config-dir", CONFIG, ...args], { encoding: "utf8", env: { ...process.env, ...env } }, (error, stdout, stderr) => {
      if (error) reject(new Error(`sok ${args.join(" ")} failed: ${stderr || error.message}`));
      else resolvePromise(stdout);
    });
  });
}

/** The text of one entry of a gzip tar release, read without extraction. */
const entryOf = (release, path) => execFileSync("tar", ["-xzOf", release, `package/${path}`], { encoding: "utf8" });

const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** The registry entry of a plugin release: the plugin entry of index.json with its one version. */
function pluginEntry(release, sidecarNames, updated) {
  const pkg = JSON.parse(entryOf(release, "package.json"));
  const manifest = JSON.parse(entryOf(release, "plugin.json"));
  const sidecars = {};
  const plugins = {};
  for (const [name, range] of Object.entries(manifest.dependencies ?? {})) {
    if (sidecarNames.has(name)) sidecars[name] = range;
    else plugins[name] = range;
  }
  if (!pkg.repository?.url) throw new Error(`install.mjs: the release ${release} names no repository in package.json`);
  return {
    id: manifest.id,
    package: pkg.name,
    name: manifest.name,
    description: manifest.description,
    license: pkg.license,
    repository: pkg.repository.url,
    maker: manifest.maker ?? null,
    categories: manifest.categories ?? [],
    updated,
    versions: [{ version: pkg.version, release: { url: `file://${release}`, sha256: sha256(release) }, engines: pkg.engines, sidecars, plugins }],
  };
}

/** The registry entry of a sidecar release, under the file name that names the sidecar. */
function sidecarEntry(release) {
  const pkg = JSON.parse(entryOf(release, "package.json"));
  if (!pkg.repository?.url) throw new Error(`install.mjs: the release ${release} names no repository in package.json`);
  return {
    file: pkg.name.replace(/^@soksak\/sidecar-/, ""),
    entry: {
      name: pkg.name,
      repository: pkg.repository.url,
      versions: [{ version: pkg.version, protocol: 1, releases: { [PLATFORM]: { url: `file://${release}`, sha256: sha256(release) } } }],
    },
  };
}

rmSync(WORK, { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
mkdirSync(CONFIG, { recursive: true });
const registry = join(WORK, "registry");
mkdirSync(join(registry, "plugins"), { recursive: true });
mkdirSync(join(registry, "sidecars"), { recursive: true });

const updated = new Date().toISOString().slice(0, 10);
const sidecars = values.sidecar.map((release) => sidecarEntry(resolve(release)));
const sidecarNames = new Set(sidecars.map((sidecar) => sidecar.entry.name));
const entries = values.plugin.map((release) => pluginEntry(resolve(release), sidecarNames, updated));
const ids = entries.map((entry) => entry.id).sort();
if (JSON.stringify(ids) !== JSON.stringify([...PLUGINS].sort())) throw new Error(`install.mjs: the releases name the plugins ${ids.join(", ")}, not ${PLUGINS.join(", ")}`);
for (const entry of entries) writeFileSync(join(registry, "plugins", `${entry.id}.json`), `${JSON.stringify(entry, null, 2)}\n`);
for (const sidecar of sidecars) writeFileSync(join(registry, "sidecars", `${sidecar.file}.json`), `${JSON.stringify(sidecar.entry, null, 2)}\n`);

// The registry build reads the download counts of the listed releases from the GitHub releases API. The check serves that API locally
// from the release files of this check (kit github-stub), so the build reads no network: SOK_GITHUB_API names the local server.
const github = join(WORK, "github");
mkdirSync(join(github, "releases"), { recursive: true });
for (const release of [...values.plugin, ...values.sidecar].map((file) => resolve(file))) copyFileSync(release, join(github, "releases", basename(release)));
const stub = await startGithubStub(github);
try {
  await sokWith(["registry", "build", registry], { SOK_GITHUB_API: stub.address });
} finally {
  await stub.close();
}
sok("registry", "use", join(registry, "index.json"));
for (const id of PLUGINS) sok("plugin", "install", id);
if (!existsSync(join(CONFIG, "plugins"))) throw new Error(`install.mjs: sok installed no plugin folder in ${CONFIG}`);
process.stdout.write(`install.mjs: ${readdirSync(join(CONFIG, "plugins")).sort().join(", ")} installed in ${CONFIG}\n`);
