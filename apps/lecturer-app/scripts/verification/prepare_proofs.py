#!/usr/bin/env python3
"""Prepare private, pinned feasibility tools; never touch personal graphs/profiles."""
import hashlib,json,os,platform,shutil,subprocess,tarfile,urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
os.environ.setdefault('UV_CACHE_DIR',str(ROOT/'.cache/uv-proofs'))
def run(*args,**kwargs):subprocess.run(args,check=True,timeout=300,**kwargs)
def main():
    assert platform.system()=='Linux' and platform.machine()=='x86_64','Qualified tools require Linux x64'
    for command in ['uv','ffmpeg','pdftoppm','pdftotext','node','npm']:
        assert shutil.which(command),f'Missing required development tool: {command}'
    venv=ROOT/'.cache/migration-proof-venv'
    if not (venv/'bin/python').exists():run('uv','venv','--python','3.13.7',str(venv))
    run('uv','pip','install','--python',str(venv/'bin/python'),'typst==0.15.0','pillow==11.3.0','pypdf==6.1.3','pyyaml==6.0.1','jinja2==3.1.4','markupsafe==3.0.4')
    release=json.loads((ROOT/'tests/verification-inputs/M0-04/drawio-release.json').read_text())
    base=ROOT/'.cache/drawio-proof';base.mkdir(parents=True,exist_ok=True);image=base/'drawio.AppImage'
    if not image.exists():
        temporary=image.with_suffix('.download')
        with urllib.request.urlopen(release['url'],timeout=180) as response,temporary.open('wb') as output:shutil.copyfileobj(response,output)
        assert hashlib.sha256(temporary.read_bytes()).hexdigest()==release['sha256'],'Draw.io checksum mismatch'
        temporary.replace(image)
    assert hashlib.sha256(image.read_bytes()).hexdigest()==release['sha256'],'Draw.io checksum mismatch'
    image.chmod(0o755)
    if not (base/'squashfs-root/drawio').exists():run(str(image),'--appimage-extract',cwd=base,stdout=subprocess.DEVNULL)
    # Restore only hash-verified package bytes from the archived supplementary inputs.
    report=json.loads((ROOT/'tests/verification-inputs/M0-05/template-regressions.json').read_text())['supplementaryInputs']
    archive=ROOT/report['archive'];assert hashlib.sha256(archive.read_bytes()).hexdigest()==report['sha256']
    with tarfile.open(archive) as saved:
        for member in saved.getmembers():
            if not member.isfile() or not member.name.startswith('packages/'):continue
            relative=Path(member.name).relative_to('packages');assert '..' not in relative.parts
            data=saved.extractfile(member).read();assert hashlib.sha256(data).hexdigest()==report['hashes'][member.name]
            target=ROOT/'.cache/migration-proof-packages'/relative;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
    run('npm','ci',cwd=ROOT/'tests/e2e')
    run('npx','playwright','install','chromium',cwd=ROOT/'tests/e2e',env={**os.environ,'PLAYWRIGHT_BROWSERS_PATH':str(ROOT/'.cache/playwright-browsers')})
    print('Private feasibility tools prepared; run npm run test:feasibility in tests/e2e.')
if __name__=='__main__':main()
