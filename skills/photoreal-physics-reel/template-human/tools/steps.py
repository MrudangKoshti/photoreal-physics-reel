# footsteps from the baked shoes: a step sounds when a heel comes down onto the road
import json, numpy as np, wave
from scipy.signal import butter, sosfilt
H=json.loads(open('assets/human.js').read()[13:]); b=open('assets/human.bin','rb').read(); nv,F,hz=H['nv'],H['frames'],H['hz']
v=np.frombuffer(b,'<i2',F*nv*3,H['off'][1]).reshape(F,nv,3)
x=v[...,0]/200.; y=v[...,1]/150.; SR=48000; END=9.2; hit=[]
for s in (1,-1):
    m=np.where((y.min(0)<1.6)&(np.sign(x.mean(0))==s))[0]; z=v[...,2][:,m]/200.; m=m[(z-z.mean(1,keepdims=True)).mean(0)<-8]; h=y[:,m].min(1); d=h<1.2
    q=[(i/hz,s) for i in range(1,F) if d[i] and not d[i-1]]; hit+=[a for j,a in enumerate(q) if j==0 or a[0]-q[j-1][0]>.6]
hit.sort(); k=[hit[0]]
for h in hit[1:]:
    if h[0]-k[-1][0]>.3: k.append(h)
print([round(t,2) for t,_ in k])
r=np.random.default_rng(3); n=int(END*SR); o=np.zeros((n,2)); bp=lambda a,l,h:sosfilt(butter(2,[l,h],'band',fs=SR,output='sos'),a)
amb=np.stack([bp(r.normal(size=n),60,900)*.010+bp(r.normal(size=n),900,5000)*.0022 for _ in (0,1)],1); o+=amb*(1+.3*np.sin(np.arange(n)/SR*.9))[:,None]
gain=lambda t:1.0 if t<2.1 else .5 if t<5 else .42 if t<7.2 else .55
for t,s in k:
    for dt,g,lo,hi,dec in [(0,.5,70,420,.035),(.005,.30,900,4200,.022),(.11,.14,1200,6000,.05)]:
        i=int((t+dt)*SR); L=int(.25*SR)
        if i+L>=n: continue
        e=np.exp(-np.arange(L)/SR/dec)*np.minimum(1,np.arange(L)/SR/.002); a=bp(r.normal(size=L),lo,hi); a=a/np.abs(a).max()*e*g*gain(t)*r.uniform(.85,1.1); o[i:i+L]+=np.stack([a*(1+.12*s),a*(1-.12*s)],1)
o*=np.minimum(1,np.minimum(np.arange(n)/SR/.2,(END-np.arange(n)/SR)/.3))[:,None]; print('peak',np.abs(o).max())
w=wave.open('assets/steps.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(o,-1,1)*32000).astype('<i2').tobytes()); w.close()
