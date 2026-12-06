#!/usr/bin/env bash
# Wait until no engine stress.py / pytest / fastloop.py runs (and it stays clear for 60 s), then run the command through
# heavy_guard. If a heavy job starts in between (guard exits 75), go back to waiting.
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
busy() { pgrep -f 'stress.py' >/dev/null || pgrep -f 'pytest' >/dev/null || pgrep -f 'fastloop.py' >/dev/null; }
while true; do
  clear_for=0
  while [ "$clear_for" -lt 2 ]; do
    if busy; then clear_for=0; else clear_for=$((clear_for + 1)); fi
    sleep 30
  done
  echo "clear at $(date -Is), load $(cut -d' ' -f1-3 /proc/loadavg)" >&2
  scripts/heavy_guard.sh "$@"
  rc=$?
  [ "$rc" -ne 75 ] && exit "$rc"
  echo "raced with a heavy job at $(date -Is); waiting again" >&2
done
