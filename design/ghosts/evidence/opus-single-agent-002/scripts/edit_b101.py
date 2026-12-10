E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b100.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# chin: remove shelf brush (makes the dark ledge); add a chin taper via neck ring narrowing; smooth neck region
R(" ('shelf',(0.0,-0.08,1.535),(0.05,-0.055,1.548),0.01,0.008,(0,0,1)),\n","")
R("SMOOTH=[(1.575,1.85,0.12,20)]","SMOOTH=[(1.575,1.85,0.12,20),(1.47,1.575,0.12,12)]")
# knees: drop the donut combo; one broad soft knee volume
R(" ('inflate',(0.14,-0.075,0.495),0.045,0.006),\n ('inflate',(0.19,-0.02,0.50),0.05,0.006),\n ('inflate',(0.11,-0.06,0.56),0.045,0.005),"," ('inflate',(0.135,-0.06,0.51),0.07,0.005),")
R("(0.14,-0.07,0.495, 0.045,0.035,0.05, 0.004)","(0.14,-0.07,0.495, 0.045,0.035,0.05, 0.002)")
open(E+'params_b101.py','w').write(s)
