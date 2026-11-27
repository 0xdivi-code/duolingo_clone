#!/usr/bin/env bash
#
# Install / update / verify REA (https://github.com/morluto/rea) in this workspace.
#
# Why a script instead of `curl -fsSL .../install.sh | bash`:
#   * This sandbox blocks GitHub release assets, so a Node.js tarball cannot be
#     downloaded from github.com. npm's `node-linux-x64` package ships the same
#     official Node binary, so we install Node from the npm registry instead.
#   * The preinstalled Node.js (v22.22.3) is below REA's floor
#     (^22.23.4 || ^24.22.1 || >=26.12.1), so REA refuses to start on it.
#
# Usage:
#   tools/setup-rea.sh            # install or repair
#   tools/setup-rea.sh --update   # update REA to the latest release
#   tools/setup-rea.sh --verify   # check the install (doctor + MCP adapter)
#
set -euo pipefail

REA_HOME="${REA_TOOLCHAIN_HOME:-$HOME/.local/toolchains}"
NODE_VERSION="${REA_NODE_VERSION:-24.22.3}"
NPM_VERSION="${REA_NPM_VERSION:-11.21.3}"
REA_VERSION="${REA_VERSION:-}"          # empty = latest
NODE_DIR="$REA_HOME/node24"
NODE_PKG_DIR="$NODE_DIR/node_modules/node-linux-x64"
LOCAL_BIN="$HOME/.local/bin"

log() { printf '[rea-setup] %s\n' "$*"; }
die() { printf '[rea-setup] error: %s\n' "$*" >&2; exit 1; }

# --- 1. Node.js ------------------------------------------------------------
# Installed from the npm registry because release assets are unreachable here.
node_is_ok() {
  [ -x "$NODE_DIR/bin/node" ] || return 1
  local v major minor patch
  v="$("$NODE_DIR/bin/node" --version | sed 's/^v//')"
  IFS=. read -r major minor patch <<<"${v%%+*}"
  case "$major" in
    22) [ "${minor:-0}" -gt 23 ] || { [ "${minor:-0}" -eq 23 ] && [ "${patch:-0}" -ge 4 ]; } ;;
    24) [ "${minor:-0}" -gt 22 ] || { [ "${minor:-0}" -eq 22 ] && [ "${patch:-0}" -ge 1 ]; } ;;
    26) [ "${minor:-0}" -gt 12 ] || { [ "${minor:-0}" -eq 12 ] && [ "${patch:-0}" -ge 1 ]; } ;;
    *)  [ "${major:-0}" -gt 26 ] ;;
  esac
}

install_node() {
  log "installing Node.js $NODE_VERSION from the npm registry"
  mkdir -p "$NODE_DIR"
  ( cd "$NODE_DIR" && npm init -y >/dev/null 2>&1 || true
    npm install --no-audit --no-fund --ignore-scripts "node-linux-x64@$NODE_VERSION" >/dev/null )
  [ -x "$NODE_PKG_DIR/bin/node" ] || die "node-linux-x64 did not provide a node binary"

  # node-linux-x64 ships the binary only; stage npm alongside it.
  if [ ! -d "$NODE_PKG_DIR/lib/node_modules/npm" ]; then
    log "staging npm $NPM_VERSION"
    local stage="$REA_HOME/npm-stage"
    rm -rf "$stage"; mkdir -p "$stage"
    ( cd "$stage" && npm install "npm@$NPM_VERSION" --no-audit --no-fund --ignore-scripts >/dev/null )
    mkdir -p "$NODE_PKG_DIR/lib/node_modules"
    cp -a "$stage/node_modules/npm" "$NODE_PKG_DIR/lib/node_modules/npm"
    rm -rf "$stage"
  fi
  mkdir -p "$NODE_DIR/bin"
  ln -sfn "$NODE_PKG_DIR/bin/node" "$NODE_DIR/bin/node"
  ln -sfn "$NODE_PKG_DIR/lib/node_modules/npm/bin/npm-cli.js" "$NODE_DIR/bin/npm"
  ln -sfn "$NODE_PKG_DIR/lib/node_modules/npm/bin/npx-cli.js" "$NODE_DIR/bin/npx"
  chmod +x "$NODE_PKG_DIR"/lib/node_modules/npm/bin/*.js 2>/dev/null || true
}

# --- 2. REA ----------------------------------------------------------------
install_rea() {
  local spec="rea-agents"
  [ -n "$REA_VERSION" ] && spec="rea-agents@$REA_VERSION"
  log "installing $spec (global prefix: $NODE_PKG_DIR)"
  PATH="$NODE_DIR/bin:$PATH" npm install --global "$spec" --no-audit --no-fund >/dev/null 2>&1 \
    || PATH="$NODE_DIR/bin:$PATH" npm install --global "$spec" --no-audit --no-fund
  [ -x "$NODE_PKG_DIR/bin/rea" ] || die "npm did not link the rea launcher"
  ln -sfn "$NODE_PKG_DIR/bin/rea" "$NODE_DIR/bin/rea"
  ln -sfn "$NODE_PKG_DIR/bin/rea-agents" "$NODE_DIR/bin/rea-agents"
  mkdir -p "$LOCAL_BIN"
  for t in node npm npx rea rea-agents; do ln -sfn "$NODE_DIR/bin/$t" "$LOCAL_BIN/$t"; done
}

ensure_path() {
  local marker='# Node 24 toolchain + REA'
  for rc in "$HOME/.bashrc" "$HOME/.profile"; do
    [ -f "$rc" ] || continue
    grep -q "$marker" "$rc" 2>/dev/null && continue
    cat >>"$rc" <<EOF

$marker (added by tools/setup-rea.sh)
if [ -d "\$HOME/.local/toolchains/node24/bin" ]; then
    export PATH="\$HOME/.local/toolchains/node24/bin:\$HOME/.local/bin:\$PATH"
fi
EOF
  done
}

# --- 3. verify -------------------------------------------------------------
verify() {
  export PATH="$NODE_DIR/bin:$PATH"
  log "node: $(node --version) | npm: $(npm --version)"
  log "rea:  $(rea --version) ($(command -v rea))"
  echo
  rea mcp doctor 2>&1 | sed -n '1,20p'
  echo
  rea doctor 2>&1 | sed -n '1,40p'
}

# --- main ------------------------------------------------------------------
command -v npm >/dev/null 2>&1 || die "a bootstrap npm is required"

case "${1:-}" in
  --verify) verify; exit 0 ;;
  --update) REA_VERSION=""; install_rea; verify; exit 0 ;;
  --help|-h) sed -n '3,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  "") ;;
  *) die "unknown option: $1" ;;
esac

if node_is_ok; then
  log "Node.js $("$NODE_DIR/bin/node" --version) already satisfies REA's engines range"
else
  install_node
fi
install_rea
ensure_path
echo
log "done — open a new shell (or 'source ~/.bashrc') to pick up PATH"
verify
