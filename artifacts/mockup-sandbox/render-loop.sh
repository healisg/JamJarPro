#!/usr/bin/env bash
# Outer loop: keeps re-invoking render-all.sh until exit 0.
# render-all.sh exits 2 if frames are missing — we retry.
cd "$(dirname "$0")"
ATTEMPT=1
while [ $ATTEMPT -le 15 ]; do
  echo "############### outer attempt $ATTEMPT ###############"
  if bash render-all.sh; then
    echo "############### SUCCESS on attempt $ATTEMPT ###############"
    exit 0
  fi
  echo "############### attempt $ATTEMPT incomplete, retrying ###############"
  ATTEMPT=$((ATTEMPT + 1))
done
echo "############### FAILED after 15 outer attempts ###############"
exit 1
