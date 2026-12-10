# shoulder silhouette width at reference row y=380 (1536px) from the front mask, model vs reference
import sys
from PIL import Image
d=sys.argv[1]; E='design/ghosts/evidence/opus-single-agent-002/'
r=Image.open(E+'ref/front_mask.png').convert('L').resize((768,768)).load(); m=Image.open(d+'/front_mask.png').convert('L').load()
y=190; a=[x for x in range(768) if r[x,y]>128]; b=[x for x in range(768) if m[x,y]>128]
print('shoulder width @ref row380: ref %.3f m  model %.3f m'%((a[-1]-a[0])*2*0.00133,(b[-1]-b[0])*2*0.00133))
