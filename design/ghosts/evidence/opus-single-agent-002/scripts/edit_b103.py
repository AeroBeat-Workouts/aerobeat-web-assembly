E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b102.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# pec: less dome, stronger flatten -> plate
R("(0.095,-0.155,1.325, 0.13,0.08,0.11, 0.015)","(0.095,-0.155,1.33, 0.13,0.08,0.11, 0.010)")
R("('flatten',(0.10,-0.205,1.33),0.11,(0.2,-1.0,0.1),0.7)","('flatten',(0.10,-0.198,1.32),0.13,(0.15,-1.0,0.25),1.0)")
# thigh: reduce high outer bulge
R("(0.13,-0.02,0.64,0.1,0.128,[1.04,1.1,1.1,1.14,1.13,1.04,","(0.13,-0.02,0.64,0.1,0.128,[1.04,1.1,1.08,1.08,1.07,1.02,")
open(E+'params_b103.py','w').write(s)
