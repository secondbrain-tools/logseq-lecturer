#!/usr/bin/env python3
"""Compile real baseline templates with the exact candidate compiler, in copies."""
from datetime import datetime,timezone
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import typst
from jinja2 import Environment,StrictUndefined
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[2]
WORK=ROOT/'output/migration-proofs/m005/templates'
sha=lambda data:hashlib.sha256(data).hexdigest()

def main():
    packages=ROOT/'.cache/migration-proof-packages'
    members={}
    for name,version in [('wrap-it','0.1.0'),('m-jaxon','0.1.2'),('jogs','0.2.4')]:
        source=Path.home()/'.cache/typst/packages/preview'/name/version
        target=packages/'preview'/name/version
        if not target.exists():shutil.copytree(source,target)
        for f in target.rglob('*'):
            if f.is_file():members['packages/'+f.relative_to(packages).as_posix()]=f.read_bytes()
    report={}
    for name in ['standard-vscode','standard','hs-esslingen','zukunftsspender']:
        source=ROOT/'template-modules/templates'/name;dest=WORK/name
        if dest.exists():shutil.rmtree(dest)
        shutil.copytree(source,dest,ignore=shutil.ignore_patterns('.git','node_modules','output','__pycache__'))
        for f in dest.rglob('*'):
            if f.is_file():members['templates/'+name+'/'+f.relative_to(dest).as_posix()]=f.read_bytes()
        body='= TEMPLATE-PROBE\n\nText and $a^2+b^2=c^2$ preserve content.\n\n#figure(image("probe.png",width:12mm),caption:[PROBE-FIGURE])\n\n#raw("PROBE-CODE: value = 7",block:true,lang:"python")\n\n#table(columns:2,[Header A],[Header B],[CELL-A],[CELL-B])\n'
        if name=='standard-vscode':body+='\n#semantic_block_template([PROBE-CARD Nested View content.],view:"card",target:"document")\n'
        body+='\n#pagebreak()\nPROBE-SECOND-PAGE\n'
        raw_template=(dest/'presentation.typ').read_text();old=raw_template;patch=None
        if name=='zukunftsspender':
            raw_template=raw_template.replace('header: locate(\n        loc => if [#loc.page()] == [1] {','header: context {\n        if here().page() == 1 {').replace('      ),\n  numbering:', '      },\n  numbering:')
            assert raw_template!=old
        if name in ('standard','zukunftsspender'):
            raw_template=raw_template.replace('#show: rest => columns(2, rest)','#// Document regions are composed by the Lecturer; no global columns wrapper.').replace('#//','//')
        if raw_template!=old:
            import difflib
            patch=''.join(difflib.unified_diff(old.splitlines(True),raw_template.splitlines(True),fromfile='a/template-modules/templates/zukunftsspender/presentation.typ',tofile='b/template-modules/templates/zukunftsspender/presentation.typ'))
            patch=patch.replace('/zukunftsspender/', '/'+name+'/')
        text=Environment(undefined=StrictUndefined).from_string(raw_template).render(author='Fixture Author',title='Template regression',subtitle='Typst 0.15.0',doc_language='en',content=body,title_section='')
        text=re.sub(r'(?s)//<<content_placeholder_start>>.*?//<<content_placeholder_end>>',lambda _:body,text)
        (dest/'probe.typ').write_text(text);shutil.copyfile(ROOT/'output/migration-proofs/m005/image.png',dest/'probe.png')
        try:
            typst.compile(str(dest/'probe.typ'),output=str(dest/'probe.pdf'),package_path=str(packages),package_cache_path=str(packages),timestamp=datetime.fromtimestamp(0,timezone.utc),font_paths=[str(ROOT/'app/fonts')])
            reader=PdfReader(dest/'probe.pdf');visible=' '.join(subprocess.check_output(['pdftotext','-layout',str(dest/'probe.pdf'),'-'],text=True).split())
            assert len(reader.pages)>=2
            for token in ['TEMPLATE-PROBE','PROBE-FIGURE','PROBE-CODE','CELL-A','CELL-B','PROBE-SECOND-PAGE']:
                assert token in visible,(name,token)
            report[name]={'status':'PASS','pages':len(reader.pages),'sourceSha256':sha((source/'presentation.typ').read_bytes()),'pdfSha256':sha((dest/'probe.pdf').read_bytes()),'path':str((dest/'probe.pdf').relative_to(ROOT)), 'candidatePatch':patch}
        except Exception as error:
            report[name]={'status':'FAIL','error':str(error),'sourceSha256':sha((source/'presentation.typ').read_bytes())}
    out=ROOT/'tests/verification-inputs/M0-05';out.mkdir(parents=True,exist_ok=True)
    archive=out/'template-inputs.tar.gz'
    buffer=io.BytesIO()
    with tarfile.open(fileobj=buffer,mode='w') as saved:
        for name,data in sorted(members.items()):
            info=tarfile.TarInfo(name);info.mode=0o644;info.mtime=0;info.size=len(data);saved.addfile(info,io.BytesIO(data))
    import gzip
    archive.write_bytes(gzip.compress(buffer.getvalue(),mtime=0))
    result={'templates':report,'packageVersions':{'wrap-it':'0.1.0','m-jaxon':'0.1.2','jogs':'0.2.4'},'supplementaryInputs':{'archive':str(archive.relative_to(ROOT)),'sha256':sha(archive.read_bytes()),'files':len(members),'hashes':{k:sha(v) for k,v in members.items()}},'compiler':'Typst 0.15.0','proofHarnessSha256':sha(Path(__file__).read_bytes())}
    (out/'template-regressions.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(report,indent=2))
    assert all(v['status']=='PASS' for v in report.values()),'Required template regression failed; gate remains open'

if __name__=='__main__':main()
