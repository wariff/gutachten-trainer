#!/usr/bin/env bash
# Baut die Filme der Serie: ./bauen.sh 1 2 3 … (ohne Angabe alle sechs). Etwa 3 Minuten je Film. Ergebnis: fertig/N.mp4
set -euo pipefail; cd "$(dirname "$0")"; python3 zeiten.py >/dev/null; mkdir -p fertig
for n in ${@:-1 2 3 4 5 6}; do
  ./ton.sh $n; rm -rf f$n; pids=(); for w in 0 1 2 3; do node bilder.cjs voll $n $w 4 f$n & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
  ffmpeg -y -loglevel error -framerate 60 -i f$n/%05d.jpg -i bau/$n.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 16 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart fertig/$n.mp4
  rm -rf f$n; echo "fertig/$n.mp4 $(date +%T)"
done
