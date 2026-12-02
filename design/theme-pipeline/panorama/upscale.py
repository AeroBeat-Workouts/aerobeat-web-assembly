# Equirect-aware 2x upscale (2048x1024 -> 4096x2048) with Lanczos and circular wrap.
# No learned upscaler is installed on cookie, so this is plain Lanczos-4 plus a light unsharp mask.
# Circular wrap: the image is padded with its own opposite edge before resizing, so the left/right
# seam gets the same filter support as the interior and stays continuous after the upscale.
# Usage: python upscale.py in.png out.png [out.jpg]
import sys, numpy as np, cv2
eq = cv2.imread(sys.argv[1]); H, W = eq.shape[:2]; P = 16
pad = np.concatenate([eq[:, -P:], eq, eq[:, :P]], 1)
# poles: reflect rows (top row neighbours are on the same circle; reflection is the safe local choice)
pad = cv2.copyMakeBorder(pad, P, P, 0, 0, cv2.BORDER_REFLECT)
up = cv2.resize(pad, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
up = up[2 * P:-2 * P, 2 * P:-2 * P]
blur = cv2.GaussianBlur(up, (0, 0), 1.2)
up = cv2.addWeighted(up, 1.35, blur, -0.35, 0)
assert up.shape[:2] == (2 * H, 2 * W)
cv2.imwrite(sys.argv[2], up)
if len(sys.argv) > 3:
    cv2.imwrite(sys.argv[3], up, [cv2.IMWRITE_JPEG_QUALITY, 88])
a = up.astype(np.float32)
print(f"{sys.argv[2]} {up.shape[1]}x{up.shape[0]} seam {np.abs(a[:, 0] - a[:, -1]).mean():.1f} vs inner {np.abs(a[:, 1:] - a[:, :-1]).mean():.1f}")
