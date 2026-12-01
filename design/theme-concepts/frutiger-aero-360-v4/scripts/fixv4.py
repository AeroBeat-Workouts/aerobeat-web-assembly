# V4 -> V4b panorama repairs (all on the original V4):
#  1. ghost: the translucent tower right of the cliff, replaced by Poisson-cloning the sky and clouds to
#     its right (cv2.seamlessClone matches colour and light at the patch edge).
#  2. seam: the equirect wrap joint (heading S). Edited on the image rolled by W/2 so the joint sits
#     mid-image, then rolled back:
#     - the smeared tree on the joint is covered by a copy of the clean tree to its left (same horizon
#       height), cloned only below the sky line so no sky patch shows;
#     - the sky above it had horizontal streaks from the per-row seam blend; it is replaced by a
#       Poisson clone of clean sky and cloud from 230 px to the left.
import sys, numpy as np, cv2
img = cv2.imread(sys.argv[1]); H, W = img.shape[:2]
def clone(im, x0, y0, x1, y1, dx, dy):
    src = np.zeros_like(im); src[y0:y1, x0:x1] = im[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
    m = np.zeros(im.shape[:2], np.uint8); m[y0 + 1:y1 - 1, x0 + 1:x1 - 1] = 255
    return cv2.seamlessClone(src, im, m, ((x0 + x1) // 2, (y0 + y1) // 2), cv2.NORMAL_CLONE)
img = clone(img, 686, 462, 722, 504, 46, 0)
r = np.roll(img, W // 2, 1)
r = clone(r, 996, 470, 1060, 522, -78, 2)
r = clone(r, 952, 250, 1096, 468, -230, 0)          # sky streaks on the joint: clean sky and cloud from further left
cv2.imwrite(sys.argv[2], np.roll(r, -(W // 2), 1), [cv2.IMWRITE_JPEG_QUALITY, 95])
