E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b101.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.225,-0.01,1.43, 0.075,0.09,0.075, 0.022)","(0.215,-0.01,1.435, 0.07,0.09,0.075, 0.02)")
R("('inflate',(0.255,-0.01,1.42),0.085,0.010)","('inflate',(0.24,-0.01,1.425),0.075,0.010)")
R("(1.488,0.138,0.088,0.10,0.015,","(1.495,0.142,0.09,0.10,0.015,")
open(E+'params_b102.py','w').write(s)
