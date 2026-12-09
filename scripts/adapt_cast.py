"""Build the compact game cast from Kay Lousberg's CC0 Adventurers glTF files.
The source mesh is preserved. Unused equipment, 70 unused clips, and their
buffers are removed. Run with Python 3 from anywhere; input is fetched from
the pinned upstream revision if it isn't in the supplied cache directory.
"""
import argparse,json,struct,urllib.request,io
from PIL import Image
import numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
REV='672074b73ba276876a19e8816ecdc5241817ab47'
BASE='https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/'+REV+'/addons/kaykit_character_pack_adventures/Characters/gltf/'
KEEP={'Idle','Walking_A','Walking_B','Running_A','Interact','Cheer','Use_Item'}
def pack_blob(doc,binary):
    data=json.dumps(doc,separators=(',',':')).encode();data+=b' '*(-len(data)%4);binary+=b'\0'*(-len(binary)%4)
    return struct.pack('<4sII',b'glTF',2,28+len(data)+len(binary))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(binary),b'BIN\0')+binary
def repaint(data,role):
    with Image.open(io.BytesIO(data)) as opened: im=opened.convert('RGBA')
    a=np.asarray(im).copy();rgb=a[:,:,:3].astype(float)
    r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
    light=(r*.25+g*.55+b*.2)
    def tint(mask,colour,mid):
        rgb[mask]=np.clip(np.asarray(colour)[None,:]*((light[mask,None]+22)/(mid+22)),0,255)
    green=(g>r*1.2)&(g>b*1.18)
    violet=(b>g*1.09)&(b>r*.93)
    if role in ('traveller','gardener'):
        tint(green,(54,82,77) if role=='traveller' else (120,117,72),90)
    if role=='perfumer':
        tint(violet,(113,83,75),75)
        hair=(np.max(rgb,axis=2)<91)&(np.max(rgb,axis=2)>22)&(r>=g)&(r-b<20)
        rgb[hair]=np.column_stack([116+.36*light[hair],111+.36*light[hair],100+.36*light[hair]])
    tint((r>g*1.37)&(b>g*1.3)&(r>90),(108,67,54),78)
    a[:,:,:3]=rgb.astype('uint8');stream=io.BytesIO()
    Image.fromarray(a).save(stream,format='PNG',optimize=True)
    return stream.getvalue()

def adapt(path,out):
    raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);binary=raw[n+28:]
    d['animations']=[a for a in d['animations'] if a['name'] in KEEP]
    # Retain all joint nodes to keep skin indices and animation channels intact.
    visible=[]
    for node in d['nodes']:
        if 'mesh' not in node:continue
        if 'skin' not in node and not node['name'].endswith('_Cape'):node.pop('mesh');continue
        visible.append(node['mesh'])
    def shrink(key,ids):
        ids=sorted(set(ids));table={old:i for i,old in enumerate(ids)};d[key]=[d[key][j] for j in ids];return table
    mi=shrink('meshes',visible)
    for nd in d['nodes']:
        if 'mesh' in nd:nd['mesh']=mi[nd['mesh']]
    acc=[]
    for m in d['meshes']:
        for p in m['primitives']:acc.extend(p['attributes'].values());acc.append(p['indices'])
    for s in d['skins']:acc.append(s['inverseBindMatrices'])
    for a in d['animations']:
        for s in a['samplers']:acc.extend([s['input'],s['output']])
    ac=shrink('accessors',acc)
    for m in d['meshes']:
        for p in m['primitives']:
            p['attributes']={k:ac[v] for k,v in p['attributes'].items()};p['indices']=ac[p['indices']]
    for s in d['skins']:s['inverseBindMatrices']=ac[s['inverseBindMatrices']]
    for a in d['animations']:
        for s in a['samplers']:s['input']=ac[s['input']];s['output']=ac[s['output']]
    owners=d['accessors']+d['images'];views=shrink('bufferViews',[a['bufferView'] for a in owners])
    for v in owners:v['bufferView']=views[v['bufferView']]
    cleaned=bytearray()
    for v in d['bufferViews']:
        off=v.get('byteOffset',0);chunk=binary[off:off+v['byteLength']]
        if any(d['bufferViews'][i['bufferView']] is v for i in d['images']):
            chunk=repaint(chunk,out.stem)
        v['byteOffset']=len(cleaned);v['byteLength']=len(chunk)
        cleaned+=chunk;cleaned+=b'\0'*(-len(cleaned)%4)
    d['buffers']=[{'byteLength':len(cleaned)}];out.write_bytes(pack_blob(d,cleaned))
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--cache',type=Path,default=Path('/tmp/wa-cast'));args=ap.parse_args();args.cache.mkdir(exist_ok=True,parents=True)
    out=ROOT/'game/cast';out.mkdir(exist_ok=True)
    for source,role in [('Rogue','traveller'),('Rogue','gardener'),('Mage','perfumer'),('Barbarian','ferryman')]:
        p=args.cache/(source+'.glb')
        if not p.exists():
            with urllib.request.urlopen(BASE+source+'.glb',timeout=45) as f:p.write_bytes(f.read())
        adapt(p,out/(role+'.glb'))
