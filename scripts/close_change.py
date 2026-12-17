"""Close only after evidence/companion reconciliation; never sync twice."""
import pathlib,re,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
if len(sys.argv)!=2 or not re.fullmatch('[a-z0-9][a-z0-9-]*',sys.argv[1]):raise SystemExit('Usage: npm run openspec:close -- CHANGE')
name=sys.argv[1]
subprocess.run([sys.executable,'openspec/schemas/ddd+arc42+user-doc/helpers/closure.py','--root','.', 'check','--change',name],cwd=root,check=True)
subprocess.run(['npx','--no-install','openspec','archive',name,'--skip-specs','--yes'],cwd=root,check=True)
