#!/usr/bin/env bash
# Baut das Werbevideo komplett: Ton, Einzelbilder, MP4. Dauert etwa 8 Minuten. Ergebnis: werbevideo.mp4
# Nur der Ton (Bilder sind schon da): ./bauen.sh ton
set -euo pipefail
cd "$(dirname "$0")"
python3 ton.py >/dev/null
for q in sprecher:s ende:s2; do ffmpeg -y -loglevel error -i stimme/${q%:*}.mp3 -af "atempo=1.12,highpass=f=80,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2" -ar 48000 -ac 1 stimme/${q#*:}.wav; done
python3 stimme.py schnitte.json
ffmpeg -y -loglevel error -i ton2_roh.wav -af "loudnorm=I=-14:TP=-1.2:LRA=11" -ar 48000 ton2.wav
if [ "${1:-}" != ton ]; then
  rm -rf f
  pids=(); for w in 0 1 2 3; do node bilder.cjs voll $w 1530 4 60 4 f & pids+=($!); done
  for p in "${pids[@]}"; do wait "$p"; done
fi
ffmpeg -y -loglevel error -framerate 240 -i f/%05d.jpg -i ton2.wav -vf "tmix=frames=4:weights='1 1 1 1',select='eq(mod(n\,4)\,3)',setpts=N/(60*TB),scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -r 60 -t 25.5 -c:v libx264 -preset medium -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart werbevideo.mp4
echo "Fertig: $PWD/werbevideo.mp4"
