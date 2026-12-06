#!/usr/bin/env bash
# One heavy job at a time on this PC (Areeb's speed rule 5): run the given command only if no engine stress test
# or pytest run is active; otherwise exit 75 (EX_TEMPFAIL) without running anything.
# Usage: scripts/heavy_guard.sh <command...>
if pgrep -f 'stress.py' >/dev/null || pgrep -f 'pytest' >/dev/null || pgrep -f 'fastloop.py' >/dev/null; then
  echo "BUSY: engine stress.py/pytest is running; not starting: $*" >&2
  exit 75
fi
exec "$@"
