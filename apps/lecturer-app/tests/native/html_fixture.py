"""Explicit canonical renderer fixtures; these do not masquerade as host captures."""
from types import SimpleNamespace
from uuid import uuid5,NAMESPACE_URL
from app.authoring.models import ContentNode,ContentPart,FieldValue,AuthoringPublication
from app.authoring.structure import PublicationStructure
from app.authoring.resolver import SettingsResolver
from app.authoring.planner import TargetPlanner
from app.logseq.native import PublicationIdentity

def uuid(key):return str(uuid5(NAMESPACE_URL,'publisher.html.fixture.'+key))
def node(key,kind='block',text=None,fields=None,children=(),parts=None):
    text=key if text is None else text
    return ContentNode(uuid(key),kind,text,{k:FieldValue('value',v) for k,v in (fields or {}).items()},
                       tuple(parts) if parts is not None else (ContentPart('markdown',text),),tuple(children))

def plan(children,*,root_fields=None,target='presentation',template_defaults=None,title='Native title',profile=None,profile_fields=None):
    root=node('publication','publication',title,root_fields,children)
    publication=AuthoringPublication(PublicationIdentity(uuid('graph'),root.source_uuid),root,'snapshot','fp')
    rows={}
    def add(n,parent=None):
        row={'id':len(rows)+1,'uuid':n.source_uuid,'title':n.title};rows[row['id']]=row
        if parent:row['parent']={'id':parent}
        for child in n.children:add(child,row['id'])
    add(root)
    snapshot=SimpleNamespace(entities=rows,schema=SimpleNamespace(types={},properties={}),sources={},assets=())
    # A Design profile is given by its fields; the resolver receives it as the snapshot would.
    if profile_fields is not None:profile=node('profile','design-profile','Profile',profile_fields)
    resolver=SettingsResolver(publication,target=target,template_defaults=template_defaults,profile=profile)
    return TargetPlanner(snapshot,parse_content=False,settings_for=resolver).plan(PublicationStructure(publication,(),()),target)
