#!/usr/bin/env bash
# ./ton.sh N : Ton zu Film N -> bau/N.wav
set -euo pipefail; cd "$(dirname "$0")"; n=$1
ffmpeg -y -loglevel error -i stimme/$n.mp3 -af "atempo=1.13,highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3400:t=q:w=1:g=4,equalizer=f=9000:t=q:w=1:g=2,acompressor=threshold=-26dB:ratio=5:attack=3:release=60:makeup=4" -ar 48000 -ac 1 bau/${n}_stimme.wav
python3 ton.py $n; ffmpeg -y -loglevel error -i bau/${n}_roh.wav -af "loudnorm=I=-14:TP=-1.2:LRA=11" -ar 48000 bau/$n.wav
