E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b81.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# pec: remove the straight undercut slot; angled soft border rising to armpit; fuller at nipple height
R("(0.085,-0.15,1.27, 0.12,0.06,0.025, -0.005, -20)","(0.1,-0.15,1.275, 0.1,0.06,0.03, -0.002, -30)")
R("(0.09,-0.15,1.33, 0.14,0.08,0.085, 0.016)","(0.09,-0.155,1.31, 0.13,0.08,0.075, 0.016)")
# deltoid cap higher and rounder; less mass low on arm side
R("(0.225,-0.01,1.42, 0.09,0.1,0.085, 0.022)","(0.235,-0.01,1.435, 0.08,0.095,0.075, 0.026)")
R("(0.262,0.0,1.395,0.095,0.066)","(0.262,0.0,1.40,0.095,0.06)")
# chin step + slimmer neck under chin
R("(1.533,0.056,0.046,0.062,0.03,","(1.533,0.052,0.044,0.06,0.032,")
R("(1.518,0.064,0.052,0.06,0.028)","(1.518,0.06,0.05,0.06,0.028)")
# inner knee: raised teardrop
R("(0.11,-0.055,0.56, 0.04,0.05,0.06, 0.004)","(0.11,-0.06,0.555, 0.04,0.05,0.06, 0.009)")
open(E+'params_b82.py','w').write(s)
