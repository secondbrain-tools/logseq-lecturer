"""Require a change-local Slide reference assessment for reviewed PR paths."""
import argparse
from fnmatch import fnmatchcase
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = 'scripts/slide-reference-impact-paths.json'
VECTORS = 'contracts/slide-reference-vectors.json'
SECTION = re.compile(r'^## Slide reference impact\s*\n(.*?)(?=^#{1,2} |\Z)', re.M | re.S)
ASSESSMENT = re.compile(r'^- `([^\x60]+)` (changed|no-impact) — (.+)$')
LINK = re.compile(r'\[[^\]]+\]\(([^\s()]+)\)')
IMPACT = re.compile(r'openspec/changes/(?:archive/)?[^/]+/impact\.md')
ARCHIVED_IMPACT = re.compile(r'openspec/changes/archive/\d{4}-\d{2}-\d{2}-([^/]+)/impact\.md')


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, check=True, stdout=subprocess.PIPE,
                          stderr=subprocess.PIPE).stdout.decode()


def at(revision, file):
    try:
        return git('show', f'{revision}:{file}')
    except subprocess.CalledProcessError:
        return None


def load_registry(content):
    if content is None:
        return {}
    entries = json.loads(content)
    if not isinstance(entries, list) or not entries:
        raise ValueError('The Slide reference impact registry must be a nonempty array.')
    result = {}
    for entry in entries:
        if not isinstance(entry, dict) or set(entry) != {'path', 'owner', 'reason'}:
            raise ValueError('Each registry entry needs a path, owner and reason.')
        if any(not isinstance(value, str) or not value.strip() for value in entry.values()):
            raise ValueError('Each registry entry needs nonempty text values.')
        path = entry['path']
        if path in result or path.startswith('/') or '..' in PurePosixPath(path).parts:
            raise ValueError(f'Invalid or repeated registry path {path}')
        result[path] = entry
    if REGISTRY not in result:
        raise ValueError(f'Registry coverage must include {REGISTRY}')
    return result


def linked_evidence(head, source, body, vector_ids):
    paths = []
    scenario = False
    for target in LINK.findall(body):
        path, _, anchor = target.partition('#')
        if not path or ':' in path or path.startswith('/'):
            raise ValueError(f'{source}: expected a repository-relative evidence link, got {target}')
        parts = []
        for part in (PurePosixPath(source).parent / path).parts:
            if part == '..':
                if not parts:
                    raise ValueError(f'{source}: invalid evidence link {target}')
                parts.pop()
            else:
                parts.append(part)
        resolved = '/'.join(parts)
        if at(head, resolved) is None:
            raise ValueError(f'{source}: broken evidence link {target}')
        if resolved == VECTORS:
            if anchor not in vector_ids:
                raise ValueError(f'{source}: unknown shared scenario {anchor!r}')
            scenario = True
        paths.append(resolved)
    return scenario, paths


def carried_entries(merge_base, source):
    """Assessment lines that this impact.md already held before the range.

    A change reviewed in an earlier pull request keeps its entries when a later one
    edits or archives it; for an archive move the active change path is consulted.
    """
    previous = at(merge_base, source)
    archived = ARCHIVED_IMPACT.fullmatch(source)
    if previous is None and archived:
        previous = at(merge_base, f'openspec/changes/{archived[1]}/impact.md')
    section = SECTION.search(previous or '')
    return {line for line in section[1].splitlines() if line.strip()} if section else set()


def assess(base, head):
    merge_base = git('merge-base', base, head).strip()
    if not merge_base:
        raise ValueError('No common ancestor for the supplied range.')
    files = set(git('diff', '--name-only', '--no-renames', '-z', merge_base, head, '--').split('\0')) - {''}
    old = load_registry(at(merge_base, REGISTRY))
    current = load_registry(at(head, REGISTRY))
    if not current:
        raise ValueError(f'Missing {REGISTRY} at the head revision.')
    covered = {
        file for file in files if any(fnmatchcase(file, pattern) for pattern in old.keys() | current.keys())
    }
    # Removing a pattern needs its own assessment even if no covered file changed.
    removed = old.keys() - current.keys()
    required = covered | removed
    if not required:
        return 0
    vectors = json.loads(at(head, VECTORS))
    vector_ids = {case['id'] for case in vectors['cases']}
    reviewed = set()
    for source in sorted(file for file in files if IMPACT.fullmatch(file)):
        section = SECTION.search(at(head, source) or '')
        if section is None:
            continue
        carried = carried_entries(merge_base, source)
        for line in section[1].splitlines():
            if not line.strip():
                continue
            match = ASSESSMENT.fullmatch(line)
            if not match:
                raise ValueError(f'{source}: malformed Slide reference impact entry {line!r}')
            subject, disposition, body = match.groups()
            scenario, paths = linked_evidence(head, source, body, vector_ids)
            if disposition == 'changed':
                if (not scenario
                        or not any(path.startswith('apps/') and '/tests/' in path for path in paths)
                        or not any(path.startswith('apps/') and '/tests/' not in path for path in paths)):
                    raise ValueError(f'{source}: {subject} needs shared scenario, implementation and test links.')
            elif not LINK.sub('', body).strip() or not re.search(r'\b(presentation|reference)\b', body, re.I):
                raise ValueError(f'{source}: {subject} needs a reason grounded in presentation eligibility or Slide references.')
            if subject in removed or subject in covered:
                reviewed.add(subject)
            elif subject in current:
                reviewed.update(path for path in covered if fnmatchcase(path, subject))
            elif line not in carried:
                raise ValueError(f'{source}: {subject} does not name a reviewed path or registered rule.')
    missing = required - reviewed
    if missing:
        detail = '\n'.join(f'  {path}' for path in sorted(missing))
        raise ValueError(f'Missing Slide reference impact assessment in a changed OpenSpec impact.md for:\n{detail}')
    return len(required)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--head', required=True)
    args = parser.parse_args()
    try:
        base, head = (git('rev-parse', '--verify', '--end-of-options', value + '^{commit}').strip()
                      for value in (args.base, args.head))
        count = assess(base, head)
    except subprocess.CalledProcessError as error:
        parser.exit(1, f'Slide reference impact: cannot resolve Git range: {error.stderr.decode().strip()}\n')
    except (ValueError, KeyError, TypeError) as error:
        parser.exit(1, f'Slide reference impact: {error}\n')
    print(f'Slide reference impact: {count} affected paths or removed registry entries assessed.')


if __name__ == '__main__':
    main()
