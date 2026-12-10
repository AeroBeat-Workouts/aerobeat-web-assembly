E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b103.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("neckhead=[(1.50,0.074,0.064,0.07,0.026),(1.518,0.066,0.056,0.062,0.028),","neckhead=[(1.50,0.085,0.068,0.074,0.026),(1.518,0.07,0.058,0.064,0.028),")
open(E+'params_b104.py','w').write(s)
