E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b96.py').read()
# neck: lower traps slightly, show neck
s=s.replace("(0.12,0.015,1.475, 0.08,0.08,0.05, 0.012)","(0.13,0.02,1.465, 0.08,0.08,0.05, 0.008)")
s+="\nSMOOTH=[(1.575,1.85,0.12)]  # (zmin,zmax,|x|max): head region\n"
open(E+'params_b97.py','w').write(s)
