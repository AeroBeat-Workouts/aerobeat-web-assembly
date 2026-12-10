E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b93.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# depth per turnaround: chest deeper (0.33 m at z1.30), thighs deeper (0.23 at z0.55-0.65)
R("(1.36,0.182,0.178,0.14,0.0,","(1.36,0.182,0.19,0.145,0.0,")
R("(1.275,0.205,0.172,0.13,0.0,","(1.275,0.205,0.18,0.135,0.0,")
R("(0.13,-0.018,0.64,0.1,0.12,","(0.13,-0.02,0.64,0.1,0.128,")
R("(0.14,-0.01,0.54,0.072,0.082,","(0.14,-0.01,0.54,0.072,0.095,")
s+='''
SCULPT=[
 # pec: raise a plate, flatten its face, crisp shallow lower shelf rising to the armpit, sternal groove
 ('inflate',(0.10,-0.17,1.32),0.10,0.008),
 ('flatten',(0.10,-0.205,1.33),0.11,(0.2,-1.0,0.1),0.7),
 ('shelf',(0.015,-0.17,1.255),(0.17,-0.12,1.30),0.012,0.006,(0,0,1)),
 ('crease',(0.0,-0.2,1.40),(0.0,-0.2,1.26),0.012,0.004),
 # deltoid cap + deltopectoral groove + insertion notch
 ('inflate',(0.255,-0.01,1.425),0.075,0.010),
 ('crease',(0.185,-0.13,1.44),(0.235,-0.10,1.33),0.012,0.005),
 # chin underside
 ('shelf',(0.0,-0.075,1.548),(0.05,-0.05,1.56),0.01,0.006,(0,0,1)),
 # abs: crisp linea alba + 2 tendinous lines, navel
 ('crease',(0.0,-0.15,1.24),(0.0,-0.14,1.07),0.008,0.003),
 ('crease',(0.0,-0.145,1.18),(0.075,-0.13,1.185),0.007,0.0025),
 ('crease',(0.0,-0.14,1.115),(0.075,-0.125,1.12),0.007,0.0025),
 ('inflate',(0.0,-0.14,1.05),0.012,-0.006),
 # inguinal V
 ('crease',(0.13,-0.09,1.0),(0.04,-0.12,0.88),0.01,0.004),
 # knee: patella block + VMO teardrop
 ('inflate',(0.14,-0.075,0.495),0.035,0.004),
 ('inflate',(0.11,-0.06,0.56),0.045,0.005),
]
'''
open(E+'params_b94.py','w').write(s)
