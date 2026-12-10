E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b84.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# lower pec border rises laterally: lift outer under-pec ring verts, drop center slightly
R("(1.275,0.205,0.172,0.13,0.0,[0.98,1.02,1.04,1.04,1.0,1.1,1.1,1.05,0.95],[0,0,0.005,0.02,0.025,0.012,0,0,0])","(1.275,0.205,0.172,0.13,0.0,[0.98,1.02,1.04,1.04,1.0,1.1,1.1,1.05,0.95],[-0.012,-0.006,0.012,0.03,0.03,0.012,0,0,0])")
open(E+'params_b85.py','w').write(s)
