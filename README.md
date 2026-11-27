# duolingo_clone

## Tooling

REA (Reverse Engineer Anything) is installed for this workspace:
a CLI + MCP server with 263 tools for inspecting binaries, JavaScript/Electron
apps, .NET assemblies, and artifacts.

```bash
rea --version                 # 6.10.1  (Node 24.22.3, npm 11.21.3)
rea analyze-javascript-application /path/to/app --json
rea inspect-artifact /path/to/binary
rea capabilities              # what actually works on this host
```

See [docs/REA.md](docs/REA.md) for setup details, what works in this sandbox
(static JS/Electron analysis works out of the box; native decompilation needs
Hopper/Ghidra/IDA/Kuna), and how to wire it into an MCP client.

Reinstall or update with `tools/setup-rea.sh` (`--update`, `--verify`).
