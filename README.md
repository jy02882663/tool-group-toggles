# tool-group-toggles

**English** | [简体中文](README.zh-CN.md)

A **standard Hermes Desktop plugin** (unified package, `kind: standalone`) that puts a row of
tool-group switches in the composer's **top banner slot** — directly above the input box,
inside the composer card.

The plugin **auto-discovers all configured MCP servers** via `GET /api/mcp/servers` and shows
each as a toggle pill. A **⚙ gear button** at the end of the row opens a selection panel where
the user checks/unchecks which groups to display. The selection is persisted in `localStorage`,
so it survives app restarts. On first install, all groups are shown.

No hardcoded group list — share the package as-is and it works with the target's own MCP setup.

It reuses the app's built-in `Switch` styling, so the pills look identical to the row that used
to live in core source. Each pill's state is read/written through the same door core uses:

```
GET /api/mcp/servers                  → list configured mcp servers
PUT /api/mcp/servers/<name>/enabled   → flip one server's enabled flag
```

Writes that the backend refuses (e.g. a server injected by another plugin such as `rea`) fail
gracefully: the switch optimistically flips, then reverts and refreshes — the same behaviour as
the original core component.

## Why a standard package

The row was originally a patch to core source (`apps/desktop/src/.../tool-group-toggles.tsx`),
which `hermes update` keeps clobbering. As a disk plugin under `desktop-plugins/` it survived
updates, but it was a loose standalone `plugin.js`. This form — a manifested standard package
with a `desktop/` half — makes it a first-class plugin:

- `plugin.yaml` manifest (`kind: standalone`, pure desktop, **no Python half**, no backend tools).
- Electron's reconcile materializes `plugins/tool-group-toggles/desktop/` into
  `desktop-plugins/tool-group-toggles/` (with a `.hermes-package.json` marker that pairs it to
  the agent row on the Plugins page).
- It lives on disk in the Hermes home, so `hermes update` never touches it.

## Features

- **Auto-discovery** — no hardcoded list; shows whatever MCP servers you have configured
- **Per-group toggle** — switch each MCP server on/off inline (optimistic update with rollback)
- **Pick which to show** — ⚙ gear button opens a checkbox panel; uncheck groups you don't need in the row
- **Persistent selection** — your picker choice survives restarts (localStorage)
- **Zero-config install** — clone & restart, no build step, no Python, no config file to edit

## Requirements

| Dependency | Why |
|---|---|
| Hermes Desktop ≥ 0.19 | `composer.top` contribution area + `@hermes/plugin-sdk` |
| Running Hermes gateway | data comes from `GET /api/mcp/servers`; if the gateway is down the row stays hidden |
| At least one configured MCP server | no servers → no pills (graceful empty state, not an error) |

## Layout

```
plugins/tool-group-toggles/
├── plugin.yaml        # standard manifest
├── README.md          # English
├── README.zh-CN.md    # 简体中文
├── LICENSE
└── desktop/
    └── plugin.js      # renderer half (the composer.top contribution)
```

## How the selection works

The plugin auto-discovers every MCP server on first load. To choose which ones appear as
switches:

1. Click the **⚙ gear** at the end of the pill row
2. A panel opens listing **all available servers** with checkboxes
3. Check/uncheck to show/hide each group in the main row
4. The selection auto-saves to `localStorage` (key: `hermes.tool-group-toggles.visible`)

On a fresh install, all discovered groups are shown by default. If a server is later removed
from the MCP config, its entry is silently filtered out on next load.

## Sharing / Installing from GitHub

```bash
# Clone directly into your plugins directory
cd "$HERMES_HOME/plugins"   # Windows: %APPDATA%\hermes\plugins
git clone https://github.com/jy02882663/tool-group-toggles.git
```

Or copy the folder: place `tool-group-toggles/` under `$HERMES_HOME/plugins/`.

No code changes needed — the target's MCP servers are auto-discovered on next app start.
Restart Hermes for the plugin to load.

## Enable / disable

The renderer half loads on app start / desktop-plugin rescan. To turn the whole row off without
deleting it, disable the package on the Plugins/Capabilities page (or remove the
`desktop-plugins/tool-group-toggles/` materialized folder + this package folder).

> Note: only the composer's **voice / wake-word** controls can't be plugins (the audio pipeline
> is in the Electron main process and exposes no contribution area). This row has nothing to do
> with that.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Row not visible at all | No MCP servers configured, or gateway is down | Add at least one server to `config.yaml` `mcp_servers`, restart gateway |
| Row visible but pills show wrong state | A plugin-injected server (e.g. `rea`) is write-protected; the switch reverts after flip | Expected behaviour — the switch bounces back and refreshes. To permanently disable it, disable the owning plugin instead |
| Some groups missing from the picker | That server was removed from your MCP config since the selection was saved | Re-open the ⚙ panel; stale entries are auto-filtered on next load |
| Plugin doesn't load after install | Wrong path, or app wasn't restarted | Confirm the folder is at `$HERMES_HOME/plugins/tool-group-toggles/`, then restart Hermes. Check `~/.hermes/logs/desktop.log` for `runtime load failed` |

## Interface language

The three in-app strings this plugin owns — the gear button's tooltip, the picker's heading and
its close button — are **currently hardcoded in Chinese**. Hermes Desktop has an i18n mechanism
(`useI18n` is exported from `@hermes/plugin-sdk`, and the language-pack registry resolves it),
so following the app's language is doable; it needs a language-pack file, which is a feature
change rather than a documentation one, so this version does not do it.

## Uninstall

```bash
rm -rf "$HERMES_HOME/plugins/tool-group-toggles"
rm -rf "$HERMES_HOME/desktop-plugins/tool-group-toggles"   # materialized copy
```

Restart Hermes. The localStorage entry (`hermes.tool-group-toggles.visible`) is inert without the plugin.
