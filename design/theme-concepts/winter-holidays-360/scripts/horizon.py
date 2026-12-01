# Horizon-band zoom for spotting small unwanted content (people, animals, birds, signs): the band from
# +25 to -12 degrees elevation, cut into two 180-degree halves and enlarged 2x. Usage: horizon.py pano.png out_prefix
import sys, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]
band = eq[int(H * (90 - 25) / 180):int(H * (90 + 12) / 180)]
for i, name in enumerate(("west-half_S-W-N", "east-half_N-E-S")):
    half = band[:, i * W // 2:(i + 1) * W // 2]
    cv2.imwrite(f"{sys.argv[2]}_{name}.jpg", cv2.resize(half, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 88])
print("wrote", sys.argv[2])
