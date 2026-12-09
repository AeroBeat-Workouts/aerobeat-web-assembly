E='design/ghosts/evidence/opus-single-agent-002/scripts/'
s=open(E+'params_b46.py').read()
def R(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
# deltoid ball: distinct round cap above/outside arm line, groove between trap and deltoid
R("(0.25,-0.01,1.40, 0.065,0.09,0.06, 0.018)","(0.29,-0.005,1.41, 0.06,0.075,0.06, 0.024),\n (0.205,0.0,1.46, 0.03,0.08,0.03, -0.006)")
# neck: chin undercut and head back
old=s[s.index(' neckhead=['):s.index(' crown=')]
s=s.replace(old,""" neckhead=[(1.525,0.064,0.06,0.066,0.026),(1.545,0.05,0.046,0.052,0.03),
  (1.565,0.05,0.05,0.056,0.028,[1,0.7,0.62,0.85,1,1,1,1,1]),
  (1.585,0.064,0.092,0.08,0.012,[1,0.8,0.74,0.9,1,1,1,1,1]),
  (1.625,0.077,0.102,0.095,0.013,[1,0.88,0.86,0.95,1,1,1,1,1]),(1.675,0.083,0.103,0.104,0.016),(1.73,0.085,0.098,0.106,0.018),(1.775,0.08,0.084,0.094,0.018),(1.803,0.052,0.055,0.062,0.018)],
""")
R("crown=(1.814,0.014)","crown=(1.814,0.018)")
open(E+'params_b47.py','w').write(s)
