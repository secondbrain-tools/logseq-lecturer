"""Target-wide native figure identities, captions and reference labels."""
from dataclasses import replace
from app.logseq.native import NativeDataError
from .models import OccurrenceIdentity

def register_figures(plan):
    figures={};labels={}
    def register(node):
        settings=dict(node.settings);caption=settings.get('figure.caption')
        if caption is not None:
            uuid=node.source.source_uuid;label=settings.get('figure.label')
            if label is not None:
                label=str(label).strip()
                if not label:raise NativeDataError('FIGURE_LABEL_INVALID',uuid)
                if label in labels:raise NativeDataError('FIGURE_LABEL_DUPLICATE',uuid,field='figure_label',target=plan.target.value)
                labels[label]=uuid
            number=len(figures)+1
            anchor=replace(node.occurrence,generated_step_key='figure').anchor
            figure={'sourceUuid':uuid,'anchor':anchor,'number':number,'label':label,'reference':settings.get('figure.reference') or 'Figure '+str(number),'caption':caption}
            figures[uuid]=figure;settings['__figure__']=figure
            if settings.get('figure.allColumns'):settings['document.allColumns']=True
        return replace(node,settings=settings,children=tuple(register(c) for c in node.children),notes=tuple(register(c) for c in node.notes))
    roots=tuple(register(n) for n in plan.roots)
    def references(node):
        def parts(values):
            result=[]
            for part in values:
                figure=figures.get(part.target_uuid) if part.kind.value=='reference' else None
                if figure:
                    # Authored labels remain authored; the planner records the
                    # distinction before generating ordinary target labels.
                    label=part.text if part.authored_label else figure['reference']
                    part=replace(part,text=label,href='#'+figure['anchor'])
                result.append(part)
            return tuple(result)
        settings=dict(node.settings)
        if '__caption_parts__' in settings:settings['__caption_parts__']=parts(settings['__caption_parts__'])
        return replace(node,source=replace(node.source,parts=parts(node.source.parts)),settings=settings,children=tuple(references(c) for c in node.children),notes=tuple(references(c) for c in node.notes))
    return replace(plan,roots=tuple(references(n) for n in roots),generated={**plan.generated,'figures':figures})
