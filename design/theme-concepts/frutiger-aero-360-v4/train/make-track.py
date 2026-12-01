# Measured monorail deck path for V4.jpg -> track.measured.json (world metres, viewer eye at origin+1.6).
# deck: top edge of the painted deck (pixel x, y on the 2048x1024 equirect), read by eye from zoomed gridded crops.
# feet: where pillars meet the water (pixel x, y). Ground distance d = H / tan(depression of the foot).
# H = eye height above the water. 1.6 m makes the painted train ~8 m long, so the painting implies the
# viewer stands on the hill ~10 m above the lagoon (painted train -> ~49 m, pillar spacing ~23 m).
import math, json
W, H = 2048, 1024
HW = 10.0          # eye height above the water (m)
EYE = 1.6          # eye height above the viewer's floor (local-floor VR)
deck=[(936,495),(948,490),(960,486),(972,483),(984,481),(1000,477),(1016,474),(1028,472),(1040,471),(1052,470),(1064,470),(1076,471),(1088,472),(1100,473),(1112,474),(1124,475),(1140,477),(1152,479),(1164,479.5),(1180,482),(1200,485),(1220,487),(1240,489),(1260,492),(1280,495),(1300,499),(1320,503),(1336,507)]
feet=[(941,524),(952,525),(964,526),(980,528),(994,530),(1007,532),(1067,540),(1122,538),(1168,535.5),(1206,533),(1238,531),(1264,529.5),(1280,527),(1293,524),(1302,522),(1340,517)]
def interp(t, x):
    if x <= t[0][0]: return t[0][1]
    for (a, ya), (b, yb) in zip(t, t[1:]):
        if a <= x <= b: return ya + (yb - ya) * (x - a) / (b - a)
    return t[-1][1]
lon = lambda x: (x / W - 0.5) * 2 * math.pi
lat = lambda y: (0.5 - y / H) * math.pi
logd = [math.log(HW / math.tan(-lat(interp(feet, x)))) for x, _ in deck]
# smooth log-depth (moving average, 5 taps) so pillar-foot reading noise does not kink the path;
# the deck pixel line itself is kept, so the path still projects onto the painted deck.
sm = []
for i in range(len(logd)):
    a, b = max(0, i - 2), min(len(logd), i + 3)
    sm.append(sum(logd[a:b]) / (b - a))
sm[0], sm[-1] = logd[0], logd[-1]
pts = []
for (x, y), ld in zip(deck, sm):
    d = math.exp(ld); th = lon(x)
    pts.append([round(d * math.sin(th), 2), round(EYE + d * math.tan(lat(y)), 2), round(-d * math.cos(th), 2)])
L = sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))
json.dump({'note': 'deck-top path measured from V4.jpg; y=0 is the viewer floor, water at waterY', 'eye': EYE,
           'waterY': EYE - HW, 'length': round(L, 1), 'pixels': deck, 'points': pts}, open('track.measured.json', 'w'), indent=1)
print('length', round(L, 1))
for p, (x, y) in zip(pts, deck): print(x, y, p)
