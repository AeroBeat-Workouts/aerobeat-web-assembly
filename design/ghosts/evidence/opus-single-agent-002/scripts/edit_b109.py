E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b108.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# jaw wider than neck (ref: jaw 0.149 m, neck 0.128 m), chin forward
R("(1.585,0.062,0.1,0.09,0.012,","(1.585,0.072,0.106,0.09,0.012,")
R("(1.537,0.062,0.084,0.074,0.012,","(1.537,0.06,0.09,0.074,0.012,")
# pec: higher centre, full upper chest, softer undercut
R("(0.095,-0.155,1.325, 0.13,0.08,0.11, 0.018)","(0.095,-0.155,1.34, 0.13,0.08,0.10, 0.016)")
R("(0.085,-0.13,1.40, 0.13,0.06,0.06, 0.004)","(0.085,-0.13,1.40, 0.13,0.06,0.06, 0.010)")
open(E+'params_b109.py','w').write(s)
