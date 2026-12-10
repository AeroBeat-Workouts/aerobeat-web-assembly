E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b95.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# turnaround depth: chest 0.33 at z1.30 (model 0.28); waist 0.25 at 1.10 (model 0.15!)
R("(1.17,0.155,0.148,0.112,0.0,","(1.17,0.155,0.15,0.125,0.0,")
R("(1.05,0.13,0.11,0.095,0.0,","(1.05,0.13,0.115,0.115,0.0,")
R("(1.275,0.205,0.18,0.135,0.0,","(1.275,0.205,0.19,0.145,0.0,")
open(E+'params_b96.py','w').write(s)
