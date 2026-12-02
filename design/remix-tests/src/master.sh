#!/bin/bash
# Simple workout master with ffmpeg: low-cut, gentle low/high shelf lift, glue compression,
# limiter, loudness to about -10 LUFS integrated, -1 dBTP. Usage: master.sh in.(flac|wav) out.mp3
ffmpeg -loglevel error -y -i "$1" -af "highpass=f=30,bass=g=2.5:f=90,treble=g=2:f=9000,acompressor=threshold=-18dB:ratio=3:attack=10:release=120:makeup=3,alimiter=limit=0.89:level=false,loudnorm=I=-10:TP=-1:LRA=7" -ar 44100 -b:a 192k "$2"
