E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b87.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# knee: smaller VMO, a raised patella block, no ring pinch at the knee
R("(0.11,-0.055,0.56, 0.05,0.055,0.075, 0.005)","(0.112,-0.055,0.555, 0.04,0.05,0.06, 0.003)")
R("(0.13,-0.065,0.525, 0.055,0.05,0.075, 0.006)","(0.142,-0.072,0.49, 0.035,0.03,0.04, 0.007)")
R("(0.14,-0.01,0.54,0.072,0.082,[1.0,1.02,1.02,1.0,1.0,1,1,1,1.02,1.04])","(0.14,-0.01,0.54,0.072,0.082,[1.02,1.03,1.02,1.0,1.0,1,1,1,1.02,1.02])")
# head: wider cranium, chin underside
old=s[s.index(' neckhead=['):s.index(' crown=')]
new=old.replace("(1.69,0.091,0.101,0.106,0.016)","(1.69,0.096,0.101,0.106,0.016)").replace("(1.745,0.09,0.093,0.103,0.018)","(1.745,0.094,0.093,0.103,0.018)").replace("(1.533,0.052,0.044,0.06,0.032,","(1.533,0.05,0.04,0.06,0.034,")
assert new!=old; s=s.replace(old,new)
open(E+'params_b88.py','w').write(s)
