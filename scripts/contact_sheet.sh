#!/usr/bin/env bash
# Contact sheet: N PNGs in a grid (default 3 columns), scaled to a given width.
# Usage: scripts/contact_sheet.sh out.png width cols in1.png in2.png ...
set -euo pipefail
out="$1"; width="$2"; cols="$3"; shift 3
n=$#; inputs=(); for f in "$@"; do inputs+=(-i "$f"); done
layout=""
for ((i = 0; i < n; i++)); do
  c=$((i % cols)); r=$((i / cols))
  x="0"; for ((k = 0; k < c; k++)); do x="${x}+w0"; done
  y="0"; for ((k = 0; k < r; k++)); do y="${y}+h0"; done
  layout+="${x#0+}_${y#0+}|"
done
layout="${layout%|}"
pads=""; for ((i = 0; i < n; i++)); do pads+="[$i]"; done
ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "${pads}xstack=inputs=$n:layout=${layout}:fill=white,scale=${width}:-1" "$out"
echo "$out"
