#!/bin/bash
# Stream rendered PNGs without copying intermediate frames to Pico.
set -eu -o pipefail
version=${1:?Spark render directory}; fps=${2:?frames per second}; out=${3:?output folder}
mkdir -p "$out"
for mode in flow boxing; do
    seconds=12
    if [[ $mode == boxing ]]; then seconds=17; fi
    for sex in male female; do
        name="$sex-$mode"
        folder="aerobeat-solo-equipment-001/out/v46kl/$version/$name"
        source=authored; pattern='????-front.png'
        if [[ $version == recorded* ]]; then
            source=recorded; folder+=/frames; pattern='frame-????-front.png'; seconds=12
        fi
        movie="$out/$name-$source.mp4"
        ssh dgx-spark-b "cd '$folder' && test \$(ls $pattern | wc -l) -eq $((fps*seconds)) && for f in $pattern; do dd if=\"\$f\" status=none; done" |
        ffmpeg -nostdin -v error -y -framerate "$fps" -f image2pipe -vcodec png -i - \
            -vf "drawtext=text='${source^^}   /   ${sex^^}   /   ${mode^^}   /   BLENDER PREVIEW':fontcolor=white:fontsize=14:x=14:y=14:box=1:boxcolor=black@0.62:boxborderw=5" \
            -threads 3 -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "$movie"
        ffprobe -v error -show_entries stream=width,height,duration,nb_frames -of compact "$movie"
        test "$(ffprobe -v error -show_entries stream=nb_frames -of csv=p=0 "$movie")" -eq $((fps*seconds))
        if [[ $source == recorded ]]; then continue; fi
        mkdir -p "$out/$name"
        if [[ $mode == boxing ]]; then
            times=(0.5 2.45 3.45 4.5 5.56 6.45 7.45 8.5 9.56 10.45 11.45 12.5 13.56 14.75 16.25)
            labels=(guard jab-high cross-high hook-high uppercut-high jab-middle cross-middle hook-middle uppercut-middle jab-low cross-low hook-low uppercut-low left-knee right-knee)
        else
            times=(0.65 1.65 2.65 3.65 4.65 5.65 6.65 7.65 8.5 9.5 10.65 11.65)
            labels=(down up left right up-left down-right up-right down-left dot-left dot-right double-down double-diagonal)
        fi
        for i in "${!times[@]}"; do
            ffmpeg -v error -y -ss "${times[i]}" -i "$movie" -frames:v 1 "$out/$name/${labels[i]}.png"
        done
    done
done
