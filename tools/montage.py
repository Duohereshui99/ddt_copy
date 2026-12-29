# python3 -I tools/montage.py out.png cols width img...
import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(p).convert('RGB') for p in sys.argv[4:]]
ims=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in ims]; h=max(i.height for i in ims); rows=-(-len(ims)//cols)
m=Image.new('RGB',(w*cols,h*rows),'#222')
for k,i in enumerate(ims): m.paste(i,((k%cols)*w,(k//cols)*h))
m.save(out)
