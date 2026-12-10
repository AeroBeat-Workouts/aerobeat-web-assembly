E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b90.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# pec: broad flat plate higher, shallow rising border (b90 overshot -> breast read)
R("(0.11,-0.155,1.31, 0.12,0.08,0.09, 0.026),\n (0.11,-0.15,1.255, 0.13,0.07,0.014, -0.006, -20)",
  "(0.095,-0.155,1.325, 0.13,0.08,0.11, 0.015),\n (0.11,-0.15,1.262, 0.13,0.07,0.016, -0.003, -15)")
# ribcage side lobes in (chest below armpit 0.393 vs 0.375)
R("(1.215,0.19,","(1.215,0.18,")
R("(1.275,0.215,","(1.275,0.205,")
# neck: thicker under chin
R("(1.533,0.05,0.04,0.06,0.034,","(1.533,0.058,0.046,0.062,0.032,")
R("(1.55,0.05,0.082,0.074,0.012,","(1.55,0.056,0.082,0.074,0.012,")
open(E+'params_b91.py','w').write(s)
