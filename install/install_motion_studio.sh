#!/usr/bin/env bash
# Motion Studio installer: idempotent, every version pinned.
# Prompt 4 runs this on each client VPS (Ubuntu 22.04/24.04, x86_64) as the client's service user.
# Re-running is safe: each step checks what is already present and skips it.
#
# Usage: install/install_motion_studio.sh [--skip-cutout] [--skip-browser]
# Env:   MS_PREFIX (default ~/.local/opt)  MS_REMOTION_LICENCE (individual|small-company|company-licence|unknown)
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MS_PREFIX="${MS_PREFIX:-$HOME/.local/opt}"
SKIP_CUTOUT=0; SKIP_BROWSER=0
for a in "$@"; do
  case "$a" in
    --skip-cutout) SKIP_CUTOUT=1 ;;
    --skip-browser) SKIP_BROWSER=1 ;;
    *) echo "unknown option $a" >&2; exit 2 ;;
  esac
done

# ---------- pins ----------
NODE_VERSION="22.23.5"
NODE_SHA256="cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8"   # node-v22.23.5-linux-x64.tar.xz, nodejs.org SHASUMS256.txt
REMBG_VERSION="2.0.88"
ONNXRUNTIME_VERSION="1.32.0"
CUTOUT_MODEL="birefnet-general-lite"                                                # MIT weights, fetched by rembg's own downloader
# vendor repos: name|url|commit|licence (client-installed or bundle, never modified)
VENDOR_REPOS=(
  "motion-prompt|https://github.com/showheyohtaki/motion-prompt|258f5f35016d1e2104aac9201f24df7a521cbe52|MIT"
  "instagram-agent-skill|https://github.com/Jakeschincariol/instagram-agent-skill|d03c56bb598be770c60b201f94237e5d1a4268a6|MIT"
  "sprite-stacking|https://github.com/danielwh2/sprite-stacking|9cdad390731c235c1fab6f743f5e1c0d6647e23d|MIT"
  "remotion-skills|https://github.com/remotion-dev/skills|10b5cd071dbddba63e0cf14f651a0dea529eae53|Remotion-License"
)

log() { printf '\033[1m[motion-studio]\033[0m %s\n' "$*"; }

# ---------- 1. Node (private copy, never the system or a Windows npm) ----------
NODE_DIR="$MS_PREFIX/node-v$NODE_VERSION-linux-x64"
if [[ -x "$NODE_DIR/bin/node" && "$("$NODE_DIR/bin/node" --version)" == "v$NODE_VERSION" ]]; then
  log "node v$NODE_VERSION present"
else
  log "installing node v$NODE_VERSION"
  mkdir -p "$MS_PREFIX"
  tmp="$(mktemp -d)"
  curl -fsSL -o "$tmp/node.tar.xz" "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz"
  echo "$NODE_SHA256  $tmp/node.tar.xz" | sha256sum -c -
  tar -xJf "$tmp/node.tar.xz" -C "$MS_PREFIX"
  rm -rf "$tmp"
fi
mkdir -p "$REPO_DIR/.toolchain"
cat > "$REPO_DIR/.toolchain/env.sh" <<EOF
# source this before running Motion Studio commands
export PATH="$NODE_DIR/bin:\$PATH"
export MS_CUTOUT_PY="$REPO_DIR/.venv-cutout/bin/python"
export U2NET_HOME="$REPO_DIR/models/rembg"
EOF
# shellcheck disable=SC1091
source "$REPO_DIR/.toolchain/env.sh"
hash -r
[[ "$(command -v node)" == "$NODE_DIR/bin/node" ]] || { echo "node path check failed" >&2; exit 1; }

# ---------- 2. npm packages (exact pins from package.json / package-lock.json) ----------
cd "$REPO_DIR"
if [[ -f package-lock.json ]]; then
  if [[ ! -d node_modules ]] || [[ package-lock.json -nt node_modules/.package-lock.json ]]; then
    log "npm ci"; npm ci --no-audit --no-fund
  else
    log "node_modules up to date"
  fi
else
  log "npm install (first run, creates package-lock.json)"; npm install --no-audit --no-fund --save-exact
fi

# ---------- 3. Chrome Headless Shell pinned by Remotion ----------
if [[ $SKIP_BROWSER -eq 0 ]]; then
  log "ensuring Remotion's pinned Chrome Headless Shell"
  # Chrome for Testing (new headless) is the default render browser: the old headless shell deadlocks under WSL.
  npx --no-install tsx scripts/ensure_browser.ts chrome-for-testing,headless-shell
fi

# ---------- 4. vendor repos at pinned commits (read-only references / skills) ----------
mkdir -p vendor
for spec in "${VENDOR_REPOS[@]}"; do
  IFS='|' read -r name url commit lic <<<"$spec"
  d="vendor/$name"
  if [[ -d "$d/.git" && "$(git -C "$d" rev-parse HEAD)" == "$commit" ]]; then
    log "vendor/$name @ ${commit:0:7} present"; continue
  fi
  log "fetching vendor/$name @ ${commit:0:7} ($lic)"
  rm -rf "$d"; git init -q "$d"
  git -C "$d" remote add origin "$url"
  git -C "$d" fetch -q --depth 1 origin "$commit"
  git -C "$d" -c advice.detachedHead=false checkout -q FETCH_HEAD
  [[ "$(git -C "$d" rev-parse HEAD)" == "$commit" ]] || { echo "commit mismatch for $name" >&2; exit 1; }
done

# ---------- 5. cut-out venv: rembg + onnxruntime (CPU) + BiRefNet weights ----------
if [[ $SKIP_CUTOUT -eq 0 ]]; then
  if [[ ! -x .venv-cutout/bin/python ]]; then
    log "creating .venv-cutout"
    if command -v uv >/dev/null; then uv venv -q --python python3 .venv-cutout; else python3 -m venv .venv-cutout; fi
  fi
  if ! .venv-cutout/bin/python -c "import rembg,onnxruntime,sys; sys.exit(0 if rembg.__version__=='$REMBG_VERSION' else 1)" 2>/dev/null; then
    log "installing rembg==$REMBG_VERSION onnxruntime==$ONNXRUNTIME_VERSION"
    if command -v uv >/dev/null; then
      VIRTUAL_ENV="$REPO_DIR/.venv-cutout" uv pip install -q "rembg==$REMBG_VERSION" "onnxruntime==$ONNXRUNTIME_VERSION"
    else
      .venv-cutout/bin/pip install -q "rembg==$REMBG_VERSION" "onnxruntime==$ONNXRUNTIME_VERSION"
    fi
  fi
  mkdir -p "$U2NET_HOME"
  if [[ -z "$(find "$U2NET_HOME" -name 'birefnet-general-lite*.onnx' -size +1M 2>/dev/null | head -1)" ]]; then
    log "fetching $CUTOUT_MODEL weights via rembg"
    .venv-cutout/bin/python -I -c "from rembg import new_session; new_session('$CUTOUT_MODEL')"
  fi
  (cd "$U2NET_HOME" && find . -name '*.onnx' -print0 | sort -z | xargs -0 sha256sum) > "$U2NET_HOME/SHA256SUMS"
  [[ -s "$U2NET_HOME/SHA256SUMS" ]] || { echo "cut-out weights missing" >&2; exit 1; }
fi

# ---------- 6. fonts (open licences, SHA-256 checked against fonts/SOURCES.lock) ----------
if [[ -x scripts/fetch_fonts.sh ]]; then log "fonts"; bash scripts/fetch_fonts.sh; fi

# ---------- 7. queue backend check (Redis is provided by the server stack; prompt 4 installs/starts it) ----------
if command -v redis-cli >/dev/null; then
  if timeout 5 redis-cli -u "${MS_REDIS_URL:-redis://127.0.0.1:6379}" ping 2>/dev/null | grep -q PONG; then log "redis reachable"
  else log "NOTE: Redis not reachable at ${MS_REDIS_URL:-redis://127.0.0.1:6379}; 'serve' needs it (the CLI 'run' and 'mcp' modes do not)."; fi
fi

# ---------- 8. licence record for onboarding ----------
mkdir -p state
cat > state/licence_status.json <<EOF
{ "remotion": { "kind": "client-installed", "version": "4.0.548",
    "client_status": "${MS_REMOTION_LICENCE:-unknown}",
    "rule": "free for individuals, non-profits and companies of up to 3 employees; otherwise a Remotion company/automators licence is required before automated rendering",
    "recorded_by": "install_motion_studio.sh" } }
EOF
if [[ "${MS_REMOTION_LICENCE:-unknown}" == "unknown" ]]; then
  log "NOTE: Remotion licence status not recorded (set MS_REMOTION_LICENCE at onboarding)."
fi

log "done: node $(node --version), remotion $(node -p "require('./node_modules/remotion/package.json').version")"
