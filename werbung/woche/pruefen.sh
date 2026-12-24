#!/usr/bin/env bash
# ./pruefen.sh N … : Laenge, Lautheit, Spitze und schwarze Stellen der fertigen Filme
for n in "$@"; do ( d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 fertig/$n.mp4); a=$(ffmpeg -hide_banner -i fertig/$n.mp4 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):" | awk '{print $2}' | tr '\n' ' '); b=$(ffmpeg -hide_banner -skip_frame nokey -i fertig/$n.mp4 -an -vf blackdetect=d=0.1 -f null - 2>&1 | grep -c black_start); echo "$n  $d s  LUFS/Spitze: $a schwarz: $b" ) & done; wait
