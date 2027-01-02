"""Desktop problem list with real Tk widgets and injected environment effects."""
from unittest.mock import patch
import tkinter as tk
import pytest
from app.authoring.diagnostics import Diagnostic,DiagnosticReport,PreflightError,SourceLocation
from app.ui.problem_list import ProblemList,logseq_block_link,ordered_problems

PARAGRAPH='00000000-0000-0000-0000-000000000042'


def tk_root():
    try:root=tk.Tk();root.withdraw();return root
    except tk.TclError:pytest.skip('Tk display unavailable')


def outside(code='PRESENTATION_SLIDE_REQUIRED',severity='error',node=PARAGRAPH,slide=(6,'Components')):
    location=SourceLocation(node,'Course',(2,'Architecture'),slide,'after','The interface between client and server is versioned.')
    return Diagnostic(code,'g','p',node,None,'presentation',severity,location=location)


def test_order_errors_first_and_hide_info():
    info=Diagnostic('TEMPLATE_SELECTED','g','p',target='presentation',severity='info')
    warning=outside('WIDGET','warning');error=outside()
    [(publication,target,items)]=ordered_problems({'Course':[info,warning,error]})
    assert (publication,target)==('Course','presentation') and items==[error,warning]


def test_block_link_quotes_graph_name():
    assert logseq_block_link('My graph',PARAGRAPH)=='logseq://graph/My%20graph?block-id='+PARAGRAPH
    assert logseq_block_link(None,PARAGRAPH) is None


def test_automatic_failure_preserves_the_pane_and_shows_the_fix():
    from types import SimpleNamespace
    from app.application.generation import _annotate
    from app.ui.auto_generate_ui import AutoGenerateUI
    from app.ui.log_view import LogText
    root=tk_root()
    try:
        opened=[]
        problems=ProblemList(root,open_url=lambda url:opened.append(url) or True,
            set_clipboard=lambda text:None,version='1',graph_name=lambda:'course')
        log=LogText(root)
        app=SimpleNamespace(log_text=log,after_automatic_run=lambda **kw:None,
            _show_problems=lambda groups,when,failed:problems.show(groups,finished_at=when,failed=failed))
        ui=SimpleNamespace(app=app,update_auto_generate_button_state=lambda:None)
        location=SourceLocation(PARAGRAPH,'Course',(1,'Intro'),(3,'Demo'),
                                field_key='browser_source',field_title='Page source')
        issue=Diagnostic('BROWSER_DESTINATION_REQUIRED','g','p',PARAGRAPH,'browser_source',
                         'presentation',location=location,params={'pane_number':4})
        error=PreflightError(DiagnosticReport((issue,)))
        _annotate(error,lambda pct,msg:AutoGenerateUI._show_run_event(ui,'progress',msg),0)
        AutoGenerateUI._show_run_event(ui,'failed',error)
        visible=log.get('1.0','end').split('Show technical details')[0]
        assert 'Browser Pane 4 (untitled) has no destination.' in visible
        assert 'Slide S3 "Demo"' in visible and 'Choose a Page source' in visible
        assert PARAGRAPH not in visible and issue.code not in visible
        assert issue.code in log.get('1.0','end')
        assert problems.selected()[0]==issue
        problems.open_selected()
        assert opened==[logseq_block_link('course',PARAGRAPH)]
        AutoGenerateUI._show_run_event(ui,'failed',RuntimeError('Connection lost'))
        assert not problems.entries
    finally:root.destroy()


def test_problem_list_actions():
    root=tk_root();clipboard=[];opened=[]
    try:
        view=ProblemList(root,open_url=lambda url:opened.append(url) or True,set_clipboard=clipboard.append,version='9.9.9',graph_name=lambda:'course')
        view.show({'Course':[outside()]})
        assert view.summary.get()=='1 error prevented the Presentation.'
        detail=view.detail.get('1.0','end')
        assert 'Where: Chapter 2 "Architecture" › after Slide S6 "Components"' in detail
        assert 'What to do: Indent the block under a Slide, make it a Slide, or remove its Lecturer tag' in detail
        assert 'PRESENTATION_SLIDE_REQUIRED' not in detail
        view.details_shown.set(True);view._show_selected()
        assert 'code=PRESENTATION_SLIDE_REQUIRED' in view.detail.get('1.0','end')
        view.open_selected()
        assert clipboard[-1]=='(('+PARAGRAPH+'))' and opened==['logseq://graph/course?block-id='+PARAGRAPH]
        assert 'block reference was copied' in view.notice.get()
        view.copy_location();assert 'after Slide S6 "Components"' in clipboard[-1]
        view.copy_support()
        assert 'S6' in clipboard[-1] and '9.9.9' in clipboard[-1] and 'Components' not in clipboard[-1]
        view.show({},finished_at='14:32:05');assert view.summary.get()=='The latest run at 14:32:05 reported no problems.' and str(view.support_button['state'])=='disabled'
    finally:root.destroy()


def test_empty_problem_list_tells_whether_a_run_happened():
    try:
        root = tk.Tk()
    except tk.TclError:
        pytest.skip('Tk display unavailable')
    try:
        view = ProblemList(root, open_url=lambda _: True, set_clipboard=lambda _: None, version='test')
        assert view.summary.get() == 'No run yet. Problems from the latest Generate or Preview appear here.'
        view.show({})
        assert view.summary.get() == 'The latest run reported no problems.'
    finally:
        root.destroy()


@pytest.mark.parametrize('code',['PRESENTATION_SLIDE_REQUIRED','BROWSER_CAPACITY'])
def test_gui_shows_preflight_errors_in_problem_list(tmp_path,code):
    tk_root().destroy()
    from app.config import YamlConfig
    from app.state import AppState
    from app.ui.ui_calls import UiCalls
    from app.gui import PresentationApp
    config=YamlConfig(tmp_path/'config.yaml');config.config['output-dir']=str(tmp_path/'output')
    state=AppState(export_directory=str(tmp_path/'output'))
    ui=UiCalls(config,state);app=None
    def fail(progress_callback,*args,**kwargs):raise PreflightError(DiagnosticReport((outside(code),outside(node='00000000-0000-0000-0000-000000000043',slide=(8,'Results')))))
    try:
        with patch('app.gui.YamlConfig',return_value=config),patch('app.gui.UiCalls',return_value=ui),patch('app.gui.AppState.load_from_file',return_value=state),patch('app.ui.fonts.prepare_environment'):
            app=PresentationApp();app.withdraw()
        ui.generate=fail
        with patch.object(app.app_state,'is_valid_for_generation',return_value=(True,'')),patch.object(app,'sync_ui_to_state'):
            app.generate(lambda fn,*args,**kwargs:fn(*args,**kwargs))
        app.update()
        assert app.notebook.select()==str(app.problem_list)
        assert app.problem_list.summary.get()=='2 errors prevented the Presentation.'
        assert len(app.problem_list.entries)==2
    finally:
        if app is not None:
            for loader in ('_selection_loader','_group_loader'):
                if hasattr(app,loader):getattr(app,loader).close()
            app.destroy()


def test_graph_name_from_logseq_db_graph_path():
    from types import SimpleNamespace
    from app.ui.ui_calls import UiCalls
    ui=UiCalls.__new__(UiCalls)
    # Path shape observed from Logseq 2.0.2 getCurrentGraph (e2e slide-reference spike).
    ui.gateway=SimpleNamespace(session=SimpleNamespace(graph_path='/home/u/logseq/graphs/Lecturer Extension Test'))
    assert ui.logseq_graph_name()=='Lecturer Extension Test'
    ui.gateway=SimpleNamespace(session=SimpleNamespace(graph_path='/home/u/logseq/graphs/Notes/db.sqlite'))
    assert ui.logseq_graph_name()=='Notes'


def test_the_problems_tab_reads_left_aligned_marks_severity_and_starts_with_a_way_to_publish():
    """resolve-main-window-critique, task 6.3 (critique 2, N34, N35, N36)."""
    root = tk_root()
    published = []
    try:
        from app.ui import theme
        theme.apply(root)
        view = ProblemList(root, open_url=lambda _: True, set_clipboard=lambda _: None, version='test',
                           show_publish=lambda: published.append(True))
        view.pack(fill='both', expand=True)
        root.update()
        assert {str(view.tree.heading(column, 'anchor')) for column in ('#0', 'severity', 'location')} == {'w'}
        assert view.empty_frame.winfo_manager() == 'place'
        assert view.empty_button.cget('text') == 'Go to Publish'
        view.empty_button.invoke()
        assert published == [True]
        assert view.detail_scrollbar.winfo_class() == 'TScrollbar'
        assert view.detail.cget('yscrollcommand')
        view.show({'Course': [outside(), outside(severity='warning', node='00000000-0000-0000-0000-000000000043')]})
        assert view.empty_frame.winfo_manager() == ''
        images = theme.images(root)
        marks = [str(view.tree.item(item, 'image')[0]) for item in view.entries]
        assert marks == [str(images['severity-error']), str(images['severity-warning'])]
    finally:
        root.destroy()
