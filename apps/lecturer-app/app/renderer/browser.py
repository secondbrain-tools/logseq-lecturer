"""Escaped presentation shell. Runtime bindings are delivered separately."""
from html import escape
import json

from app.authoring.browser_layout import browser_data, plan_browser
from app.logseq.native import plain


def browser_pane(node, renderer):
    plan = node.settings.get('__browser__') or plan_browser(node)
    mode = plan['display']
    view, tone, styles, status = renderer.appearance(node, parent_layout=getattr(renderer, '_browser_parent_layout', 'flow'))
    label = notes = extra = children = fallback = ''
    if plan['height']:
        styles.append('--browser-height:' + plan['height'])
    if mode == 'legacy':
        data = browser_data(node)
        symbol = '◎' if data['icon'] == 'favicon' else data['icon']
        icon = '<span class="pub-browser-icon" aria-hidden="true">' + escape(symbol) + '</span> ' if symbol else ''
        label = '<div class="pub-browser-label">' + icon + renderer.body(node) + '</div>'
        if not data['source']:
            extra = ' data-project="' + escape(data['project']) + '"'
        if data['url']:
            fallback = ('<noscript><iframe class="pub-browser-frame" src="' + escape(data['url']) +
                        '" title="' + escape(node.source.title or 'Browser') + '" referrerpolicy="no-referrer" loading="lazy"></iframe></noscript>')

    def content(item):
        nonlocal notes
        notes += renderer.notes(item)
        anchor = item.occurrence.anchor
        if item.source.kind == 'browser-pane':
            body = renderer.children(item) if item.children else ''
            if item is node:
                return body
            return '<div id="' + anchor + '" data-browser-caption hidden>' + body + '</div>'
        body = ''.join(content(child) for child in item.children)
        return body if item is node else '<span id="' + anchor + '"></span>' + body

    children = content(node)
    config = escape(json.dumps(plain(plan), separators=(',', ':'), allow_nan=False))
    return (f'<div id="{node.occurrence.anchor}" class="pub-node pub-browser-pane pub-view-{view} pub-tone-{tone}" '
            f'style="{escape(";".join(styles))}" data-browser-node="{node.source.source_uuid}" '
            f'data-browser-size="{plan["size"]}" data-browser-plan="{config}"{extra}>'
            f'{status}{label}<div class="pub-browser-surface">{fallback}</div>{children}{notes}</div>')
