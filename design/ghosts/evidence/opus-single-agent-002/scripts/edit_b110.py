E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b109.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.705,0.0,1.364,0.046,0.036)","(0.705,0.0,1.364,0.052,0.036)")
R("(0.745,0.0,1.366,0.052,0.033)","(0.745,0.0,1.366,0.058,0.033)")
R("(0.78,0.0,1.366,0.05,0.028)]","(0.78,0.0,1.366,0.056,0.028)]")
open(E+'params_b110.py','w').write(s)
