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

## Installing

There are four ways in. **A is the one to use**; the others exist for the cases it does not cover.

### A. One command (recommended)

```bash
hermes plugins install jy02882663/tool-group-toggles
```

The identifier accepts a Git URL too, so this is equivalent:

```bash
hermes plugins install https://github.com/jy02882663/tool-group-toggles.git
```

Useful flags:

| Flag | Why |
|---|---|
| `--enable` | Install **and** enable. Portable packages install disabled by default, so without it you also need `hermes plugins enable tool-group-toggles` |
| `--yes-deps` | Answer the dependency-consent question yourself. Required in non-interactive places (CI, container entrypoints) or the install is refused |
| `--ref <40-hex-sha>` | Pin an exact commit instead of the branch head |

This is the only method that records **provenance**: Hermes writes the source URL and the
installed revision into `plugins/.install-metadata.json`, so `hermes plugins check-updates`
and `hermes plugins update` work on it later.

Two lines of output are expected and are **not** errors:

```
Warning: custom (unreviewed) source — not from the Hermes catalog.
✓ Plugin tool-group-toggles enabled.
```

The first line appears because this repository is not in the official Hermes plugin catalog —
it is a third-party source, and Hermes says so. The catalog is only reachable to
`NousResearch`; a self-published repo always shows that warning.

After installing, restart the **desktop app** so Electron reconciles the package and
materializes the desktop half into `desktop-plugins/tool-group-toggles/`.

### B. The Plugins page in Hermes Desktop

Open the Plugins page, put `jy02882663/tool-group-toggles` (or the full Git URL) into the
repository field, and install. A unified package carries its own desktop half, so the app
copies that half into `desktop-plugins/tool-group-toggles/` as part of the same install.

### C. Clone it yourself, then adopt it

Use this when you want to keep the checkout under your own control but still get update
tracking:

```bash
git clone https://github.com/jy02882663/tool-group-toggles.git "$HERMES_HOME/plugins/tool-group-toggles"
hermes plugins adopt tool-group-toggles
```

`adopt` reads the clone's git origin, writes the provenance row, and turns it into a
tracked git install — the same end state as method A.

### D. Clone or copy the folder, nothing else

```bash
cd "$HERMES_HOME/plugins"   # Windows: %APPDATA%\hermes\plugins
git clone https://github.com/jy02882663/tool-group-toggles.git
# or: copy the tool-group-toggles/ folder here by hand
```

It works, but it is **untracked**: there is no provenance row, so `check-updates` and
`update` will not touch it. Run `hermes plugins adopt tool-group-toggles` afterwards to
fix that.

No code changes are needed in any of these — the target's MCP servers are auto-discovered
on the next app start. Restart Hermes for the plugin to load.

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
| Installed but the row is still missing | Portable packages install **disabled** | `hermes plugins enable tool-group-toggles` (or reinstall with `--enable`) |
| `check-updates` doesn't mention it | It was cloned by hand, so there is no provenance row | `hermes plugins adopt tool-group-toggles` |
| Interface text is in the wrong language | The app language is not one this plugin registers (only `en` / `zh` / `zh-hant`) | Other languages fall back to English automatically; to add one, add an entry to `MESSAGES` in `desktop/plugin.js` |

## Interface language

The plugin ships **its own locale bundles** and follows the app's language
(`display.language`). A plugin never changes the app's language — it only answers in the one
the user picked.

| App language | Gear tooltip | Picker heading | On / off |
|---|---|---|---|
| `en` | Manage the tool groups shown | Choose the tool groups to show | on / off |
| `zh` | 管理显示的工具组 | 勾选要显示的工具组 | 开 / 关 |
| `zh-hant` | 管理顯示的工具組 | 勾選要顯示的工具組 | 開 / 關 |

Any other app language falls back to this plugin's `en` bundle, so the row stays readable
everywhere. The plugin's display name follows the same rule.

The strings live in the `MESSAGES` object **inside `desktop/plugin.js`** — they have to be
inlined, because the blob loader only resolves `@hermes/plugin-sdk`, `react` and
`react/jsx-runtime`; a separate locale file would not load.

Resolution order (Hermes' own, `apps/desktop/src/i18n/plugin-i18n.ts`): the app's active locale
→ this plugin's `en` bundle → the key itself.

## Uninstall

```bash
rm -rf "$HERMES_HOME/plugins/tool-group-toggles"
rm -rf "$HERMES_HOME/desktop-plugins/tool-group-toggles"   # materialized copy
```

Restart Hermes. The localStorage entry (`hermes.tool-group-toggles.visible`) is inert without the plugin.
