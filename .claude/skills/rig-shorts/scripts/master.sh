#!/usr/bin/env bash
# master.sh <in.mp4> <out final.mp4>: -14 LUFS, true peak -1.5 dBTP (Remotion's mix can peak above 0), video copied.
set -e
# loudnorm alone can still overshoot after AAC encoding (+0.8 dBTP on video 02): oversampled limiter at -2.5 dBFS after it
ffmpeg -v error -y -i "$1" -c:v copy -af "loudnorm=I=-14:TP=-2:LRA=11,aresample=192000,aformat=channel_layouts=stereo,alimiter=limit=0.75:level=false,aresample=48000" -ar 48000 -c:a aac -b:a 192k "$2"
ffmpeg -hide_banner -i "$2" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input Integrated|Input True"
ffmpeg -hide_banner -nostdin -i "$2" -af ebur128=peak=true -f null - 2>&1 | grep -A20 Summary | grep -E "I:|Peak:"
