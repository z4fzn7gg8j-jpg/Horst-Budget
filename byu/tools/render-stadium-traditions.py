"""Rock the room without jingles. Build from licensed drum, clap and crowd recordings.
See assets/pressbox/CREDITS.md. No live weapons, match broadcast, or BYU samples.
"""
import argparse
import array
import base64
import hashlib
import json
import math
import subprocess
from pathlib import Path

import importlib.util
spec=importlib.util.spec_from_file_location('sound_edits',Path(__file__).with_name('render-stadium-effects.py'))
edits=importlib.util.module_from_spec(spec)
spec.loader.exec_module(edits)

RATE=44100
OUT=Path(__file__).resolve().parents[1]/'assets'/'pressbox'
BEATS=[.40,1.20,2.55,3.35,4.10,4.80,5.45,6.05,6.60,7.10,7.55,7.95,8.30,8.60,9.20]


def overlay(target,src,at,gain,pad=.036):
    offset=round(at*RATE)*2
    for i,x in enumerate(src[:max(0,len(target)-offset)]):
        t=i//2/RATE
        f=min(1.,t/.006,max(0.,(len(src)/2/RATE-t)/pad))
        target[offset+i]+=x*f*gain


def write(stem, buffer, title):
    peak=max(abs(x) for x in buffer)
    gain=.76/max(peak,.001)
    for i,x in enumerate(buffer):
        buffer[i]=x*gain
    path=OUT/(stem+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','2',
        '-i','pipe:0','-c:a','libmp3lame','-q:a','3','-metadata',
        'comment=See Horst Family Stadium credits; edited recording; CC BY-SA 3.0',
        str(path)],input=buffer.tobytes(),check=True)
    data=path.read_bytes()
    return {'id':'custom'+hashlib.sha256(data).hexdigest()[:12],
        'name':title+'.mp3','type':'audio/mpeg','size':len(data),'data':base64.b64encode(data).decode()}


def empty(t):
    return array.array('f',[0.])*(round(t*RATE)*2)


def scaled(src, factor):
    return array.array('f',(x*factor for x in src))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for n in ('bass','snare','applause','crowd'):
        parser.add_argument(n,type=Path)
    a=parser.parse_args()
    bass=edits.decode(a.bass,.253,.44,'highpass=f=38,lowpass=f=1000')
    snare=edits.decode(a.snare,.441,.235,'highpass=f=195,lowpass=f=4700')
    clap=edits.decode(a.applause,1.12,.19,'highpass=f=380,lowpass=f=4700')
    low=edits.decode(a.bass,.253,.60,'asetrate=40000,highpass=f=33,lowpass=f=470')
    y=empty(10.45)
    for i,beat in enumerate(BEATS):
        lead=i<2 or i==len(BEATS)-1
        overlay(y,bass,beat,1.12 if lead else .59+(i%3)*.061)
        if not lead:
            overlay(y,snare,beat+.006,.36)
            overlay(y,clap,beat+.024,.49)
    write('y-clap',y,'Y-Clap · Drum and Claps')
    celebration=empty(3.60)
    # A stylized stadium boom is a studio percussion mix, not a cannon sample.
    overlay(celebration,low,.045,1.25,.14)
    overlay(celebration,low,.155,.31,.20)
    overlay(celebration,snare,.04,.16)
    roar=edits.decode(a.crowd,58.75,3.17,'highpass=f=170,lowpass=f=5200,afade=t=in:d=0.24,afade=t=out:st=2.24:d=0.83')
    overlay(celebration,roar,.27,.58)
    item=write('scoring-boom',celebration,'Scoring · Stadium Boom and Crowd')
    third=edits.render(a.crowd,a.applause,('third-down-roar','Third Down · ROC-Inspired Roar',2.85,188.75,.34,.74,0,()),136)
    pack_path=OUT/'stadium-celebration-sound-pack.json'
    pack=json.loads(pack_path.read_text())
    names={item['name'],third['name']}
    pack['items']=[x for x in pack['items'] if x['name'] not in names]+[item,third]
    pack_path.write_text(json.dumps(pack,separators=(',',':'))+'\n')
