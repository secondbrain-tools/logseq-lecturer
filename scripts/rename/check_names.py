#!/usr/bin/env python3
"""Report Publisher product names outside their allowed homes.

The rename to Logseq Lecturer keeps the domain term "publisher" (lowercase: a
build publisher, a bibliographic publisher)
and history. Everything else that still carries the former product name is reported.
Exit status 1 when a finding remains."""
import re,subprocess,sys,pathlib
R=pathlib.Path(__file__).resolve().parents[2]
# Product-name forms: the capitalized word, namespaced identifiers and symbols.
NAME=re.compile(r'\bPublisher\b(?!\s+for a bibliographic)|logseq[-_]publisher|Logseq-Publisher|\bpublisher[A-Z]\w*|\bPublisher[A-Z]\w*|'
                r'\bPUBLISHER_\w+|(?<![\w.])\.?publisher-[a-z][\w-]*|\b_publisher_\w*|\blp\\?\.(?:[A-Z]\w*|\$\{)')
# History, evidence, protected planning records and generated output.
HISTORY=re.compile(r'^(openspec/|docs/migration/|apps/lecturer-app/docs/migration/|.*/evidence/)|'
                   r'(^|/)(dist|node_modules|\.venv)/|-history\.md$|/(FIX|UPGRADE)-[^/]*$|/docs/[A-Z-]+-0\.\d+\.\d+\.md$|'
                   r'test-output-node\.txt$|schema-manifest-0\.[^/]*\.json$|STARTUP-FIX-DE\.md$|/docs/design-authoring-|'
                   r'apps/lecturer-app/docs/(performance|verification)/|audit-publisher-properties\.py$|publisher-property-audit\.json$|'
                   r'^scripts/rename/|^scripts/tests/test_check_names\.py$|package-lock\.json$|\.tar\.gz$|/presentations/|app/qualifications/|tests/fixtures/logseq2/')
# Domain terms and stable interfaces kept on purpose (design.md, "Names kept on purpose").
KEPT_LINES=re.compile(r'Generation[Pp]ublisher|Direct[Pp]ublisher|artifacts[./]publisher|source_publisher|source\.publisher|'
                      r'publisher:web-source|UNKNOWN_PUBLISHER_FIELD|setCameraPublisher|benchmark_publisher|test_generation_publisher|'
                      r"\['publisher',\s*'Publisher'\]|\"label\": \"Publisher\"|publisher-(enabled-runtimes|last-activation)|"
                      r'"from": "|\bformer\b|PublisherID|publisher-scope|publisher-properties-template-composition|publisherCaptureScope|legacy|publisher\.(notes|presentation|runtime|tool|preset|template|plugins|runtimes|asset-mode)')
def scan(rel,text):
 """Findings of one file: (path, line number, name)."""
 if HISTORY.search(rel):return
 for number,line in enumerate(text.splitlines(),1):
  if KEPT_LINES.search(line):continue
  for match in NAME.finditer(line):yield rel,number,match.group(0)
def findings():
 files=subprocess.run(['git','ls-files','-co','--exclude-standard'],cwd=R,capture_output=True,text=True,check=True).stdout.splitlines()
 for rel in files:
  try:text=(R/rel).read_text()
  except (UnicodeDecodeError,FileNotFoundError,IsADirectoryError):continue
  yield from scan(rel,text)
def main():
 found=list(findings())
 for rel,number,name in found:print(f'{rel}:{number}: {name}')
 files=len({rel for rel,_,_ in found})
 print(f'{len(found)} Publisher name(s) in {files} file(s) outside history and kept domain terms')
 return 1 if found else 0
if __name__=='__main__':sys.exit(main())
