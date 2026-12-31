"""Typed content parts retain one authored node and never expand native refs."""
from dataclasses import replace
import re
from urllib.parse import unquote,urlsplit
from app.logseq.native import NativeDataError,entity_id,native_display_type
from app.logseq.native_identity import field_ident
from .lexing import UUID,lex_content,drawio_address
from .models import ContentPart
from .native_adapter import NormalizedNodes
from app.contracts import immutable

# Logseq's Mermaid plugin adds a UUID to the renderer name. Bermaid uses
# the first argument for preview width. Neither value is diagram source.
_MERMAID_RENDERER = re.compile(
    r'\{\{\s*renderer\s*:(bermaid|mermaid(?:_'+UUID+r')?)\s*(?:,[^{}]*)?\}\}', re.I)


def mermaid_source(lines):
    source = '\n'.join(lines).strip()
    if source.startswith(('```', '~~~')):
        tokens = lex_content(source)
        if len(tokens) == 1 and tokens[0].kind == 'code' and (tokens[0].language or '').lower() in ('', 'mermaid'):
            source = tokens[0].text.strip()
    return source


class ContentParser:
    def __init__(self,snapshot,*,metadata_only=False):
        self.snapshot=snapshot;self.by_uuid={r['uuid']:r for r in snapshot.entities.values()};self.assets={a.identity:a for a in snapshot.assets};self.addresses={a.logical_address:a for a in snapshot.assets}
        self.metadata_only=metadata_only
    @staticmethod
    def captioned_asset(row):
        """A native asset block with a caption is a figure: a reference to it is a figure reference."""
        return ':logseq.property.asset/type' in row and any(
            str(row.get(field_ident(key)) or '').strip()
            for key in ('figure_caption', 'presentation_figure_caption', 'document_figure_caption'))
    @staticmethod
    def media_kind(kind):return 'video' if kind in ('mp4','webm','mov') else 'diagram' if kind in ('drawio','svg') else 'image'
    def heading_level(self,row):
        value=row.get(':logseq.property/heading')
        # bool is an int in Python: auto headings must be handled first.
        if value is True:
            level=1;current=row;seen={row['id']}
            while level<6:
                parent_id=entity_id(current.get('parent'))
                if parent_id is None or parent_id==entity_id(row.get('page')):break
                if parent_id in seen:raise NativeDataError('NATIVE_PARENT_CYCLE',row['uuid'])
                seen.add(parent_id);parent=self.snapshot.entities.get(parent_id)
                if parent is None:raise NativeDataError('NATIVE_HEADING_ANCESTRY_MISSING',row['uuid'])
                if 'name' in parent:break
                level+=1;current=parent
            return level
        return value if type(value) is int and 1<=value<=6 else None
    def _asset(self,destination,owner_uuid=None,*,image=False):
        existing=self.addresses.get(destination) or self.addresses.get(unquote(destination))
        if existing is not None:return existing
        address=unquote(destination);url=urlsplit(address)
        if url.scheme or url.netloc:
            if self.metadata_only and (image or url.path.lower().endswith(('.png','.jpg','.jpeg','.webp','.gif','.svg','.mp4','.webm','.mov','.drawio'))):
                from app.logseq.assets import address_request
                return address_request(destination,owner_uuid)
            return None
        address=url.path
        address=address[3:] if address.startswith('../assets/') else address
        existing=self.addresses.get(address)
        if existing is not None:return existing
        if self.metadata_only and address.startswith('assets/'):
            from app.logseq.assets import address_request
            return address_request(destination,owner_uuid)
        return None
    def parts(self,row,*,heading=True):
        if 'link' in row:raise NativeDataError('NATIVE_EMBED_UNSUPPORTED',row['uuid'])
        display=native_display_type(row)
        if display in ('code','math'):
            language=row.get(':logseq.property.code/lang') if display=='code' else None
            if language is not None and not isinstance(language,str):raise NativeDataError('NATIVE_CODE_LANGUAGE_INVALID',row['uuid'])
            value=row.get('title','')
            # Imported native code may retain its Markdown fence; native editing
            # stores the same display type without it. Unwrap only a whole token.
            tokens=lex_content(value)
            if len(tokens)==1 and tokens[0].kind==display and tokens[0].block:
                value=tokens[0].text
                language=language or tokens[0].language
            return (ContentPart(display,value,language=language or None,block=True,source_range=(0,len(value))),)
        # Logseq can place an Asset entity directly in the outline. Its title
        # may be empty; it does not need a separate block referencing it.
        if ':logseq.property.asset/type' in row:
            asset=self.assets.get(row['uuid'])
            if asset is None:
                if not self.metadata_only:raise NativeDataError('ASSET_REFERENCE_UNAVAILABLE',row['uuid'])
                from app.logseq.assets import native_asset_request
                asset=native_asset_request(row,row['uuid'])
            return (ContentPart(self.media_kind(asset.kind),row.get('title',''),asset_identity=asset.identity,block=True),)
        renderer = _MERMAID_RENDERER.fullmatch(row.get('title','').strip())
        if renderer:
            return (ContentPart('macro', macro=renderer[1].lower().split('_')[0], block=True),)
        native_refs={entity_id(v) for v in row.get('refs',())};result=[]
        for token in lex_content(row.get('title','')):
            common={'source_range':(token.start,token.end),'block':token.block}
            if token.kind in ('code','math'):result.append(ContentPart(token.kind,token.text,language=token.language,**common))
            elif token.kind=='reference':
                target=self.by_uuid.get(token.text)
                if target is None or target['id'] not in native_refs:raise NativeDataError('REFERENCE_MISSING',row['uuid'])
                if self.captioned_asset(target):
                    result.append(ContentPart('reference',token.label,target_uuid=token.text,authored_label=bool(token.label),**common))
                elif token.text in self.assets:
                    asset=self.assets[token.text];result.append(ContentPart(self.media_kind(asset.kind),token.label,asset_identity=asset.identity,**common))
                elif self.metadata_only and ':logseq.property.asset/type' in target:
                    from app.logseq.assets import native_asset_request
                    asset=native_asset_request(target,row['uuid']);result.append(ContentPart(self.media_kind(asset.kind),token.label,asset_identity=asset.identity,**common))
                else:result.append(ContentPart('citation' if token.text in self.snapshot.sources else 'reference',token.label,target_uuid=token.text,authored_label=bool(token.label),**common))
            elif token.kind in ('image','link'):
                asset=self._asset(token.destination,row['uuid'],image=token.kind=='image')
                if asset is not None:result.append(ContentPart(self.media_kind(asset.kind),token.label,asset_identity=asset.identity,**common))
                elif token.kind=='image':raise NativeDataError('ASSET_REFERENCE_UNAVAILABLE',row['uuid'])
                else:result.append(ContentPart('markdown',token.raw,**common))
            elif token.kind=='macro':
                if token.macro in ('drawio','drawio-puppeteer','drawio_puppeteer'):
                    asset=self._asset(drawio_address(token.text),row['uuid'])
                    if asset is None:raise NativeDataError('ASSET_REFERENCE_UNAVAILABLE',row['uuid'])
                    result.append(ContentPart('diagram','',asset_identity=asset.identity,macro=token.macro,**common))
                elif token.macro in ('puppeteer','browser','code-example'):
                    result.append(ContentPart('macro',token.text,macro=token.macro,**common))
                else:raise NativeDataError('RENDERER_MACRO_UNSUPPORTED',row['uuid'])
            else:result.append(ContentPart('markdown',token.raw,**common))
        level=self.heading_level(row) if heading else None
        if level and result and not result[0].block:
            # Reuse the heading path for both HTML and Typst. A synthetic prefix
            # keeps original token ranges and typed inline references intact.
            result.insert(0,ContentPart('markdown','#'*level+' '))
        return tuple(result)
    def normalize(self,nodes):
        result={}
        for uuid,node in nodes.nodes.items():result[uuid]=replace(node,parts=self.parts(self.by_uuid[uuid],heading=node.kind not in ('publication','chapter','slide')))
        return NormalizedNodes(immutable(result),nodes.diagnostics)
