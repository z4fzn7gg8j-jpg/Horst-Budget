"""Build the non-musical celebration pack from documented field recordings.

Run with two local downloads: stadium recording (Torsten Nilsson) and
clapping (starlite). Source URLs and licenses are in assets/pressbox/CREDITS.md.
Requires Python 3 and ffmpeg; no network access at runtime.
"""
import argparse
import array
import base64
import hashlib
import json
import math
import random
import subprocess
from pathlib import Path

RATE=44100
OUT=Path(__file__).resolve().parents[1]/'assets'/'pressbox'

# name, label, seconds, crowd start, crowd fade in, crowd fade out, clap amount, hits
SCENES=(
    ('end-zone-roar','Touchdown · End Zone Roar',3.85,58.74,.20,.82,0,((0,.48,.12),)),
    ('crowd-turn','Turnover · Crowd Turn',2.10,130.69,.11,.55,0,((0,.21,.068),)),
    ('pads-hit','Sack · Pads Hit',1.05,213.55,.16,.46,0,((0,.83,.088),(.10,.23,.070))),
    ('uprights-cheer','Field Goal · Uprights Cheer',2.42,49.55,.30,.63,.38,()),
    ('victory-roar','Victory · Stands Erupt',5.30,59.50,.38,1.35,.34,()),
    ('short-yardage-stop','Fourth-Down Stop · Stands Surge',2.60,75.70,.095,.75,0,((0,.53,.10),)),
)


def decode(path, start, duration, filters):
    raw=subprocess.check_output(['ffmpeg','-v','error','-ss',str(start),'-i',str(path),
        '-t',str(duration),'-vn','-af',filters,'-ar',str(RATE),'-ac','2','-f','f32le','pipe:1'])
    floats=array.array('f')
    floats.frombytes(raw)
    need=round(duration*RATE)*2
    if len(floats) < need-RATE//5:
        raise ValueError('Missing source audio in requested range')
    floats.extend([0.] * max(0,need-len(floats)))
    return floats[:need]


def render(crowd_path, clap_path, scene, seed):
    stem, label, length, offset, attack, release, applause, hits=scene
    crowd=decode(crowd_path,offset,length,'highpass=f=160,lowpass=f=5400')
    clap=decode(clap_path,.18,length,'highpass=f=270,lowpass=f=4000') if applause else ()
    rng=random.Random(seed)
    mix=array.array('f')
    lows=[0.,0.,0.]
    for i in range(len(crowd)//2):
        t=i/RATE
        envelope=min(1.,t/attack,max(0.,(length-t)/release))
        n=rng.uniform(-1.,1.)
        for j,alpha in enumerate((.018,.048,.27)):
            lows[j]+=(n-lows[j])*alpha
        contact=0.
        for at,gain,decay in hits:
            dt=t-at
            if 0 < dt < .6:
                # Compound low thud and cloth crack with no tone generator.
                fast=min(1.,dt/.004)*math.exp(-dt/decay)
                contact+=gain*fast*(2.4*lows[0]+.86*(lows[1]-lows[0])+
                    .59*(lows[2]-lows[1])*math.exp(-dt/.045))
        bed_gain=.39 if stem=='pads-hit' else 1.18
        applause_gate=min(1.,max(0.,(t-.16)*3))*envelope
        for channel in (0,1):
            # Match center impact to the field recording while retaining stereo width.
            bed=bed_gain*envelope*crowd[2*i+channel]
            hands=applause*applause_gate*clap[2*i+channel] if clap else 0.
            mix.append(math.tanh(1.8*(bed+hands+contact)))
    peak=max(abs(x) for x in mix)
    gain=min(2.4,(.79 if stem=='pads-hit' else .72)/peak)
    for i,x in enumerate(mix):
        t=i//2/RATE
        mix[i]=x*gain*min(1.,t/.008,max(0.,length-t)/.026)
    target=OUT/(stem+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2',
        '-i','pipe:0','-c:a','libmp3lame','-q:a','3',str(target)],
        input=mix.tobytes(),check=True)
    content=target.read_bytes()
    return {'id':'custom'+hashlib.sha256(content).hexdigest()[:12],
        'name':label+'.mp3','type':'audio/mpeg','size':len(content),
        'data':base64.b64encode(content).decode()}


if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('crowd',type=Path)
    args.add_argument('applause',type=Path)
    options=args.parse_args()
    items=[render(options.crowd,options.applause,scene,120+i) for i,scene in enumerate(SCENES)]
    (OUT/'stadium-celebration-sound-pack.json').write_text(
        json.dumps({'format':'horst-byu-media-pack-v1','items':items},separators=(',',':'))+'\n')
