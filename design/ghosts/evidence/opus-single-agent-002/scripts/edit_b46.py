E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b45.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# kneecap visible
R("(0.15,-0.075,0.47, 0.035,0.03,0.035, 0.002)","(0.15,-0.072,0.475, 0.03,0.03,0.035, 0.006),\n (0.15,-0.07,0.43, 0.018,0.03,0.025, 0.003)")
# elbow pinch: elbow loop fuller
R("(0.495,0.0,1.354,0.052,0.06)","(0.495,0.0,1.354,0.054,0.062)")
# head slightly narrower
R("(1.675,0.088,0.103,0.104,0.012),(1.73,0.09,0.098,0.106,0.014)","(1.675,0.083,0.103,0.104,0.012),(1.73,0.085,0.098,0.106,0.014)")
open(E+'params_b46.py','w').write(s)
