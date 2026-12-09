E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b67.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# deltoid groove/insertion + armpit hollow stronger; pec lower edge firmer
R("(0.195,-0.12,1.39, 0.014,0.05,0.07, -0.008, 30)","(0.195,-0.12,1.385, 0.016,0.05,0.08, -0.01, 30)")
R("(0.21,0.0,1.325, 0.035,0.05,0.045, -0.014)","(0.21,0.0,1.33, 0.04,0.06,0.05, -0.016)")
open(E+'params_b68.py','w').write(s)
