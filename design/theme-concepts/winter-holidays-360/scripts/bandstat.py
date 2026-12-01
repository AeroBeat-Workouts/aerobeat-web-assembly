# Compare the re-outpainted band with its neighbours (in the rolled frame, joint mid-image), per row zone:
# Lab mean and sharpness (mean |Laplacian|). Usage: bandstat.py merged.png half_width
import sys, numpy as np, cv2
m = cv2.imread(sys.argv[1]); H, W = m.shape[:2]; c = W // 2; hw = int(sys.argv[2]); a = np.roll(m, c, 1)
lab = cv2.cvtColor(a, cv2.COLOR_BGR2LAB).astype(np.float32); lap = np.abs(cv2.Laplacian(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32), cv2.CV_32F))
band = slice(c - hw, c + hw); side = np.r_[c - hw - 200:c - hw - 24, c + hw + 24:c + hw + 200]
for name, r in (("sky 300-420", slice(300, 420)), ("forest 420-520", slice(420, 520)), ("bank 520-600", slice(520, 600)), ("snow 600-900", slice(600, 900))):
    lb, ls = lab[r, band].reshape(-1, 3).mean(0), lab[r][:, side].reshape(-1, 3).mean(0)
    print(f"{name:15s} band L{lb[0]:6.1f} a{lb[1]:6.1f} b{lb[2]:6.1f} sharp {lap[r, band].mean():5.2f} | side L{ls[0]:6.1f} a{ls[1]:6.1f} b{ls[2]:6.1f} sharp {lap[r][:, side].mean():5.2f}")
