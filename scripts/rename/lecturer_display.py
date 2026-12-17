#!/usr/bin/env python3
"""One-time rename of Publisher display text and product symbols to Lecturer.

Second pass after lecturer_rename.py (identities). It changes only product
meaning; the keep-list in design.md stays: GenerationPublisher, DirectPublisher,
app.artifacts.publisher, bibliographic ``publisher`` (``source_publisher``,
``['publisher','Publisher']``), the web-source seed and history. Usage: lecturer_display.py SCOPE [--apply]."""
import json,pathlib,re,subprocess,sys
R=pathlib.Path(__file__).resolve().parents[2]
# Never rewritten: history, evidence and bibliographic data.
EXCLUDE=re.compile(r'(^|/)(tests/verification-inputs/|dist/|node_modules/)|'
                   r'audit-publisher-properties\.py$|publisher-property-audit\.json$|-history\.md$|/(FIX|UPGRADE)-[^/]*$|'
                   r'/docs/(AUTHORING|EDITOR)-0\.\d+\.\d+\.md$|test-output-node\.txt$|'
                   r'app/qualifications/|lecturer-app/app/contracts/|/presentations/|tests/fixtures/|scripts/rename/|evidence/')
KEEP_LINE=re.compile(r"source_publisher|source\.publisher|\['publisher',|'publisher'|\"publisher\"|publisher:web-source|"
                     r"Generation[Pp]ublisher|Direct[Pp]ublisher|artifacts[./]publisher|test_generation_publisher|"
                     r"\"label\": \"Publisher\"")
PLUGIN=[
 # Specific phrases first; then the product word.
 (r'the Publisher export engine','the Lecturer app'),
 (r'publisher-theme/resources','lecturer-theme/resources'),
 (r'"\.publisher-owner\.json identifies','".lecturer-owner.json (or a .publisher-owner.json written before the rename) identifies'),
 (r'the future Publisher adapter','the Lecturer app'),
 (r'the Publisher adapter is connected','the Lecturer app reads them'),
 (r'selected Publisher app\b','selected app'),
 (r'the Publisher catalog','the Lecturer app catalog'),
 (r'\bassessPublisherOnlyNode\b','assessLecturerOnlyNode'),
 (r'\bpublisherOnlyNode\b','lecturerOnlyNode'),
 (r'\bnativePublisherOnly\b','nativeLecturerOnly'),
 (r'\bpublisherOnly\b','lecturerOnly'),
 (r'\bpublisherSuppressed\b','lecturerSuppressed'),
 (r'\bpublisherGraphs\b','lecturerGraphs'),
 (r'\bopenPublisher\b','openLecturer'),
 (r'not-publisher-only','not-lecturer-only'),
 (r'hide-empty-publisher','hide-empty-lecturer'),
 (r'publisher-(authoring|toolbar|open|inspect|diagnostics|visibility-migration)\b',r'lecturer-\1'),
 (r'\bpublisherFrame\b','lecturerFrame'),
 (r'__publisher(Perf|PagePerf)\b',r'__lecturer\1'),
 (r'\bpublisherPerfScroller\b','lecturerPerfScroller'),(r'data-publisher-perf-scroller','data-lecturer-perf-scroller'),
 (r'publisher-stale-build-','lecturer-stale-build-'),(r'\bpublisher\.test\b','lecturer.test'),
 (r'\bPublisher(Deck|Session|ContentFit)\b',r'Lecturer\1'),
 (r'template or publisher defaults','template or Lecturer defaults'),
 (r'(id="current-prefix">)lp\.<',r'\1ll.<'),
 (r'\bPublisher-only\b','Lecturer-only'),
 (r'\bNon-Publisher\b','Non-Lecturer'),
 (r'\bPublisher\b','Lecturer'),
 # Editor CSS and DOM prefixes (not persisted).
 (r'(?<![\w-])lp-','ll-'),
 (r'--lp-','--ll-'),
 (r'data-lp-','data-ll-'),
 (r'\bdataset\.lp([A-Z])',r'dataset.ll\1'),
 (r'\blpNode\b','llNode'),
 # Default tag prefix and the tags it names.
 (r"'lp\.'","'ll.'"),(r'"lp\."','"ll."'),(r'`lp\.','`ll.'),
 (r'(?<![\w.])lp\.([A-Z][A-Za-z]*)',r'll.\1'),
]
APP=[
 (r'\bPublisher(Deck|Session|ContentFit)\b',r'Lecturer\1'),
 (r'data-publisher-','data-lecturer-'),
 (r'\bdataset\.publisher([A-Z])',r'dataset.lecturer\1'),
 (r'publisher-(ready|slide-change|step-change|content-fit|session-config|availability|presentation|app-components|theme|preview|csl-|typst-version-|converter-|math-|bench-)',r'lecturer-\1'),
 (r'(["\'])publisher/base\.html',r'\1lecturer/base.html'),
 (r'\bPUBLISHER_RUNTIME_OWNER\b','LECTURER_RUNTIME_OWNER'),
 (r'\.publisher-(sessions|resource-cache)\b',r'.lecturer-\1'),
 (r'\b_publisher_keys\b','_selection_keys'),(r'\b_publisher_version\b','_app_version'),(r'\bshow_publisher\b','show_main_view'),
 (r'\bpublisher(Frame|MissingProbeMethod)\b',r'lecturer\1'),
 (r'publisher-(m105-|package-|extension-frozen-tests|readable-acceptance-|hierarchy-|live-revisions-|app-fixture-|templates\b|session\b)',r'lecturer-\1'),
 (r'(?<![\w.])lp\.([A-Z][A-Za-z]*)',r'll.\1'),
 (r'\bPublisher Group\b','Publication Group'),
 (r'Logseq-Publisher','Logseq-Lecturer'),
 (r'Publisher Suite','Logseq Lecturer'),
 (r'final publisher fallback','final Lecturer fallback'),
 (r'publisher immutable symlink','lecturer immutable symlink'),
 (r'Update Publisher,','Update the Lecturer plugin,'),
 (r'\bPublisher\b','Lecturer'),
]
ENV=[(r'\bPUBLISHER_(?!GRAPH_NOT_MIGRATED|IDENTITY\b)([A-Z0-9_]+)',r'LECTURER_\1')]
TEMPLATES=APP+[(r'\b[Tt]he publisher application\b','the Lecturer app'),(r'\b[Tt]he publisher(?= (runs|searches|falls back|link)\b)','the Lecturer app'),
 (r"the publisher's presentation server","the Lecturer app's presentation server"),(r'Runtime manifest for the publisher','Runtime manifest for the Lecturer app')]
PLUGIN_WORDS=r'(?:plugin|tags?|fields?|editor|panel|controls|menu|inspector|types?|node|property|properties|identity|commands|settings|extension|version)'
DOCS=[
 (r'Then open \*\*Publisher\*\* from the toolbar','Then open **Lecturer** from the toolbar'),
 (r'Publisher problem reports use','Problem reports in the Lecturer app use'),
 (r'Publisher upgrades can change','Lecturer app upgrades can change'),
 (r'Publication, Publisher opens','Publication, the Lecturer app opens'),
 (r'matching Publisher/plugin versions','matching Lecturer app and plugin versions'),
 (r'token in Publisher settings','token in the Lecturer app settings'),
 (r'Template or Publisher configuration','Template or Lecturer app configuration'),
 (r'and the Publisher version only','and the Lecturer app version only'),
 (r'The Publisher README','The Lecturer app README'),
 (r'\*\*Publisher\*\* plugin','**Lecturer** plugin'),
 (r'\*\*Publisher:','**Lecturer:'),(r'\bPublisher:',r'Lecturer:'),
 (r'\bPublisher(?=[- ]'+PLUGIN_WORDS+r'\b)','Lecturer'),
 (r'\bPublisher-(only|tag)\b',r'Lecturer-\1'),
 (r'\b[Tt]he Publisher (desktop application|desktop app|desktop|GUI|application)\b','the Lecturer app'),
 (r'\bPublisher (wheel|GUI|renderer)\b',r'Lecturer app \1'),
 (r'\bthe Publisher (renderer|wheel|catalog)\b',r'the Lecturer app \1'),
 (r'\b(If|if|When|when|with|by|in|In|and|not|without|Then open|open)( \**)Publisher(\**)(?! ?'+PLUGIN_WORDS+r'\b)',r'\1\2the Lecturer app\3'),
 (r'(^|(?<=[.!?]\s))Publisher\b(?! ?'+PLUGIN_WORDS+r'\b)','The Lecturer app'),
 (r'(?<![\w.])lp\.([A-Z][A-Za-z]*)',r'll.\1'),(r'`lp\.`','`ll.`'),
 (r'\bPublisher\b','Lecturer'),
]
SCOPES={
 'app':(['apps/lecturer-app/app','apps/lecturer-app/scripts','apps/lecturer-app/tests'],APP+ENV),
 'templates':(['apps/lecturer-app/template-modules','template-modules'],TEMPLATES),
 'env':(['scripts','package.json','.github','apps/lecturer-plugin/tests','apps/lecturer-plugin/scripts','apps/lecturer-plugin/package.json','apps/lecturer-app/package.json'],ENV),
 'docs':(['README.md','LICENSES.md','user-doc','apps/lecturer-app/README.md','apps/lecturer-app/MODULAR_TEMPLATES.md','apps/lecturer-app/TEMPLATE_MONITORING.md',
          'apps/lecturer-app/docs/modular-templates.md','apps/lecturer-app/docs/presentation-document-options.md','apps/lecturer-app/contracts/README.md',
          'apps/lecturer-plugin/README.md','apps/lecturer-plugin/docs/ARCHITECTURE.md','apps/lecturer-plugin/docs/RIBBON.md','apps/lecturer-plugin/docs/TESTING.md',
          'apps/lecturer-plugin/docs/LIVE-HOST-CHECKLIST.md','apps/lecturer-app/tests/e2e/README.md','apps/lecturer-plugin/tests/e2e/README.md','openspec/system-architecture'],DOCS),
 'contracts':(['apps/lecturer-app/app/contracts','apps/lecturer-app/contracts/drafts'],PLUGIN),
 'plugin-extra':(['apps/lecturer-plugin/integration','apps/lecturer-plugin/preview.html'],PLUGIN),
 'plugin':(['apps/lecturer-plugin/src','apps/lecturer-plugin/config','apps/lecturer-plugin/index.html',
            'apps/lecturer-plugin/scripts','apps/lecturer-plugin/tests'],PLUGIN),
}
def rewrite(text,rules):
 out=[]
 for line in text.splitlines(keepends=True):
  if not KEEP_LINE.search(line):
   for a,b in rules:line=re.sub(a,b,line)
  out.append(line)
 return ''.join(out)
def main():
 scope=sys.argv[1];paths,rules=SCOPES[scope];apply='--apply' in sys.argv;changed={}
 files=subprocess.run(['git','ls-files','-co','--exclude-standard','--',*paths],cwd=R,capture_output=True,text=True,check=True).stdout.splitlines()
 for rel in files:
  if EXCLUDE.search(rel):continue
  p=R/rel
  try:text=p.read_text()
  except (UnicodeDecodeError,FileNotFoundError,IsADirectoryError):continue
  new=rewrite(text,rules)
  if new!=text:
   changed[rel]=sum(1 for a,b in zip(text.splitlines(),new.splitlines()) if a!=b)
   if apply:p.write_text(new)
 print(json.dumps({'scope':scope,'files':len(changed),'lines':sum(changed.values()),'changed':changed},indent=1))
if __name__=='__main__':main()
