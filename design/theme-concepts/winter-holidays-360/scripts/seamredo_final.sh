#!/bin/bash
# Final steps for the chosen re-outpaint (run in ~/theme-kit-pano/seamredo on spark-c):
# roll tree due north (bearing.py, lossless), 4096 upscale (upscale.py), seam sheets at both joints, crops.
# usage: seamredo_final.sh merged.png   -> fin/
set -e; P=~/aerobeat-splat-pilot/venv/bin/python; m=$1; mkdir -p fin; cd fin
$P ../bearing.py ../$m W4s16.png | tee final.txt
s=$(grep -o 'rolled [+-][0-9]*' final.txt | awk '{print $2}')
$P -c "import cv2;cv2.imwrite('W4s16.jpg',cv2.imread('W4s16.png'),[cv2.IMWRITE_JPEG_QUALITY,88])"
$P ../upscale.py W4s16.png W4s16_4096.png W4s16_4096.jpg | tee -a final.txt
for q in 92 90 88 85 80; do
  $P -c "import cv2;cv2.imwrite('W4s16_4096.webp',cv2.imread('W4s16_4096.png'),[cv2.IMWRITE_WEBP_QUALITY,$q])"
  sz=$(stat -c %s W4s16_4096.webp); echo "webp q$q $sz" | tee -a final.txt; [ $sz -le 4000000 ] && break
done
# original generator joint: x = s (2048) / 2s (4096) in the final image; roll it to the edge (heading S)
$P -c "import cv2,numpy as np;cv2.imwrite('gj_2048.png',np.roll(cv2.imread('W4s16.png'),-($s),1));cv2.imwrite('gj_4096.png',np.roll(cv2.imread('W4s16_4096.png'),-2*($s),1))"
for r in 2048 4096; do
  f=W4s16.png; [ $r = 4096 ] && f=W4s16_4096.png
  t=$([ $r = 4096 ] && echo W4s16_4096 || echo W4s16)
  echo "== $t image wrap joint (S)" >> final.txt; $P ../seamcheck.py $f ${t}_seamcheck_S.jpg >> final.txt
  echo "== $t original generator joint rolled to S" >> final.txt; $P ../seamcheck.py gj_$r.png ${t}_seamcheck_genjoint.jpg >> final.txt
done
$P ../crops.py W4s16.png W4s16 | tee -a final.txt
$P ../crops.py W4s16_4096.png W4s16_4096 | tee -a final.txt
rm gj_2048.png gj_4096.png; ls -la
