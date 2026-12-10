E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b89.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# pec: measured from render - peak at |x|~0.13 z~1.30, crisp lower border rising to armpit
R("(0.085,-0.155,1.33, 0.14,0.08,0.12, 0.022)","(0.11,-0.155,1.31, 0.12,0.08,0.09, 0.026),\n (0.11,-0.15,1.255, 0.13,0.07,0.014, -0.006, -20)")
# lat flare high, less low-rib bulge
R("(1.275,0.205,","(1.275,0.215,")
R("(1.17,0.162,","(1.17,0.155,")
# neck thicker + trap slope
R("neckhead=[(1.50,0.066,0.06,0.066,0.026),(1.518,0.058,0.05,0.058,0.028),","neckhead=[(1.50,0.074,0.064,0.07,0.026),(1.518,0.066,0.056,0.062,0.028),")
R("(0.13,0.01,1.47, 0.08,0.08,0.05, 0.007)","(0.12,0.015,1.475, 0.08,0.08,0.05, 0.012)")
open(E+'params_b90.py','w').write(s)
