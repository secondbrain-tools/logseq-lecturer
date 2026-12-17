#!/usr/bin/env python3
"""M0-04 real-byte converters on an accepted private snapshot, never graph writes."""
from __future__ import annotations
import hashlib
import html
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import xml.etree.ElementTree as ET
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
def sha(data):return hashlib.sha256(data).hexdigest()


def run(args,*,env=None,timeout=25):
    process=subprocess.Popen(args,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,start_new_session=True)
    try:
        stdout,stderr=process.communicate(timeout=timeout)
        if process.returncode:raise RuntimeError(f'Converter failed ({process.returncode}): {stdout.decode(errors="replace")[-1000:]} {stderr.decode(errors="replace")[-1000:]}')
        return stdout.decode(errors='replace')
    finally:
        try:os.killpg(process.pid,signal.SIGTERM)
        except ProcessLookupError:pass
        try:process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            try:os.killpg(process.pid,signal.SIGKILL)
            except ProcessLookupError:pass
            process.wait(timeout=3)


def drawio(source,target,profile):
    binary=ROOT/'.cache/drawio-proof/squashfs-root/drawio'
    assert binary.is_file(),'Prepare the pinned official Draw.io release first'
    profile.mkdir(parents=True,exist_ok=True)
    env={**os.environ,'HOME':str(profile),'XDG_CONFIG_HOME':str(profile/'config'),'XDG_CACHE_HOME':str(profile/'cache')}
    output=run([str(binary),'--no-sandbox','--disable-gpu','--export','--format','svg','--output',str(target),str(source),'--user-data-dir='+str(profile/'electron')],env=env)
    assert target.is_file() and ET.parse(target).getroot().tag.endswith('svg'),'No real Draw.io SVG output'
    return output


def main():
    manifest_path=Path(sys.argv[1]).resolve();snapshot=json.loads(manifest_path.read_text());base=manifest_path.parent
    derivatives={}
    tools={'pillow':Image.__version__,'ffmpeg':run(['ffmpeg','-version']).splitlines()[0],
       'drawio':json.loads((ROOT/'tests/verification-inputs/M0-04/drawio-release.json').read_text())}
    for item in snapshot['assets']:
        source=base/item['snapshotFile'];data=source.read_bytes();assert sha(data)==item['sha256']
        settings={'pipeline':'m004-real-converters-v1','implementation':sha(Path(__file__).read_bytes()),'tools':tools,'kind':item['kind'],'posterFrame':0,'thumbnail':[64,64]}
        key=sha(json.dumps([item['sha256'],settings],sort_keys=True).encode())
        output=base/'derivatives'/key;output.mkdir(parents=True,exist_ok=True)
        target=output/('diagram.svg' if item['kind']=='drawio' else 'thumbnail.png' if item['kind']=='png' else 'poster.png')
        cached=output/'derivative.json'
        if cached.exists():
            metadata=json.loads(cached.read_text());assert sha(target.read_bytes())==metadata['sha256'],'CACHE_INTEGRITY_ERROR'
        elif item['kind']=='png':
            with Image.open(source) as image:image.convert('RGBA').resize((64,64)).save(target)
        elif item['kind']=='mp4':
            run(['ffmpeg','-y','-loglevel','error','-i',str(source),'-frames:v','1',str(target)])
            with Image.open(target) as image:assert image.width>0 and image.height>0
        elif item['kind']=='drawio':drawio(source,target,output/'drawio-profile')
        else:raise AssertionError('Unsupported fixture kind')
        derivatives[item['id']]={'key':key,'settings':settings,'path':str(target.relative_to(base)),'sha256':sha(target.read_bytes()),'bytes':target.stat().st_size}
        cached.write_text(json.dumps({'sha256':sha(target.read_bytes()),'bytes':target.stat().st_size})+'\n')
    body='<!doctype html><html lang="en"><meta charset="utf-8"><title>Native snapshot export</title><style>body{font:16px sans-serif;max-width:900px;margin:2rem auto}img,video{max-width:300px;max-height:180px}section{padding:1rem;border:1px solid #ddd;margin:1rem 0}</style><h1>'+html.escape(snapshot['title'])+'</h1>'
    for item in snapshot['assets']:
        derived=derivatives[item['id']]
        body+='<section><h2>'+html.escape(item['id'])+'</h2>'
        body+=('<video controls src="'+html.escape(item['snapshotFile'])+'" poster="'+derived['path']+'"></video>' if item['kind']=='mp4' else '<img alt="'+html.escape(item['id'])+'" src="'+derived['path']+'">')
        body+='</section>'
    body+='</html>';target=base/'index.html';target.write_text(body)
    result={'derivatives':derivatives,'html':{'path':'index.html','sha256':sha(target.read_bytes())},'tools':tools,'converterHarnessSha256':sha(Path(__file__).read_bytes())}
    (base/'export.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'outputs':len(derivatives),'html':str(target)}))

if __name__=='__main__':main()
