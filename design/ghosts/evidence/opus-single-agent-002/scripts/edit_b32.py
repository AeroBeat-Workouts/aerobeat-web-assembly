E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b31.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
R("(1.215,0.188,0.148,0.11,0.0,","(1.215,0.188,0.16,0.11,0.0,")
R("(1.17,0.156,0.14,0.112,0.0,","(1.17,0.156,0.148,0.112,0.0,")
R("(0.10,-0.11,1.455, 0.09,0.05,0.016, 0.004, 12)","(0.10,-0.11,1.455, 0.09,0.05,0.016, 0.002, 12)")
R("(0.075,-0.13,1.40, 0.10,0.06,0.045, 0.008)","(0.075,-0.13,1.39, 0.11,0.06,0.07, 0.006)")
# fingers: more stagger
i=s.index(' fingers=['); j=s.index(' ear=dict(')
def fing(L,dy):
    a,b,c=0.42*L,0.36*L,0.22*L
    return f"[(0.006,{dy},0,0.85,0.6),({a:.4f},{dy},-0.001,0.98,0.95),({b:.4f},0,-0.002,0.95,0.92),({c:.4f},0,-0.002,0.65,0.65)]"
s=s[:i]+" fingers=[ # index, middle, ring, pinky: lengths 49/57/52/38 mm\n  "+",\n  ".join([fing(.049,-0.001),fing(.057,0),fing(.052,0.001),fing(.038,0.002)])+"],\n"+s[j:]
open(E+'params_b32.py','w').write(s)
