from datetime import datetime, timezone
from dataclasses import replace
import pytest
from app.authoring.models import ContentNode, FieldValue, AuthoringPublication
from app.authoring.resolver import SettingsResolver
from app.authoring.styling import convert_length, theme_values, validate_extensions, ExportClock
from app.logseq.native import PublicationIdentity, NativeDataError

P='00000000-0000-0000-0000-000000000001';B='00000000-0000-0000-0000-000000000002'
f=lambda v:FieldValue('value',v)

def resolve(fields, **kwargs):
    root=ContentNode(P,'publication','Title')
    pub=AuthoringPublication(PublicationIdentity(P,P),root,'snapshot','fingerprint')
    return SettingsResolver(pub,target='presentation',**kwargs).resolve(ContentNode(B,'block','Text',fields=fields),(root,))


def test_spacing_expands_before_precedence_and_local_side_changes_only_one_side():
    result=resolve({'margin':f('1em 2em'),'margin_left':f('0')},template_defaults={'margin_top':'99px','margin_right':'98px','margin_bottom':'97px','margin_left':'96px'})
    assert {k:v for k,v in result.values.items() if k.startswith('box.margin')}=={'box.margin.top':'1em','box.margin.right':'2em','box.margin.bottom':'1em','box.margin.left':'0'}
    assert result.provenance['box.margin.top']['field']=='margin'
    result=resolve({'padding_bottom':f('0')},template_defaults={'padding':'2em 3em 4em 5em'})
    assert [result.values['box.padding.'+s] for s in ('top','right','bottom','left')]==['2em','3em','0','5em']


def test_zero_none_and_negative_margin_survive_but_negative_padding_fails():
    result=resolve({'margin':f('-1px 0'),'padding':f('none')})
    assert result.values['box.margin.top']=='-1px'
    assert all(result.values['box.padding.'+s]=='0' for s in ('top','right','bottom','left'))
    with pytest.raises(NativeDataError,match='NONPORTABLE_SPACING'):resolve({'padding':f('-1px')})
    # A fully overridden invalid lower-level shorthand is not applied.
    assert resolve({'margin':f('0')},template_defaults={'margin':'bad'}) .values['box.margin.top']=='0'


@pytest.mark.parametrize('value,expected',[('0','0pt'),('16px','12pt'),('1in','72pt'),('2.54cm','72pt'),('2em','24pt')])
def test_portable_lengths_are_numeric_data(value,expected):
    assert convert_length(value).typst==expected


def test_nonportable_lengths_have_explicit_content_sized_document_fallback():
    for value in ['10vw','20%','calc(100% - 2em)','var(--size)','none']:
        converted=convert_length(value)
        assert converted.css==value and converted.typst is None
        assert converted.diagnostics==('NONPORTABLE_DOCUMENT_LENGTH',)
    assert convert_length('50%',percentage_base_pt=80).typst=='40pt'
    with pytest.raises(NativeDataError,match='STYLE_LENGTH_INVALID'):convert_length('1pt); include "secret"')


def test_theme_tokens_and_extensions_remain_data_and_zero_is_not_omitted():
    theme=theme_values({'theme.font':'Font "Quoted"', 'theme.accent':'#abc', 'theme.tones.warning':'rgb(255, 128, 0)', 'theme.radius':'0','theme.spacing':'2vw','theme.extensions':'{"custom":{"value":0,"enabled":false,"label":"#eval(123)"}}'})
    assert theme.css['accent']=='#aabbcc' and theme.typst['tones.warning']=='#ff8000'
    assert theme.typst['font']=='Font "Quoted"' and theme.typst['radius']=='0pt'
    assert theme.typst['spacing']=='0pt' and theme.diagnostics
    assert theme.extensions['custom']['value']==0 and theme.extensions['custom']['enabled'] is False
    assert theme.extensions['custom']['label']=='#eval(123)'
    for value in ['[]','{"x":NaN}',{'x':float('inf')},{'x':object()}]:
        with pytest.raises(NativeDataError):validate_extensions(value)
    with pytest.raises(NativeDataError,match='THEME_COLOR_INVALID'):theme_values({'theme.accent':'red;display:none'})


def test_single_explicit_job_clock_is_shared_across_targets_and_never_changes_graph_fields():
    root=ContentNode(P,'publication','Title',fields={'author':f('Ada')})
    before=root.fields
    clock=ExportClock(datetime(2026,11,4,23,30,tzinfo=timezone.utc),'Europe/Berlin')
    a=clock.metadata(root,{'metadata.dateMode':'generation','metadata.author':'Ada'})
    b=clock.metadata(root,{'metadata.dateMode':'generation','metadata.author':'Ada'})
    assert a==b and a['date']=='2026-11-05' and a['exportTimestamp']=='2026-11-04T23:30:00+00:00'
    assert root.fields==before
    assert clock.metadata(root,{'metadata.dateMode':'fixed','metadata.date':'2024-02-29'})['date']=='2024-02-29'
    assert clock.metadata(root,{'metadata.dateMode':'custom','metadata.dateLabel':'Winter 2026'})['date']=='Winter 2026'
    assert clock.metadata(root,{'metadata.dateMode':'none'})['date']==''
    for settings in [{'metadata.dateMode':'fixed'},{'metadata.dateMode':'fixed','metadata.date':'2025-02-29'},{'metadata.dateMode':'custom'}]:
        with pytest.raises(NativeDataError):clock.metadata(root,settings)
    with pytest.raises(NativeDataError,match='EXPORT_TIMESTAMP_TIMEZONE_REQUIRED'):ExportClock(datetime(2026,1,1),'UTC')
