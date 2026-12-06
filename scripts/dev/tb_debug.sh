#!/usr/bin/env bash
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
for f in $(sed -E "s/^file '(.*)'$/\1/" out/quick/jobs/quick/quick_core-flat/concat.txt); do
  echo "== $(basename $f)"
  ffprobe -v error -select_streams v:0 -show_entries stream=time_base,r_frame_rate,avg_frame_rate,start_pts,duration_ts,codec_tag_string:format=duration -of compact=p=0 "$f"
  ffprobe -v error -select_streams v:0 -show_entries packet=pts,dts,duration -of csv=p=0 "$f" | head -3 | tr '\n' ' '; echo
  ffprobe -v error -select_streams v:0 -show_entries packet=pts,dts,duration -of csv=p=0 "$f" | tail -2 | tr '\n' ' '; echo
done
