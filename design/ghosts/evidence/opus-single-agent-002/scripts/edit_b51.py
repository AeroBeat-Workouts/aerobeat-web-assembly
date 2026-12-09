E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b50.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
s=s.replace("\n]\n","""
 # back: trapezius diamond, scapula ridges, teres, erector columns
 (0.0,0.13,1.40, 0.09,0.05,0.09, 0.006),
 (0.09,0.14,1.34, 0.05,0.04,0.07, 0.005),(0.08,0.145,1.31, 0.05,0.03,0.012, -0.003, 35),
 (0.035,0.12,1.10, 0.022,0.04,0.12, 0.004),
 # calf: medial head lower and fuller
 (0.125,0.06,0.34, 0.04,0.05,0.07, 0.006),
]
""",1)
open(E+'params_b51.py','w').write(s)
