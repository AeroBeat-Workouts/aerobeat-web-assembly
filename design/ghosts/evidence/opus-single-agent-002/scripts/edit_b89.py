E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b88.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.142,-0.072,0.49, 0.035,0.03,0.04, 0.007)","(0.14,-0.07,0.495, 0.045,0.035,0.05, 0.004)")
R("neckhead=[(1.50,0.072,0.062,0.068,0.026),(1.518,0.06,0.05,0.06,0.028),","neckhead=[(1.50,0.066,0.06,0.066,0.026),(1.518,0.058,0.05,0.058,0.028),")
s=s.replace("\n]\n","""
 # neck: sternocleidomastoid ridges forming a V to the sternal notch
 (0.035,-0.05,1.52, 0.012,0.03,0.05, 0.004, -25),
]
""",1)
open(E+'params_b89.py','w').write(s)
