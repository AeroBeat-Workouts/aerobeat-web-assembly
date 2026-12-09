E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b42.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("steps=[(0.006,-0.012,-0.008,0.021),(0.018,-0.012,-0.006,0.019),(0.02,-0.006,-0.004,0.017),(0.014,-0.002,-0.002,0.014)]",
  "steps=[(0.008,-0.012,-0.008,0.021),(0.02,-0.011,-0.005,0.019),(0.022,-0.004,-0.003,0.017),(0.014,0.0,-0.002,0.014)]")
open(E+'params_b43.py','w').write(s)
