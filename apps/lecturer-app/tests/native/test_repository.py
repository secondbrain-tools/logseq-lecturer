import copy,json,re,unittest
from pathlib import Path
from unittest.mock import patch
from app.logseq.gateway import NativeGateway,Endpoint
from app.logseq.repository import NativeRepository
from app.logseq.native import NativeDataError
from test_gateway import Host,ROOT
class FixtureHost(Host):
    def __init__(self):
        super().__init__();manifest=json.loads((ROOT/'tests/fixtures/logseq2/manifest.json').read_text());self.fixture=json.loads((ROOT/manifest['capture']/'native.json').read_text());self.rows={v['raw']['id']:v['raw'] for v in self.fixture['captures'].values()};self.by_uuid={v['uuid']:v for v in self.rows.values()}
    def __call__(self,endpoint,method,args):
        if method == 'logseq.DB.datascriptQuery' and ':logseq.kv/local-graph-uuid' in args[0] and '#uuid' in args[0]:
            self.calls.append(method)
            keys = set(re.findall(r'#uuid "([^"]+)"', args[0]))
            parents = {int(value) for value in re.findall(r':block/parent (\d+)', args[0])}
            return [[{':kv/value': self.graph}]] + [
                [copy.deepcopy(row)] for row in self.rows.values()
                if row['uuid'] in keys or row.get('parent', {}).get('id') in parents]
        if method=='logseq.DB.datascriptQuery' and ':logseq.kv/local-graph-uuid' not in args[0]:
            self.calls.append(method);query=args[0]
            if '(or ' in query and (':block/page ' in query or ':block/parent ' in query):
                field = 'page' if ':block/page ' in query else 'parent'
                groups = {int(v) for v in re.findall(r':block/' + field + r' (\d+)', query)}
                uuids = set(re.findall(r'#uuid "([^"]+)"', query))
                rows = [r for r in self.rows.values() if r.get(field, {}).get('id') in groups or r['uuid'] in uuids]
            elif ':block/page' in query:
                page=int(re.search(r':block/page (\d+)',query)[1]);rows=[r for r in self.rows.values() if r.get('page',{}).get('id')==page]
            elif 'contains?' in query:
                ids={int(v) for v in re.search(r'#\{([^}]*)\}',query)[1].split()};rows=[r for key,r in self.rows.items() if (r.get('parent',{}).get('id') if ':block/parent' in query else key) in ids]
            elif ':db/ident' in query or ':logseq.property.class/extends' in query:
                idents=set(re.findall(r':db/ident (:[^\]\s]+)',query));uuids=set(re.findall(r'#uuid "([^"]+)"',query))
                rows=[r for r in self.rows.values() if r.get('ident') in idents or r['uuid'] in uuids or ':logseq.property.class/extends' in query and r.get(':logseq.property.class/extends')]
            elif ':logseq.property.class/extends' in query:
                rows=[r for r in self.rows.values() if r.get(':logseq.property.class/extends')]
            elif ':block/parent' in query:
                parent=self.by_uuid[re.search(r'#uuid "([^"]+)"',query)[1]]['id'];rows=[r for r in self.rows.values() if r.get('parent',{}).get('id')==parent]
            elif ':block/tags' in query:
                ids={int(v) for v in re.findall(r':block/tags (\d+)',query)};rows=[r for r in self.rows.values() if ids&{v['id'] for v in r.get('tags',[])}]
            else:
                uuids=set(re.findall(r'#uuid "([^"]+)"',query));rows=[r for r in self.rows.values() if r['uuid'] in uuids]
            return [[copy.deepcopy(r)] for r in rows]
        if method in ['logseq.Editor.getAllTags','logseq.Editor.getAllProperties']:
            prefix=':plugin.class.' if method.endswith('Tags') else ':plugin.property.'
            return [copy.deepcopy(r) for r in self.rows.values() if r.get('ident','').startswith(prefix)]
        return super().__call__(endpoint,method,args)
class RepositoryTests(unittest.TestCase):
    def setUp(self):self.host=FixtureHost();self.gateway=NativeGateway(Endpoint('http://127.0.0.1:1234/api','private'),transport=self.host);self.gateway.connect();self.repo=NativeRepository(self.gateway)
    def test_page_and_block_discovery_duplicate_titles_and_native_order(self):
        found=self.repo.discover();keys={p.identity.publication_uuid for p in found};roles=self.host.fixture['roles']
        self.assertTrue({roles['publication'],roles['blockPublication'],roles['duplicatePublication']}<=keys)
        duplicates=[p for p in found if p.title=='Shared publication title'];self.assertEqual(len(duplicates),2);self.assertNotEqual(duplicates[0].identity,duplicates[1].identity)
        self.assertTrue(all(p.object_kind=='block' for p in duplicates))
        members=self.repo.group_members(roles['publicationGroup']);self.assertEqual([p.identity.publication_uuid for p in members.publications],[roles['blockPublication'],roles['publication']]);self.assertEqual([d.code for d in members.diagnostics],['GROUP_DUPLICATE'])
    def test_rename_does_not_change_identity_and_ids_are_graph_scoped(self):
        roles=self.host.fixture['roles'];before={p.identity for p in self.repo.discover()};self.host.by_uuid[roles['publication']]['title']='Renamed';after={p.identity for p in self.repo.discover()};self.assertEqual(before,after)
        self.host.graph='10000000-7994-40a3-92c4-5429f1103a6a';self.gateway.connect();self.assertTrue(before.isdisjoint({p.identity for p in self.repo.discover()}))
    def test_missing_and_ambiguous_members_are_errors(self):
        roles=self.host.fixture['roles'];child=self.host.by_uuid[roles['member.0']];child['refs']=[]
        with self.assertRaisesRegex(NativeDataError,'NATIVE_GROUP_REFERENCE_MISSING'):self.repo.group_members(roles['publicationGroup'])
        child['refs']=[{'id':self.host.by_uuid[roles[r]]['id']} for r in ['blockPublication','publication']]
        with self.assertRaisesRegex(NativeDataError,'NATIVE_GROUP_REFERENCE_AMBIGUOUS'):self.repo.group_members(roles['publicationGroup'])

    def test_page_ancestry_batches_shared_parents_and_reloads_a_move(self):
        roles = self.host.fixture['roles']
        page = self.host.by_uuid[roles['publication']]
        block = self.host.by_uuid[roles['blockPublication']]
        duplicate = self.host.by_uuid[roles['duplicatePublication']]
        library = {'id': 900000, 'uuid': '00000004-1294-7765-6000-000000000000',
                   'name': 'library', 'title': 'Library'}
        courses = {'id': 900001, 'uuid': '90000000-0000-0000-0000-000000000001',
                   'name': 'library', 'title': 'Library', 'parent': {'id': library['id']}}
        lab = {'id': 900002, 'uuid': '90000000-0000-0000-0000-000000000002',
               'name': 'lab', 'title': 'Lab', 'parent': {'id': courses['id']}}
        self.host.rows.update({row['id']: row for row in (library, courses, lab)})
        page['parent'] = {'id': lab['id']}
        block['page'] = {'id': lab['id']}
        duplicate['page'] = {'id': lab['id']}

        def summaries():
            with self.repo.read_pass(self.gateway.session):
                return {s.identity.publication_uuid: s for s in self.repo.discover(include_page_ancestry=True)}

        with patch.object(self.repo, 'pull_ids', wraps=self.repo.pull_ids) as reads:
            found = summaries()
        path = ((courses['uuid'], 'Library'), (lab['uuid'], 'Lab'))
        for row in (page, block, duplicate):
            self.assertEqual(found[row['uuid']].page_ancestry, path)
        self.assertEqual(sum(lab['id'] in call.args[0] for call in reads.call_args_list), 1)

        page['parent'] = {'id': courses['id']}
        moved = summaries()[page['uuid']]
        self.assertEqual(moved.identity, found[page['uuid']].identity)
        self.assertEqual(moved.page_ancestry, path[:1])

    def test_invalid_hierarchy_does_not_hide_the_publication(self):
        page = self.host.by_uuid[self.host.fixture['roles']['publication']]
        for ref, diagnostic in ((900099, 'NATIVE_PARENT_MISSING'), (page['id'], 'NATIVE_PARENT_CYCLE')):
            with self.subTest(diagnostic=diagnostic):
                page['parent'] = {'id': ref}
                found = self.repo.discover(include_page_ancestry=True)
                summary = next(item for item in found if item.identity.publication_uuid == page['uuid'])
                self.assertIsNone(summary.page_ancestry)
                self.assertEqual(summary.hierarchy_error, diagnostic)
if __name__=='__main__':unittest.main()
