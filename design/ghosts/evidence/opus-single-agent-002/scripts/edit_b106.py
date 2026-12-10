E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b105.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# pec projection back up (plate kept by flatten)
R("(0.095,-0.155,1.33, 0.13,0.08,0.11, 0.010)","(0.095,-0.155,1.325, 0.13,0.08,0.11, 0.018)")
# armpit crease softer
R("(0.205,0.0,1.35, 0.04,0.06,0.05, -0.01)","(0.205,0.0,1.35, 0.045,0.07,0.06, -0.006)")
# thigh: hip ring less lateral, mid-thigh more
R("(0.11,0.004,0.73,0.10,0.125,[1,1,1.02,1.03,1.05,1.03,0.98,0.98,1,0.9])","(0.11,0.004,0.73,0.10,0.125,[1,1,1.0,0.98,0.98,0.98,0.98,0.98,1,0.9])")
R("(0.13,-0.02,0.64,0.1,0.128,[1.04,1.1,1.08,1.08,1.07,1.02,","(0.13,-0.02,0.63,0.1,0.128,[1.06,1.12,1.12,1.12,1.1,1.04,")
# chin cap + SCM V + trap slope via sculpt
s=s.replace("SCULPT=[","SCULPT=[\n ('inflate',(0.0,-0.085,1.555),0.03,0.006),\n ('inflate',(0.035,-0.045,1.51),0.02,0.004),\n ('inflate',(0.08,0.02,1.49),0.05,0.006),",1)
open(E+'params_b106.py','w').write(s)
