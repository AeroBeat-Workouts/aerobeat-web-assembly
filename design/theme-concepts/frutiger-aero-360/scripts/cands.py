import json, os
V="/home/derrick/aerobeat-pano/out/views/"
HZ={"N1":.59,"N2":.60,"N3":.62,"N4":.64,"W1":.63,"W2":.68,"W4":.69,"E1":.47,"E2":.51,"E3":.52,"E4":.55,"S1":.50,"S2":.63,"S4":.59}
C={"c1":["N1","W2","E1","S1"],"c2":["N3","W4","E3","S4"],"c3":["N2","W1","E2","S2"],"c4":["N4","W2","E4","S4"],"c5":["N1","W4","E3","S2"]}
os.makedirs("specs",exist_ok=True)
for c,vs in C.items():
  json.dump({"out":f"/home/derrick/aerobeat-pano/out/comp/{c}","hfov":104,"backdrop":"/home/derrick/aerobeat-pano/out/layout0.png",
    "views":{v[0]:{"file":f"{V}{v[0]}_s{v[1]}.png","horizon":HZ[v]} for v in vs}},open(f"specs/{c}.json","w"),indent=1)
