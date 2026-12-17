"""Logseq's recycle bin is not part of the graph's Publications, Groups, Design profiles and Sources.

Behavior: openspec recycled-pages (change apply-settings-and-sources-as-authored). The rows are the
captured Logseq 2 graph of tests/fixtures/logseq2; a test marks a row the way Logseq 2.0.2 marks a
deleted page: `:logseq.property/deleted-at` and the parent page `Recycle`.
"""
import unittest

from app.logseq.native import NativeDataError, PublicationIdentity
from app.logseq.selection import NativeSelection
from app.logseq.snapshot import PROFILE_FIELD, SnapshotAcquirer
import test_repository as fixture
import test_snapshot

DELETED = ':logseq.property/deleted-at'
RECYCLE = {'id': 990001, 'uuid': '99000000-0000-0000-0000-000000000001', 'name': 'recycle', 'title': 'Recycle'}


def tagged(captured, title, **identity):
    """A page with the tags of a captured node and no property values of its own."""
    return {'id': captured['id'], 'uuid': captured['uuid'], 'name': title.lower(), 'title': title,
            'tags': captured.get('tags', []), **identity}


class RecycledDiscoveryTests(unittest.TestCase):
    def setUp(self):
        fixture.RepositoryTests.setUp(self)
        self.roles = self.host.fixture['roles']
        self.host.rows[RECYCLE['id']] = dict(RECYCLE)
        self.host.by_uuid[RECYCLE['uuid']] = self.host.rows[RECYCLE['id']]

    def recycle(self, role):
        row = self.host.by_uuid[self.roles[role]] if isinstance(role, str) else role
        row[DELETED] = 1765600000000
        if 'name' in row:
            row['parent'] = {'id': RECYCLE['id']}
        return row

    def keys(self):
        return {p.identity.publication_uuid for p in self.repo.discover()}

    def test_a_deleted_publication_page_is_not_listed(self):
        self.assertIn(self.roles['publication'], self.keys())
        self.recycle('publication')
        self.assertNotIn(self.roles['publication'], self.keys())
        self.assertIn(self.roles['blockPublication'], self.keys())
        catalog = NativeSelection(self.repo).refresh()
        graph = self.gateway.session.graph_uuid
        self.assertNotIn(PublicationIdentity(graph, self.roles['publication']).key, catalog.options)

    def test_a_block_publication_on_a_deleted_page_is_not_listed(self):
        block = self.host.by_uuid[self.roles['blockPublication']]
        page = self.host.rows[block['page']['id']]
        self.assertNotIn(DELETED, block)
        self.recycle(page)
        self.assertNotIn(self.roles['blockPublication'], self.keys())

    def test_a_deleted_group_is_not_listed(self):
        groups = {p.identity.publication_uuid for p in self.repo.discover('publication-group')}
        self.assertIn(self.roles['publicationGroup'], groups)
        self.recycle('publicationGroup')
        self.assertNotIn(self.roles['publicationGroup'], {p.identity.publication_uuid for p in self.repo.discover('publication-group')})

    def test_a_group_skips_a_deleted_member_with_a_warning(self):
        before = self.repo.group_members(self.roles['publicationGroup'])
        self.assertEqual([p.identity.publication_uuid for p in before.publications], [self.roles['blockPublication'], self.roles['publication']])
        self.recycle('publication')
        members = self.repo.group_members(self.roles['publicationGroup'])
        self.assertEqual([p.identity.publication_uuid for p in members.publications], [self.roles['blockPublication']])
        self.assertEqual([d.code for d in members.diagnostics if d.code == 'GROUP_MEMBER_RECYCLED'], ['GROUP_MEMBER_RECYCLED'])
        self.assertTrue(all(d.severity == 'warning' for d in members.diagnostics))


class RecycledReferenceTests(unittest.TestCase):
    """The snapshot of a Publication with a Design profile and a Source that may be recycled."""

    def setUp(self):
        test_snapshot.SnapshotTests.setUp(self)
        self.roles = self.host.fixture['roles']
        # The snapshot setup keeps only a subtree; the captured rows hold the profile and the Source.
        self.host_rows_all = {v['raw']['uuid']: v['raw'] for v in self.host.fixture['captures'].values()}
        self.profile = tagged(self.host_rows_all[self.roles['profile']], 'Handout')
        self.host.rows[self.profile['id']] = self.profile
        self.host.by_uuid[self.profile['uuid']] = self.profile
        self.root[PROFILE_FIELD] = {'id': self.profile['id']}

    def acquire(self):
        return SnapshotAcquirer(self.repo).acquire(self.identity)

    def test_a_deleted_design_profile_is_not_used(self):
        self.acquire()
        self.profile[DELETED] = 1765600000000
        with self.assertRaisesRegex(NativeDataError, 'DESIGN_PROFILE_INVALID'):
            self.acquire()

    def test_a_deleted_publication_is_not_generated(self):
        self.root[DELETED] = 1765600000000
        with self.assertRaisesRegex(NativeDataError, 'PUBLICATION_TAG_REQUIRED'):
            self.acquire()

    def test_a_deleted_source_is_not_a_source_record(self):
        books = []
        for index, title in enumerate(('Book', 'Old book')):
            book = tagged(self.host_rows_all[self.roles['source.book']], title, id=995000 + index, uuid=f'99500000-0000-0000-0000-00000000000{index}',
                          tags=[{'id': self.repo.schema().types['source']['id']}])
            self.host.rows[book['id']] = book
            self.host.by_uuid[book['uuid']] = book
            books.append(book)
        self.child['refs'] = [*self.child.get('refs', []), *({'id': book['id']} for book in books)]
        self.assertEqual(set(self.acquire().sources), {books[0]['uuid'], books[1]['uuid']})
        books[1][DELETED] = 1765600000000
        self.assertEqual(set(self.acquire().sources), {books[0]['uuid']})
