E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b104.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(1.52,0.058,0.046,0.062,0.032,","(1.52,0.066,0.05,0.064,0.032,")
R("(1.537,0.054,0.084,0.074,0.012,","(1.537,0.062,0.084,0.074,0.012,")
open(E+'params_b105.py','w').write(s)
