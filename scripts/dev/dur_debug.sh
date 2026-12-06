#!/usr/bin/env bash
# Container vs stream duration vs frame count of cached beat chunks and joined outputs (dev helper).
cd "$(dirname "${BASH_SOURCE[0]}")/../.."
show() {
  printf '%-60s ' "$(basename "$1")"
  ffprobe -v error -select_streams v:0 -count_frames -show_entries format=duration:stream=duration,nb_read_frames,start_time -of compact=p=0:nk=1 "$1" | tr '\n' ' '
  echo
}
for f in $(ls -t cache/beats/*.mp4 | head -12); do show "$f"; done
show out/quick/jobs/quick/quick_core-flat/motion.mp4
show jobs/fixture/fx_30s_flat/motion.mp4
cat out/quick/jobs/quick/quick_core-flat/concat.txt
