E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b78.py').read()
import re
# drop previous knee/VMO bumps, add render-measured knee: patella z~0.50, VMO teardrop medial z~0.55, patellar tendon below
for pat in ["(0.148,-0.068,0.47, 0.045,0.03,0.04, 0.003)","(0.15,-0.07,0.43, 0.018,0.03,0.025, 0.0)","(0.115,-0.055,0.54, 0.055,0.065,0.085, 0.006)"]:
    assert pat in s,pat; s=s.replace(pat+",","").replace(pat,"")
s=s.replace("\n]\n","""
 # knee (measured from render crop): patella plate, surrounding groove, VMO teardrop medial-high, tendon
 (0.138,-0.075,0.505, 0.03,0.03,0.035, 0.007),
 (0.138,-0.07,0.505, 0.045,0.04,0.05, -0.003),
 (0.105,-0.06,0.555, 0.04,0.05,0.06, 0.008),
 (0.14,-0.07,0.455, 0.014,0.03,0.03, 0.003),
]
""",1)
open(E+'params_b79.py','w').write(s)
