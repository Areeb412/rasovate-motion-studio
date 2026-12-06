#!/usr/bin/env bash
# Verify half-frame-early keyframes give exact segment splits (re-encode the run file, split, count). Dev helper.
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
F=jobs/fixture/fx_30s_flat/chunks/run_0.mp4
read -r TIMES CUTS EXPECT < <(python3 - <<'EOF'
import json
b=json.load(open('jobs/fixture/fx_30s_flat/beats.json'))
st=[f["start"] for f in b["frames"]]; du=[f["duration"] for f in b["frames"]]
print(",".join(f"{max(0,(s-0.5)/30):.4f}" for s in st), ",".join(str(s) for s in st[1:]), ",".join(str(d) for d in du))
EOF
)
rm -rf /tmp/segv && mkdir -p /tmp/segv
taskset -c 0,1 ffmpeg -v error -y -i $F -c:v libx264 -preset ultrafast -crf 16 -force_key_frames "$TIMES" /tmp/segv/re.mp4
ffmpeg -v error -y -i /tmp/segv/re.mp4 -map 0:v -c copy -f segment -segment_frames "$CUTS" -reset_timestamps 1 /tmp/segv/%03d.mp4
GOT=$(for f in /tmp/segv/0*.mp4; do ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 $f | tr -d ','; done | paste -sd,)
echo "expect $EXPECT"
echo "got    $GOT"
[ "$EXPECT" = "$GOT" ] && echo EXACT || echo MISMATCH
