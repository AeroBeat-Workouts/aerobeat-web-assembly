E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b59.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(0.72,-0.035,1.345, 0.032,0.025,0.025, 0.006)","(0.72,-0.03,1.348, 0.04,0.03,0.03, 0.003)")
# head: narrower lower head + chin point
old=s[s.index(' neckhead=['):s.index(' crown=')]
new=old.replace("(1.585,0.064,0.092,0.08,0.012,[1,0.8,0.74,0.9,1,1,1,1,1])","(1.585,0.058,0.092,0.08,0.012,[1.05,0.8,0.7,0.85,1,1,1,1,1])").replace("(1.625,0.077,0.102,0.095,0.013,[1,0.88,0.86,0.95,1,1,1,1,1])","(1.625,0.072,0.102,0.095,0.013,[1,0.88,0.84,0.93,1,1,1,1,1])")
assert new!=old; s=s.replace(old,new)
R("ear=dict(ring=4,","ear=dict(ring=5,")
open(E+'params_b60.py','w').write(s)
