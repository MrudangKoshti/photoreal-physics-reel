import sys,glob,os
from PIL import Image,ImageDraw
d,out=sys.argv[1],sys.argv[2];n=int(sys.argv[3]) if len(sys.argv)>3 else 7
f=sorted(glob.glob(d+"/frame-*.png"));w,h=270,480
for k in range(0,len(f),n*2):
    g=f[k:k+n*2];W=Image.new("RGB",(n*(w+4),(h+4)*((len(g)+n-1)//n)));q=ImageDraw.Draw(W)
    for i,p in enumerate(g):
        x,y=i%n*(w+4),i//n*(h+4);W.paste(Image.open(p).convert("RGB").resize((w,h),Image.LANCZOS),(x,y));q.text((x+6,y+4),os.path.basename(p)[6:-4],fill="yellow")
    W.save(f"{out}_{k//(n*2)}.jpg",quality=90)
