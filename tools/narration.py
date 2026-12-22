"""Split the joined ElevenLabs narration, time every script word from what is actually spoken, and embed the result in index.html.
Usage: narration.py <timeline.mp3> <words.json> [<id>.mp3 <id>_words.json]...   (later pairs add or replace the clip named by the file)
Fails if any voiceover differs from its on-screen script."""
import json,re,sys,pathlib
root=pathlib.Path(__file__).parent.parent
scripts=json.loads((root/'tools/scripts.json').read_text('utf8'))
# id, start in the joined file, seconds: printed by the loudness step
TABLE=[l.split() for l in """overview 0 22.83
block 23.83 22.35
crank 47.18 23.71
pistons 71.89 21.95
heads 94.84 19.31
valves 115.15 19.31
cams 135.46 22.35
timing 158.81 20.35
covers 180.16 19.87
ignition 201.03 19.47
intake 221.5 21.63
fuel 244.13 21.55
exhaust 266.68 21.31
flywheel 288.99 19.39
sump 309.38 20.35""".splitlines()]
SPOKEN={'120':'onehundredtwenty','800':'eighthundred'}
norm=lambda w:SPOKEN.get(re.sub(r'\W','',w),re.sub(r'\W','',w).lower())
def align(text,heard):
    """Match letter by letter, so 'crankpins' and 'crank pins' are the same speech."""
    chars=[(c,w['start'],w['end']) for w in heard for c in norm(w['text'])]
    said=''.join(c for c,_,_ in chars); want=''.join(map(norm,text.split()))
    if said!=want:
        i=next((k for k,(a,b) in enumerate(zip(said,want)) if a!=b),min(len(said),len(want)))
        raise SystemExit(f'MISMATCH script "...{want[max(0,i-20):i+20]}" spoken "...{said[max(0,i-20):i+20]}"')
    out,i=[],0
    for w in text.split():
        n=len(norm(w)); out.append([round(chars[i][1],2),round(chars[i+n-1][2],2)]); i+=n
    return out
FRAME=1152/44100
def frames(b):
    """Audio frames of an MPEG-1 layer III, 44.1 kHz file, without tags or the info frame."""
    i=10+sum((c&127)<<7*k for k,c in enumerate(b[9:5:-1])) if b[:3]==b'ID3' else 0; out=[]
    while i+4<=len(b) and b[i]==255 and b[i+1]&0xFE==0xFA:
        rate=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320][b[i+2]>>4]; assert b[i+2]>>2&3==0
        n=144000*rate//44100+(b[i+2]>>1&1); out.append(b[i:i+n]); i+=n
    return out if b'Info' not in out[0] and b'Xing' not in out[0] else out[1:]
load=lambda i:(frames(pathlib.Path(sys.argv[i]).read_bytes()),[w for w in json.loads(pathlib.Path(sys.argv[i+1]).read_text('utf8'))['words'] if w['type']=='word'])
redone={pathlib.Path(sys.argv[i]).stem:i for i in range(3,len(sys.argv),2)}; assert redone.keys()<=scripts.keys()
line,words=load(1); (root/'audio').mkdir(exist_ok=True); data={}
for id_,t0,dur in TABLE+[[i,0,0] for i in redone if i not in {r[0] for r in TABLE}]:
    t0,dur=float(t0),float(dur); k=round(t0/FRAME); t0=k*FRAME; clip=line[k:k+round(dur/FRAME)]
    heard=[{**w,'start':w['start']-t0,'end':w['end']-t0} for w in words if t0<=w['start']<t0+dur]
    if id_ in redone: clip,heard=load(redone[id_])
    mp3=b''.join(clip); dur=len(clip)*FRAME; assert mp3 and dur>10
    (root/f'audio/{id_}.mp3').write_bytes(mp3)
    t=align(scripts[id_],heard); assert all(a[0]<=b[0] for a,b in zip(t,t[1:])) and t[-1][1]<=dur+.1,id_
    data[id_]={'text':scripts[id_],'d':round(dur,2),'t':t}
    print(f'{id_:9} {len(t):3} words match')
cue=lambda i,w:data[i]['t'][scripts[i].split().index(w)][0]
data['overview']['cue']=cue('overview',"Let's"); data['flywheel']['cue']=cue('flywheel','starter'); data['filter']['cue']=cue('filter','valve')
page=root/'index.html'; html=page.read_text('utf8')
html,n=re.subn(r'(<script type="application/json" id="narration">).*?(</script>)',lambda m:m[1]+json.dumps(data,separators=(',',':'))+m[2],html,flags=re.S); assert n==1
page.write_text(html,'utf8',newline='\n')
