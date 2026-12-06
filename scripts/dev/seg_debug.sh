#!/usr/bin/env bash
# Inspect a one-pass run file: keyframe positions vs beat starts, and what the segment muxer produces (dev helper).
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
D=jobs/fixture/fx_30s_flat/chunks
F=$D/run_0.mp4
ls -la $D | head
echo "frames: $(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 $F)"
echo "keyframes (frame idx):"
ffprobe -v error -select_streams v:0 -show_entries frame=key_frame -of csv=p=0 $F | awk '{ if ($1==1) printf "%d ", NR-1 } END { print "" }'
python3 - <<'EOF'
import json
b=json.load(open('jobs/fixture/fx_30s_flat/beats.json'))
print("beat starts:", [f["start"] for f in b["frames"]])
EOF
rm -rf /tmp/segtest && mkdir -p /tmp/segtest
CUTS=$(python3 -c "import json;b=json.load(open('jobs/fixture/fx_30s_flat/beats.json'));print(','.join(str(f['start']) for f in b['frames'][1:]))")
ffmpeg -v error -y -i $F -map 0:v -c copy -f segment -segment_frames "$CUTS" -reset_timestamps 1 /tmp/segtest/%03d.mp4
for f in /tmp/segtest/*.mp4; do echo "$f $(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 $f)"; done
