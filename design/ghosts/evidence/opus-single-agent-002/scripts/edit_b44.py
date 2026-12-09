E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b43.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.262,0.0,1.41,0.095,0.086)","(0.262,0.0,1.395,0.095,0.078)")
R("(1.495,0.152,0.088,0.10,0.015,","(1.495,0.138,0.088,0.10,0.015,")
R("(0.235,-0.01,1.43, 0.07,0.09,0.07, 0.022)","(0.245,-0.01,1.41, 0.07,0.09,0.07, 0.02)")
open(E+'params_b44.py','w').write(s)
