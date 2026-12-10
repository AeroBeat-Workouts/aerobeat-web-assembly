E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b94.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# lower the chin ~1.5cm (head taller), neck shorter
R("(1.533,0.058,0.046,0.062,0.032,","(1.52,0.058,0.046,0.062,0.032,")
R("(1.55,0.056,0.082,0.074,0.012,","(1.537,0.054,0.084,0.074,0.012,")
s=s.replace("('shelf',(0.0,-0.075,1.548),(0.05,-0.05,1.56),0.01,0.006,(0,0,1)),","('shelf',(0.0,-0.08,1.535),(0.05,-0.055,1.548),0.01,0.008,(0,0,1)),")
# knee: fill lateral concavity, broader patella
s=s.replace(" ('inflate',(0.14,-0.075,0.495),0.035,0.004),"," ('inflate',(0.14,-0.075,0.495),0.045,0.006),\n ('inflate',(0.19,-0.02,0.50),0.05,0.006),")
# deltoid cap wraps lower over arm
s=s.replace(" ('inflate',(0.255,-0.01,1.425),0.075,0.010),"," ('inflate',(0.255,-0.01,1.42),0.085,0.010),\n ('inflate',(0.30,-0.03,1.38),0.05,0.006),")
open(E+'params_b95.py','w').write(s)
