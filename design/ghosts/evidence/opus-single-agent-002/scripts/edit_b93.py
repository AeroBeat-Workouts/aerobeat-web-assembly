E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b92.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# remove the gash: no negative pec-border band, cage ring offsets gentler
R("(0.11,-0.15,1.262, 0.13,0.07,0.016, -0.003, -15)","(0.14,-0.14,1.28, 0.06,0.06,0.03, -0.002, -35)")
R("[-0.012,-0.006,0.012,0.03,0.03,0.012,0,0,0]","[-0.004,0,0.01,0.025,0.025,0.01,0,0,0]")
# armpit/flank crease softer
R("(0.205,0.0,1.35, 0.03,0.055,0.045, -0.014)","(0.205,0.0,1.35, 0.04,0.06,0.05, -0.01)")
# abs: stop higher, smoother lower belly
R("(0.045,-0.13,1.145, 0.05,0.06,0.09, 0.004)","(0.045,-0.13,1.16, 0.05,0.06,0.075, 0.004)")
open(E+'params_b93.py','w').write(s)
