"""Verify an isolated source copy without previous environment/build directories."""
import pathlib,shutil,subprocess,tempfile,os
R=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='suite-clean-') as d:
 target=pathlib.Path(d)/'suite'
 shutil.copytree(R,target,ignore=shutil.ignore_patterns('.git','.cache','node_modules','.venv','build','dist','output','output_','__pycache__','*.egg-info'))
 # Plugin bundle is required by source checks and is deliberately rebuilt here.
 for cmd in [['npm','run','setup'],['npm','run','dev:plugin'],['npm','run','check'],['npm','run','migration:check']]:subprocess.run(cmd,cwd=target,check=True)
 print('Clean source copy setup/build/check passed:',target)
