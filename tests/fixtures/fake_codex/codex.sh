#!/usr/bin/env bash
# Fake `codex exec` for tests: writes $FAKE_CODEX_OUT (a file) as the expected output into the -C dir.
# First call can be forced to produce a lint-failing part with FAKE_CODEX_BAD_FIRST=1 (counts calls in $FAKE_CODEX_COUNT).
set -euo pipefail
dir=""; last=""; prev=""
for a in "$@"; do
  case "$prev" in
    -C) dir="$a" ;;
    -o) last="$a" ;;
  esac
  prev="$a"
done
n=0; [[ -n "${FAKE_CODEX_COUNT:-}" && -f "$FAKE_CODEX_COUNT" ]] && n=$(cat "$FAKE_CODEX_COUNT")
n=$((n + 1)); [[ -n "${FAKE_CODEX_COUNT:-}" ]] && echo "$n" > "$FAKE_CODEX_COUNT"
if [[ "${FAKE_CODEX_BAD_FIRST:-0}" == "1" && "$n" == "1" ]]; then
  sed 's/{props.label}/Buy now/' "$FAKE_CODEX_OUT" > "$dir/${FAKE_CODEX_NAME:-part.tsx}"
else
  cp "$FAKE_CODEX_OUT" "$dir/${FAKE_CODEX_NAME:-part.tsx}"
fi
echo "done" > "$last"
