from dataclasses import replace
from pathlib import Path
import pytest
from html_fixture import node,plan
from app.authoring.media import highlight_steps,code_boundaries,media_css
from app.authoring.models import ContentPart
from app.logseq.native import NativeDataError
from app.renderer.presentation import PresentationRenderer
from app.media.math import render_math,math_identity
from test_document_renderer import compile_plan

def test_code_highlights_and_document_boundaries_are_separate_validated_grammars():
 assert highlight_steps('1,3-5|6-8',8)==(((1,1),(3,5)),((6,8),))
 assert code_boundaries('true','1-3|5-6|8-9')==(4,7)
 assert code_boundaries('false','1|3') is None
 assert code_boundaries('5|3|3|0|1')==(3,5)
 for value in ['0','4-2','1||3','nan','1-99']:
  with pytest.raises(NativeDataError):highlight_steps(value,10)
 for value in ['1,3','-3','3|','true|5']:
  with pytest.raises(NativeDataError):code_boundaries(value)

def test_custom_media_styles_are_closed_data_and_explicit_none_overrides_defaults():
 css=media_css({'media.border':'custom','media.borderCustom':'2px dashed #123456','media.shadow':'custom','media.shadowCustom':'0 2px 8px #00000033','media.blend':'multiply','media.align':'right'})
 assert 'border:2px dashed #123456' in css and 'mix-blend-mode:multiply' in css and 'margin-right:0' in css
 assert not any('shadow' in c for c in media_css({'media.shadow':'none'}))
 for key,value in [('media.borderCustom','1px solid red; background:url(secret)'),('media.shadowCustom','0 1px url(secret)')]:
  with pytest.raises(NativeDataError):media_css({'media.border':'custom','media.borderCustom':'1px solid black','media.shadow':'custom','media.shadowCustom':'0 1px 2px black',key:value})

def test_code_emits_original_language_ranges_width_and_unique_part_animation_ids(tmp_path):
 text='\n'.join('TOKEN-'+str(i)+' = '+str(i) for i in range(1,7))
 source=node('code',fields={'view':'card','reveal_effect':'fade-up','code_line_numbers':False,'code_highlights':'1-2|3-4|5-6','code_break_lines':'3|5','code_width':'80%'},parts=[ContentPart('code',text,language='python',block=True),ContentPart('code',text.replace('TOKEN','SECOND'),language='javascript',block=True)])
 p=plan([node('slide','slide',children=[source])]);html=PresentationRenderer().render(p).html
 assert 'language-python' in html and 'language-javascript' in html and 'data-line-numbers="1-2|3-4|5-6"' in html
 assert ':code:0' in html and ':code:1' in html and 'pub-code-no-numbers' in html and 'width:80%' in html
 result,visible=compile_plan(plan([source],target='document'),tmp_path)
 assert 'boundaries:(3,5,)' in result.source and 'width:100%' in result.source
 for token in ['TOKEN-1','TOKEN-6','SECOND-1','SECOND-6']:assert visible.count(token)==1

def test_same_offline_latex_svg_is_used_by_browser_and_typst(tmp_path):
 from app.renderer.typst_renderer import DocumentRenderer
 tex=r'\frac{a^2+b^2}{c}'
 result=render_math(tex,cache=tmp_path/'cache');assert b'<svg' in result['data'] and result['path'].read_bytes()==result['data']
 # No page fill behind the glyphs: a formula stands on any background (add-inverse-slide-variant).
 assert b'fill="#ffffff"' not in result['data']
 image=tmp_path/'math.svg';image.write_bytes(result['data'])
 source=node('math',parts=[ContentPart('math',tex)])
 media={math_identity(tex,False):{'url':'math.svg','path':'math.svg'}}
 html=PresentationRenderer(media=media).render(plan([node('slide','slide',children=[source])])).html
 assert 'pub-math' in html and 'src="math.svg"' in html
 document,visible=compile_plan(plan([source],target='document'),tmp_path,media=media)
 assert '#image("math.svg"' in document.source and 'MATH_LITERAL_FALLBACK' not in str(document.diagnostics)

def test_missing_math_bytes_fail_before_literal_fallback():
 with pytest.raises(NativeDataError,match='MATH_MATERIALIZATION_REQUIRED'):PresentationRenderer().render(plan([node('slide','slide',children=[node('math',parts=[ContentPart('math','x')])])]))
