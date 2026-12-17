from dataclasses import replace
from html.parser import HTMLParser
import pytest
from html_fixture import node,plan
from app.authoring.behavior import fragment,sequence,EFFECTS
from app.authoring.models import FieldValue
from app.renderer.presentation import PresentationRenderer
from app.renderer.runtime import stage_runtime_html,runtime_resources
from app.logseq.native import NativeDataError

def case(view='card'):
 return plan([node('slide','slide',fields={'auto_animate':True,'transition':'fade'},children=[node('parent','group','OWN-FRAGMENT',{'view':view,'layout_common':'columns','reveal_effect':'fade-in','reveal_step':0,'child_reveal':'immediately'},[node('child',text='IMMEDIATE-CHILD'),node('other',text='OTHER-CHILD')])])])

def test_fragment_identity_and_explicit_zero_survive_views_and_cell_layouts():
 p=case();n=p.roots[0].children[0].children[0];f=fragment(n)
 assert f.index==0 and f.own_content_only
 other=case('callout').roots[0].children[0].children[0]
 assert fragment(other)==f
 html=PresentationRenderer().render(p).html
 assert html.count('data-fragment-index="0"')==1
 assert 'data-auto-animate' in html and 'data-transition="fade"' in html
 assert 'OWN-FRAGMENT</p></div></div>' in html or 'OWN-FRAGMENT</div></div>' in html
 assert html.index('IMMEDIATE-CHILD')>html.index('OWN-FRAGMENT')

def test_all_effects_and_custom_class_validation_and_immediate_override():
 n=case().roots[0].children[0].children[0]
 for effect in EFFECTS:assert fragment(replace(n,settings={**n.settings,'reveal.effect':effect})).classes==(effect,)
 assert fragment(replace(n,settings={**n.settings,'reveal.effect':'immediate','reveal.step':99})) is None
 assert fragment(replace(n,settings={**n.settings,'reveal.effect':'custom','reveal.custom':'pulse emphasis'})).classes==('pulse','emphasis')
 for value in ['bad;class','<script>','visible','']:
  with pytest.raises(NativeDataError,match='REVEAL_CUSTOM_INVALID'):fragment(replace(n,settings={**n.settings,'reveal.effect':'custom','reveal.custom':value}))

def test_sequence_uses_child_sources_and_separate_zero_timing_not_wrapper_count():
 n=case().roots[0].children[0].children[0]
 n=replace(n,settings={**n.settings,'sequence.mode':'overlay','sequence.advance':'automatic','sequence.interval':0,'sequence.duration':0})
 s=sequence(n);assert s.automatic and s.interval_ms==0 and s.duration_ms==0 and len(s.steps)==2
 assert len({step.identity for step in s.steps})==2
 assert sequence(replace(n,settings={**n.settings,'appearance.view':'hero','layout.mode':'stack'}))==s
 for value in [-1,float('nan'),True]:
  with pytest.raises(NativeDataError):sequence(replace(n,settings={**n.settings,'sequence.interval':value}))

def test_document_projection_contains_static_body_once_without_behavior_steps(tmp_path):
 from test_document_renderer import compile_plan
 p=plan([node('slide','slide',children=[node('sequence','group','STATIC-OWNER',{'sequence_mode':'slides','reveal_effect':'fade-out'},[node('one',text='STATIC-ONE'),node('two',text='STATIC-TWO')])])],target='document')
 result,text=compile_plan(p,tmp_path)
 assert text.count('STATIC-ONE')==text.count('STATIC-TWO')==1
 assert 'fragment' not in result.source and 'sequence:' not in result.source

def test_runtime_packaging_is_explicit_closed_and_pure():
 before=PresentationRenderer().render(case()).html
 rendered=PresentationRenderer().render(case(),interactive=True)
 assert 'resources/runtime/native-runtime.js' in rendered.html
 assert 'new Reveal' in rendered.resources['resources/runtime/native-runtime.js'].decode()
 assert {'resources/runtime/reveal.js','resources/runtime/reveal.css','resources/runtime/highlight.js'}<=set(rendered.resources)
 assert 'native-runtime.js' not in before
 with pytest.raises(NativeDataError):stage_runtime_html('<body>invalid')
