#!/usr/bin/env bash
# KVM 2 proxy: run a command pinned to N cores (taskset) under a memory cap, report wall time and peak RAM of the whole process tree.
# Usage: scripts/measure.sh [--cores 0,1] [--mem 2560M] -- <command...>
# Peak RAM: cgroup v2 memory.peak when systemd-run --user works; otherwise a 200 ms sampler over the process group (RSS sum).
set -euo pipefail
CORES="0,1"; MEM="2560M"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --cores) CORES="$2"; shift 2 ;;
    --mem) MEM="$2"; shift 2 ;;
    --) shift; break ;;
    *) break ;;
  esac
done
[[ $# -gt 0 ]] || { echo "no command" >&2; exit 2; }
start=$(date +%s.%N)
if systemd-run --user --scope -q -p MemoryMax=1G true 2>/dev/null; then
  unit="ms-measure-$$"
  set +e
  systemd-run --user --scope -q --unit="$unit" -p MemoryMax="$MEM" -p MemorySwapMax=0 taskset -c "$CORES" "$@" &
  pid=$!
  cg=""
  for _ in $(seq 1 50); do
    cg=$(systemctl --user show -p ControlGroup --value "$unit.scope" 2>/dev/null || true)
    [[ -n "$cg" ]] && break; sleep 0.1
  done
  peak=0; cpu_us=0
  while kill -0 "$pid" 2>/dev/null; do
    if [[ -n "$cg" && -r "/sys/fs/cgroup$cg/memory.peak" ]]; then peak=$(cat "/sys/fs/cgroup$cg/memory.peak" 2>/dev/null || echo "$peak"); c=$(awk '/^usage_usec/ {print $2}' "/sys/fs/cgroup$cg/cpu.stat" 2>/dev/null); [[ -n "$c" ]] && cpu_us=$c; fi
    sleep 0.2
  done
  wait "$pid"; rc=$?
  set -e
  method="cgroup memory.peak (MemoryMax=$MEM, swap 0)"
  peak_mb=$((peak / 1048576))
else
  set +e
  setsid taskset -c "$CORES" "$@" &
  pid=$!
  peak_kb=0
  while kill -0 "$pid" 2>/dev/null; do
    pg=$(ps -o pgid= -p "$pid" 2>/dev/null | tr -d ' ')
    if [[ -n "$pg" ]]; then
      kb=$(ps -eo pgid=,rss= | awk -v g="$pg" '$1==g {s+=$2} END {print s+0}')
      (( kb > peak_kb )) && peak_kb=$kb
    fi
    sleep 0.2
  done
  wait "$pid"; rc=$?
  set -e
  method="RSS sum of process group, 200 ms samples (no cgroup cap available)"
  peak_mb=$((peak_kb / 1024))
fi
end=$(date +%s.%N)
wall=$(echo "$end - $start" | bc)
cpu_s=$(echo "scale=1; ${cpu_us:-0} / 1000000" | bc)
printf '{"cores":"%s","mem_cap":"%s","wall_s":%.1f,"cpu_s":%.1f,"peak_ram_mb":%d,"exit":%d,"method":"%s"}\n' "$CORES" "$MEM" "$wall" "$cpu_s" "$peak_mb" "$rc" "$method" >&2
exit "$rc"
