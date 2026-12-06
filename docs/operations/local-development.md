# Local development

[한국어](local-development.ko.md)

terminal is developed and proved on local builds, in disposable application instances, before anything is released. A release ends up
installed in fixed places. Local development builds the plugin, the VT sidecar that it requires and core from their local sources and puts
each output directly into those places of an instance, with the files, layout and records that an installation of the same versions
leaves, so the instance runs what an installation would run. No local registry index and no `file:` release stands in for an installation.

## Installed places

`<config dir>` is the folder given to the application with `--config-dir`; each disposable instance has its own.

| Part | Built output | Installed place |
| --- | --- | --- |
| terminal | `pnpm pack` | `<config dir>/plugins/terminal/<version>/`: the `package/` entries of the pack (`package.json`, the `files` of `package.json`, `README.md`, `README.ko.md`, `LICENSE`), in a folder of mode 0700 |
| VT sidecar | `make release` of the sidecar repository (`npm pack` of its built folder) | `<config dir>/sidecars/soksak-sidecar-vt-alacritty/<version>/<platform>/`, with the modes of the release |
| core (mygo) | the application bundle | the bundle that the instance starts; it serves the plugin API to the pages and views from the core root that `sok-mygo` embeds |

`<config dir>/plugins/installed.json` holds the record that the installer writes (core [installation layout](https://github.com/soksak-app/core/blob/main/docs/spec/installation.md#installation-layout)):
`terminal: {version, path: "plugins/terminal/<version>", enabled: true, sidecars: {"@soksak/sidecar-vt-alacritty": "<range of plugin.json>"}}`
and `sidecars: {"@soksak/sidecar-vt-alacritty": {version, path}}` with a deployed version inside that range. An instance has no
`plugins/registry.json`, so its start reads no index and updates no plugin.

## Taking a new build in a running instance

| Change | What the instance needs |
| --- | --- |
| terminal, same sidecar range | `host.window.reload` of each window; the pages load the files of the installed folder again |
| terminal with another sidecar range | quit and start the application, because the host declares the sidecars when it starts |
| VT sidecar | end the service process (`sok-vt-alacritty --service-dir <config dir>/services/sok-vt-alacritty`) with SIGTERM; the host respawns it from the installed executable, the sessions of the service end and each terminal tab starts a new session |
| core | `host.quit`, the build, a start with the same `--config-dir`, and `core.project.open` of the project, which brings back its tabs |

## Checks of an instance

- `plugins/installed.json` is the same bytes, and `plugins/` and `sidecars/` hold the same paths, modes, sizes and sha256, as an
  installation of the same packs with `sok plugin install` into a scratch configuration folder.
- The running VT service maps the installed executable (same inode), whose sha256 is the one of the build; a shell of a tab prints the
  sha256 of its parent process, which is that executable.
- A still capture of the window is taken with `diagnostics.window.draw-covered` held, because a covered window draws no terminal.
