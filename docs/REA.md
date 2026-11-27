# REA (Reverse Engineer Anything)

[REA](https://github.com/morluto/rea) is installed in this workspace: a CLI plus an
MCP server with **263 tools** for inspecting binaries, JavaScript/Electron apps,
.NET assemblies, artifacts, and runtime behaviour. It's what you reach for when
you want to understand *how* an app does something and rebuild that behaviour
here.

## Installed versions

| Component | Version | Location |
| --- | --- | --- |
| Node.js | 24.22.3 | `~/.local/toolchains/node24/bin/node` |
| npm | 11.21.3 | `~/.local/toolchains/node24/bin/npm` |
| `rea` / `rea-agents` | 6.10.1 | `~/.local/bin/rea` |
| REA skill | bundled | `~/.agents/skills/reverse-engineer-anything` |

```bash
node --version   # v24.22.3
npm --version    # 11.21.3
rea --version    # 6.10.1
```

## Why Node.js had to be reinstalled

Two blockers, both handled by `tools/setup-rea.sh`:

1. **Node too old.** The sandbox ships Node v22.22.3. REA requires
   `^22.23.4 || ^24.22.1 || >=26.12.1`, and it refuses to start on anything
   lower — no older REA release helps, since v2+ already required 22.19+.
2. **GitHub release assets are blocked** here, so Node's official tarball can't
   be downloaded. Instead `node-linux-x64@24.22.3` from the **npm registry**,
   which packages the same official binary, is used.

## Common commands

Every run prints a JSON/YAML Evidence record, so results are auditable.

```bash
# Overview of an app directory, .asar, binary, or artifact
rea analyze /path/to/app --json

# Static JS/Electron reconstruction (modules, imports, IPC channels)
rea analyze-javascript-application /path/to/app --json

# Artifact inventory: format, architecture, nested containers
rea inspect-artifact /path/to/binary

# What is actually usable on this host right now
rea capabilities

# Health check
rea doctor && rea mcp doctor
```

```bash
# Example: what Electron IPC channels does an app expose?
rea analyze-javascript-application ~/some-electron-app --detail summary \
  --evidence_output /tmp/app-evidence

# Example: inspect a compiled binary's format and layers
rea inspect-artifact ./build/my-binary
```

## What works in this sandbox

| Capability | Status | Notes |
| --- | --- | --- |
| MCP server (stdio) | ✅ 263 tools, 6 prompts | Verified via `rea mcp doctor` and a raw stdio handshake |
| JS / Electron app analysis | ✅ works | Pure static analysis, no native engine needed |
| Artifact / container inventory | ✅ works | `rea-artifact-graph`: 2 of 3 groups available |
| .NET static analysis | ✅ works | `rea-dotnet-static`: 3 of 3 groups |
| SQLite inspection | ✅ works | |
| Native decompilation (Hopper/Ghidra/IDA/Kuna) | ❌ not installed | Requires an external analysis engine |
| Android (jadx) | ❌ not installed | Needs the caller-supplied jadx JAR |
| macOS native utilities | ❌ n/a | Linux host |

Static JavaScript analysis is the sweet spot here: it needs **no** native
engine, and it's the right tool for "how does this web/Electron feature work?".
Native decompilation only becomes available if you install one of Hopper,
Ghidra (12.2+), IDA, or Kuna and point REA at it.

## Wiring it into an agent (MCP)

REA registers itself with ~40 clients (Claude Code, Codex, Cursor, Gemini CLI,
VS Code, OpenCode, Zed, …). No client is installed in this sandbox, so nothing
was registered yet. Once a client exists:

```bash
rea setup                                   # interactive: detect + configure clients
rea setup --client codex --dry-run          # preview exact changes, then drop --dry-run
rea mcp add --agent cursor -c "rea mcp"     # manual registration
```

Setup is transactional: it previews paths and changes, writes `.rea.backup`
snapshots, and never overwrites unrelated settings.

Any other MCP client just needs a stdio server entry:

```json
{
  "mcpServers": {
    "rea": {
      "command": "/home/user/.local/toolchains/node24/bin/node",
      "args": ["/home/user/.local/toolchains/node24/node_modules/node-linux-x64/lib/node_modules/rea-agents/scripts/rea.mjs", "mcp"]
    }
  }
}
```

Absolute paths matter: a client launched from a desktop app often has a
different `PATH` and won't find `rea`.

## Maintenance

```bash
tools/setup-rea.sh --update    # reinstall rea-agents@latest
tools/setup-rea.sh --verify    # doctor + MCP adapter check
tools/setup-rea.sh             # repair / reinstall from scratch
rea update                     # REA's own updater
```

Toolchain env overrides: `REA_TOOLCHAIN_HOME`, `REA_NODE_VERSION`,
`REA_NPM_VERSION`, `REA_VERSION`.

## Notes

- REA is MIT licensed; see the upstream repo for `DISCLAIMER.md` and
  `THIRD_PARTY_NOTICES.md`. Use it on software you're allowed to analyze.
- The `npx rea-agents` form from the upstream README also works, but every run
  re-resolves the ~186 MB package. The global install is much faster.
- Node 24.22.3 is installed at a user prefix, so it doesn't affect the
  system-wide Node v22.22.3 used by anything else.
