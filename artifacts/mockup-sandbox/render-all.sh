#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
TOTAL=1050
CHUNK=15

cleanup_orphans() {
  ps aux | grep "chrome-linux/chrome" | grep -v grep | awk '{print $2}' | xargs -r -n1 kill -9 2>/dev/null || true
  sleep 2
}

run_chunk() {
  local start=$1 end=$2
  CHUNK_KIND=reel CHUNK_START=$start CHUNK_END=$end timeout 60 node render-chunk.mjs 2>&1 || true
}

mkdir -p public/videos/_frames-ig-reel

# Don't wipe — allow resume if some frames already exist
EXISTING=$(ls public/videos/_frames-ig-reel 2>/dev/null | wc -l)
echo "existing frames: $EXISTING"

if [ ! -f public/videos/ig-reel-cover.png ] || [ $EXISTING -eq 0 ]; then
  echo "=== cover ==="
  CHUNK_KIND=cover timeout 60 node render-chunk.mjs || true
  cleanup_orphans
fi

START=0
T0=$(date +%s)
while [ $START -lt $TOTAL ]; do
  END=$((START + CHUNK))
  if [ $END -gt $TOTAL ]; then END=$TOTAL; fi
  # Skip if all frames in range already exist
  MISSING=0
  for ((i=$START; i<$END; i++)); do
    fname=$(printf "public/videos/_frames-ig-reel/%05d.jpg" $i)
    if [ ! -f "$fname" ]; then MISSING=$((MISSING + 1)); fi
  done
  if [ $MISSING -eq 0 ]; then
    echo "  [skip] chunk $START..$((END - 1)) already complete"
  else
    run_chunk $START $END
    cleanup_orphans
    ELAPSED=$(( $(date +%s) - T0 ))
    HAVE=$(ls public/videos/_frames-ig-reel 2>/dev/null | wc -l)
    echo "  [+${ELAPSED}s] chunk $START..$((END - 1)) done ($HAVE total frames)"
  fi
  START=$END
done

FINAL_COUNT=$(ls public/videos/_frames-ig-reel | wc -l)
echo "=== captured $FINAL_COUNT/$TOTAL frames ==="

if [ $FINAL_COUNT -lt $TOTAL ]; then
  echo "WARN: missing $((TOTAL - FINAL_COUNT)) frames — not muxing"
  exit 2
fi

echo "=== ffmpeg mux ==="
DURATION=35
ffmpeg -y -loglevel error \
  -framerate 30 \
  -i public/videos/_frames-ig-reel/%05d.jpg \
  -i public/videos/audio/jamjar-reel-bed.mp3 \
  -t $DURATION \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 192k \
  -af "afade=t=in:st=0:d=1.0,afade=t=out:st=33.5:d=1.5,volume=0.62" \
  -shortest \
  public/videos/ig-reel.mp4

chmod 644 public/videos/ig-reel.mp4 public/videos/ig-reel-cover.png

echo "=== cleanup ==="
rm -rf public/videos/_frames-ig-reel
ls -la public/videos/ig-reel.mp4 public/videos/ig-reel-cover.png
echo "DONE"
