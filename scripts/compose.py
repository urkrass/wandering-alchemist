"""Render the original First Ferry chamber miniature, atmosphere beds and foley.
Requires numpy, scipy and ffmpeg. No sample libraries or recorded performances.
"""
import math, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,lfilter
out=Path(__file__).resolve().parents[1]/'game/sound'
out.mkdir(exist_ok=True)
rate=24000;rng=np.random.default_rng(512)
def t(n):return np.arange(int(n*rate))/rate
def sine(f,time):return np.sin(2*np.pi*f*time)
def env(time,a,r):return np.minimum(1,time/a)*np.minimum(1,np.maximum(0,(time[-1]-time)/r))
def filt(a,lo,hi):return sosfilt(butter(2,(lo,hi),fs=rate,btype='bandpass',output='sos'),a)
def file(name,a,level=.84):
    a=np.nan_to_num(a);a*=level/max(.001,np.max(np.abs(a)))
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac',str(1 if a.ndim==1 else 2),'-i','-','-c:a','libvorbis','-q:a','3',str(out/(name+'.ogg'))],input=a.astype('<f4').tobytes(),check=True)
def note(midi,dur,voice):
    f=440*2**((midi-69)/12);u=t(dur)
    if voice=='plucked':
        # Fractional-delay string, coloured by two soundboard resonances.
        n=max(3,int(round(rate/f-.5)));drive=np.zeros(len(u));drive[:n]=rng.normal(0,.85,n)
        den=np.zeros(n+2);den[0]=1;den[n]=-.496;den[n+1]=-.496
        a=lfilter([1],den,drive);a=.60*a+.22*filt(a,260,480)+.18*filt(a,670,1320)
        return a*env(u,.005,.24)*np.exp(-u*1.5)
    if voice=='flute':
        ph=2*np.pi*f*u+.06*sine(4.8,u)*np.minimum(1,u*2)
        return (np.sin(ph)+.11*np.sin(2*ph)+.08*np.sin(3*ph)+.018*filt(rng.normal(size=len(u)),450,2900))*env(u,.12,.18)*(.95+.05*sine(3.8,u))
    if voice=='bow':
        ph=2*np.pi*f*u+.025*sine(4.6,u)
        return sum(np.sin(k*ph)*(.52**(k-1))/np.sqrt(k) for k in range(1,7))*env(u,.28,.31)
    return sum(sine(f*mul,u)*vol*np.exp(-u*decay) for mul,vol,decay in [(1,1,1.3),(2.71,.28,2.5),(4.12,.11,3)])*env(u,.008,.12)
def put(buf,at,signal,amp=1,pan=0):
    i=int(at*rate);end=min(len(buf),i+len(signal))
    if end>i:buf[i:end]+=signal[:end-i,None]*amp*np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)])
beat=.52
chords=[[50,57,62,65],[46,53,58,62],[53,60,65,69],[48,55,60,64],[50,57,62,65],[43,50,55,58],[45,52,57,61],[50,57,62,65]]
mel=[[69,72,74],[77,74],[72,69,67],[67,64],[65,69,72],[70,67],[69,67,64],[62]]
def score(name,kind):
    bars=16 if kind!='end' else 8
    sec=bars*3*beat; buf=np.zeros((int((sec+2)*rate),2))
    for b in range(bars):
        ch=chords[b%8];at=b*3*beat
        put(buf,at,note(ch[0]-12,1.65,'bow'),.12,-.12)
        arp=([0,1,2,1,3,2] if b%2==0 else [0,2,1,3,2,1])
        for j,k in enumerate(arp):
            put(buf,at+j*.5*beat,note(ch[k]+(12 if kind=='workshop' else 0),1.04,'plucked'),.38 if j==0 else .25,-.32)
        if b>0 or kind=='end':
            ns=mel[b%8];duration=beat*3/len(ns)
            for k,n in enumerate(ns):
                put(buf,at+.035+k*duration,note(n+(0 if b<8 else 2 if b%8==6 else 0),duration*1.02,'chime' if kind=='workshop' else 'flute'),.105 if kind=='workshop' else .13,.27)
        if kind=='end':
            put(buf,at+beat,note(ch[2]+12,1.3,'chime'),.13,.45)
    for delay,vol in [(.063,.16),(.141,.12),(.237,.075)]:
        n=int(delay*rate);buf[n:]+=vol*buf[:-n,::-1]
    if kind!='end':
        n=int(sec*rate);tail=buf[n:];buf[:len(tail)]+=tail;buf=buf[:n]
    file(name,buf,.7)
score('square','square');score('atelier','workshop');score('homecoming','end')
for name in ('wind','river','birds','workshop','market'):
    sec=12;u=t(sec);a=np.zeros(len(u));noise=rng.normal(size=len(u))
    if name=='wind':a=filt(noise,90,780)*(.42+.18*sine(.16,u)+.09*sine(.38,u))
    if name=='river':a=filt(noise,190,2800)*(.55+.13*sine(.66,u))+.25*filt(noise,60,450)
    if name=='birds':
        for k in range(12):
            start=rng.uniform(.15,11);v=t(rng.uniform(.08,.35));f=rng.uniform(1400,2400)
            w=sine(f,v+.00035*sine(6.8,v))+ .22*sine(2*f,v);i=int(start*rate);a[i:i+len(v)]+=.25*w*env(v,.035,.065)
    if name in ('workshop','market'):
        a=.07*filt(noise,140,600)
        for k in range(7):
            v=t(.6);f=rng.choice([670,804,1102,1431]) if name=='workshop' else rng.choice([115,174,240]);i=int((.3+1.55*k)*rate)
            a[i:i+len(v)]+=.12*(sine(f,v)+.4*sine(f*2.72,v))*np.exp(-v*(13 if name=='market' else 4))*env(v,.004,.15)
    file(name,a*env(u,.15,.15),.6)
for name in ('stone','grass','wood','glass','pour','paper','grind','discovery','latch'):
    u=t(1.35 if name in ('discovery','pour') else .55);noise=rng.normal(size=len(u))
    if name in ('stone','grass','wood','latch'):
        a=filt(noise,180 if name=='grass' else 65,2400 if name=='grass' else 960)*np.exp(-u*(14 if name=='grass' else 31))
        if name!='grass':a+=.25*sine(150 if name=='stone' else 101,u)*np.exp(-u*37)
        if name=='latch':a+=.25*sine(483,u)*np.exp(-u*17)
    elif name=='glass':a=sum(v*sine(f,u)*np.exp(-u*d) for f,v,d in [(1190,.6,7),(1786,.48,9),(3217,.26,14)])
    elif name=='paper':a=filt(noise,1400,4900)*(.22+.3*sine(5,u)**2)*np.exp(-u*5)
    elif name=='grind':a=filt(noise,115,1450)*np.abs(sine(8,u))*(1-.6*u)
    elif name=='pour':
        a=.11*filt(noise,550,1850)*env(u,.16,.29)
        for k in range(22):
            v=t(.13);i=int(rng.uniform(.09,1.16)*rate);a[i:i+len(v)]+=.14*sine(rng.uniform(700,1330),v)*np.exp(-v*35)
    else:
        a=np.zeros_like(u)
        for i,m in enumerate([69,72,74]):v=note(m,.8,'chime');s=int(.18*i*rate);a[s:s+len(v)]+=.23*v
    file(name,a*env(u,.004,.045),.72)
