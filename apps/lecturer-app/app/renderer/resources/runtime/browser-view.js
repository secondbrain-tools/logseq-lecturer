/* The deck owns frames. Only placeholders and controls belong to the replaceable layout. */
window.LecturerBrowserView = (() => {
  'use strict';
  const layout = window.LecturerBrowserLayout;
  function element(tag, name, text) {
    const node = document.createElement(tag);
    if (name) node.className = 'lb-' + name;
    if (text) node.textContent = text;
    return node;
  }
  function button(label, text, action) {
    const b = element('button', 'button', text);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.onclick = action;
    return b;
  }
  function destination(entry) {
    const raw = entry.url || window.LecturerSession?.current?.browsers?.[entry.sourceUuid]?.url;
    if (!raw) return null;
    try {
      const url = new URL(raw);
      if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url;
    } catch { /* A bad binding disables this page only. */ }
    return null;
  }

  function mount(deck, stage) {
    const hosts = [...stage.querySelectorAll('[data-browser-plan]')];
    if (!hosts.length) return;
    const live = new Map(), views = new Map();
    const key = entry => JSON.stringify(entry.page);
    const resolve = entry => entry.url ? 'direct' : window.LecturerSession?.current?.sessionId;
    function navigate(entry, type) {
      const url = destination(entry);
      if (!url) throw Error(entry.label + ' is unavailable.');
      if (type === 'open') window.open(url.href, '_blank', 'noopener,noreferrer');
      else {
        const item = live.get(key(entry));
        if (item) item.frame.src = url.href;
      }
    }
    function dispose(id) {
      live.get(id).frame.remove();
      live.delete(id);
    }
    function show(entry, slot, full, activate) {
      const id = key(entry), url = destination(entry);
      if (!url) return;
      let item = live.get(id);
      if (!item) {
        const frame = element('iframe');
        frame.className = 'pub-browser-frame';
        frame.referrerPolicy = 'no-referrer';
        frame.src = url.href;
        item = {frame, entry, binding:resolve(entry)};
        live.set(id, item);
        document.body.append(frame);
      }
      const {frame} = item;
      frame.title = entry.label;
      item.activate = activate;
      const rect = slot.getBoundingClientRect();
      const scale = rect.width / slot.offsetWidth;
      // A fixed frame must follow clipping during scroll and Reveal transitions too.
      const bounds = {top:0,left:0,right:innerWidth,bottom:innerHeight};
      for (let box=slot.parentElement; box && box!==document.body; box=box.parentElement) {
        const style=getComputedStyle(box);
        if (style.overflowX==='visible' && style.overflowY==='visible') continue;
        const r=box.getBoundingClientRect();
        if (style.overflowX!=='visible') {
          bounds.left=Math.max(bounds.left,r.left);
          bounds.right=Math.min(bounds.right,r.right);
        }
        if (style.overflowY!=='visible') {
          bounds.top=Math.max(bounds.top,r.top);
          bounds.bottom=Math.min(bounds.bottom,r.bottom);
        }
      }
      if (!scale || rect.bottom<=bounds.top || rect.right<=bounds.left || rect.top>=bounds.bottom || rect.left>=bounds.right) return;
      const inset=[bounds.top-rect.top,rect.right-bounds.right,rect.bottom-bounds.bottom,bounds.left-rect.left]
        .map(n=>Math.max(0,n/scale)+'px').join(' ');
      const css = 'clip-path:inset('+inset+');left:'+rect.left+'px;top:'+rect.top+'px;width:'+slot.offsetWidth+'px;height:'+slot.offsetHeight+
        'px;transform:scale('+scale+');z-index:'+(full ? 1002 : 5);
      if (item.css !== css) { frame.style.cssText = css; item.css = css; }
      frame.hidden = false;
      return id;
    }

    let animation, active = [], until = 0;
    function measure() {
      const visible = new Set();
      const full = active.find(v => v.state.full);
      for (const view of active) {
        const suppressed = deck.isOverview() || deck.isPaused() || !!full && view !== full ||
          !view.host.checkVisibility({visibilityProperty:true, opacityProperty:true});
        view.surface.hidden = suppressed && view.state.full;
        if (suppressed) continue;
        for (const {entry,slot,activate} of view.slots) {
          if (!slot.offsetWidth || !slot.offsetHeight) continue;
          visible.add(show(entry, slot, view.state.full, activate));
        }
      }
      for (const [id, {frame}] of live) if (!visible.has(id)) frame.hidden = true;
      if (performance.now() < until) animation = requestAnimationFrame(measure);
    }
    function schedule(duration = 0) {
      cancelAnimationFrame(animation);
      until = Math.max(until, performance.now() + duration);
      animation = requestAnimationFrame(measure);
    }
    const observer = new ResizeObserver(() => schedule());
    function update() {
      const slide = deck.getCurrentSlide();
      for (const view of active) {
        view.close();
        if (view.state.full) view.surface.hidden = true;
      }
      active = [];
      for (const host of hosts.filter(h => slide?.contains(h))) {
        if (!views.has(host)) views.set(host, createView(host, slide, navigate, observer, schedule));
        active.push(views.get(host));
      }
      measure();
      schedule(900);
    }
    function bindings() {
      for (const [id,item] of live) {
        if (item.binding !== resolve(item.entry) || item.frame.src !== destination(item.entry)?.href) dispose(id);
      }
      for (const view of views.values()) view.refresh();
      schedule();
    }
    function focusFrame() {
      const item = [...live.values()].find(i => i.frame === document.activeElement);
      item?.activate();
    }
    const scroll = () => schedule();
    const blur = () => setTimeout(focusFrame, 0);
    const events = ['slidechanged','fragmentshown','fragmenthidden','overviewshown','overviewhidden','paused','resumed','resize'];
    for (const event of events) deck.on(event, update);
    window.addEventListener('blur', blur);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('lecturer-session-config', bindings);
    window.addEventListener('pagehide', () => {
      observer.disconnect();
      cancelAnimationFrame(animation);
      for (const id of live.keys()) dispose(id);
      for (const event of events) deck.off(event, update);
      window.removeEventListener('blur', blur);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('lecturer-session-config', bindings);
    }, {once:true});
    update();
  }

  function createView(host, slide, navigate, observer, schedule) {
    const plan = JSON.parse(host.dataset.browserPlan);
    const surface = host.querySelector('.pub-browser-surface');
    const marker = document.createComment('Browser');
    surface.before(marker);
    const controls = ['focus','browser'].includes(plan.display);
    const feedback = element('div','message');
    feedback.setAttribute('role','status');
    let menu, trigger, timer, slots = [], tabs = new Map(), syncDividers = [];
    const controller = window.LecturerBrowserController(layout, plan, {project,navigate,message});
    const {dispatch} = controller;
    function message(text) {
      feedback.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => { feedback.textContent = ''; }, 4500);
    }
    function close(focus = false) {
      document.removeEventListener('pointerdown', outside, true);
      menu?.remove();
      menu = null;
      if (focus) trigger?.focus();
    }
    function outside(e) {
      if (!menu?.contains(e.target)) close();
    }
    function keys(e) {
      e.stopPropagation();
      if (menu && e.key === 'Tab') {
        const items = [...menu.querySelectorAll('button:enabled, select')];
        if (document.activeElement===items[e.shiftKey?0:items.length-1]) {
          e.preventDefault();
          items[e.shiftKey?items.length-1:0].focus();
        }
      }
      if (e.key !== 'Escape') return;
      e.preventDefault();
      const s = controller.state;
      if (menu) close(true);
      else if (s.solo) dispatch({type:'solo',page:s.solo});
      else if (s.full) dispatch({type:'full'});
      else returnToSlide();
    }
    function returnToSlide() {
      if (controller.state.full) dispatch({type:'full'});
      slide.tabIndex = -1;
      slide.focus({preventScroll:true});
    }
    surface.onkeydown = keys;
    surface.onclick = e => e.stopPropagation();
    surface.addEventListener('touchstart', e => e.stopPropagation());
    function popup(event, target, page) {
      event.preventDefault();
      event.stopPropagation();
      close();
      const s = controller.state, item = s.entries[target];
      const shown = layout.leaves(s.tree);
      const locked = s.locks.includes(target);
      trigger = event.currentTarget;
      menu = element('div','menu');
      menu.popover = 'manual';
      menu.setAttribute('role','dialog');
      menu.setAttribute('aria-label', 'Pane actions for ' + item.label);
      menu.onkeydown = keys;
      const heading = title => menu.append(element('strong','heading',title));
      function action(label, command, into = menu, text = label) {
        const b = button(label, text, () => { close(true); dispatch(command); });
        into.append(b);
        return b;
      }
      heading('Layout');
      const picker = element('div','picker');
      layout.presets.forEach((name, i) => {
        const command = {type:'preset',name};
        const b = action(name,command,picker,'');
        b.dataset.pattern = i;
        for (let j=0; j<(i<2 ? 2 : 3); j++) b.append(element('i'));
        b.disabled = !layout.allowed(s,command);
      });
      menu.append(picker);
      const positions = [['Left','←'],['Right','→'],['Above','↑'],['Below','↓']];
      const canPlace = (source,direction) => layout.allowed(s,{type:'place',source,target,direction});
      const candidates = s.tabs.filter(source => positions.some(([direction])=>canPlace(source,direction)));
      if (candidates.length) {
        heading('Split · ' + item.label);
        const select = element('select','source');
        select.setAttribute('aria-label','Place page');
        for (const id of candidates) select.add(new Option(s.entries[id].label, id));
        menu.append(select);
        const directions = element('div','directions');
        for (const [direction, arrow] of positions) {
          directions.append(button('Split '+direction, arrow+' '+direction, () => {
            const source = select.value;
            close(true);
            dispatch({type:'place',target,source,direction});
          }));
        }
        select.onchange = () => positions.forEach(([direction],i) => {
          directions.children[i].disabled = !canPlace(select.value,direction);
        });
        select.onchange();
        menu.append(directions);
      }
      const groups = layout.regions(s.tree,target).map((tree,region) => ({tree,region}))
        .filter(({region}) => layout.allowed(s,{type:'group',target,region}));
      if (groups.length || item.tree && !locked) {
        heading('Group');
        for (const {tree,region} of groups)
          action('Group '+layout.leaves(tree).map(id => s.entries[id].label).join(' + '), {type:'group',target,region});
        if (item.tree && !locked) action('Ungroup '+item.label, {type:'ungroup',target});
      }
      heading(item.label);
      action((locked?'Unlock ':'Lock ')+item.label, {type:'lock',target});
      if (!locked) {
        for (const source of shown.filter(id => id!==target && !s.locks.includes(id)))
          action('Swap with '+s.entries[source].label,{type:'swap',target,source});
        if (shown.length>1) action('Move to tabs',{type:'remove',target});
      }
      for (const id of page ? [page] : layout.pages(s,target)) {
        const name = s.entries[id].label;
        action((s.solo===id?'Restore pane':'Maximize pane')+(item.tree?' · '+name:''), {type:'solo',target,page:id});
        if (destination(s.entries[id])) {
          action('Reload '+name,{type:'reload',page:id});
          action('Open '+name+' in new tab',{type:'open',page:id});
        }
      }
      action('Restore original layout',{type:'restore'});
      document.body.append(menu);
      const opened = menu;
      opened.ontoggle = e => { if (e.newState==='closed' && menu===opened) close(); };
      opened.showPopover();
      document.addEventListener('pointerdown', outside, true);
      const box = trigger.getBoundingClientRect();
      const right = event.type === 'contextmenu' ? event.clientX+opened.offsetWidth : box.right;
      opened.style.left = Math.max(6, Math.min(innerWidth-opened.offsetWidth-6,right-opened.offsetWidth))+'px';
      opened.style.top = Math.max(6,Math.min(innerHeight-opened.offsetHeight-6, event.type==='contextmenu'?event.clientY:box.bottom+4))+'px';
      (opened.querySelector('select') || opened.querySelector('button:enabled'))?.focus();
    }

    function divider(region, group, path, index, parent) {
      const d = element('div','divider');
      d.tabIndex = 0;
      d.setAttribute('role','separator');
      d.setAttribute('aria-label','Resize panes');
      d.setAttribute('aria-valuemin','15');
      d.setAttribute('aria-valuemax','85');
      let ratio;
      const sync = state => {
        let current = group ? state.entries[group].tree : state.tree;
        for (const i of path) current = current.children[i];
        const left = current.weights[index], right = current.weights[index+1];
        ratio = left/(left+right);
        d.previousElementSibling.style.flexGrow = left;
        d.nextElementSibling.style.flexGrow = right;
        d.setAttribute('aria-valuenow',Math.round(ratio*100));
      };
      syncDividers.push(sync);
      const horizontal = () => getComputedStyle(parent).flexDirection === 'row';
      d.setAttribute('aria-orientation',region.axis==='columns'?'vertical':'horizontal');
      const resize = next => dispatch({type:'resize',group,path,index,ratio:next});
      d.onkeydown = e => {
        if (!e.key.startsWith('Arrow')) return;
        e.preventDefault();
        resize(ratio+(['ArrowLeft','ArrowUp'].includes(e.key)?-.05:.05));
      };
      d.onpointerdown = e => {
        e.preventDefault();
        d.setPointerCapture(e.pointerId);
        const axis = horizontal()?'clientX':'clientY', dimension = horizontal()?'width':'height';
        const length = [d.previousElementSibling,d.nextElementSibling].reduce((n,b) => n+b.getBoundingClientRect()[dimension],0);
        const start = ratio;
        d.onpointermove = move => resize(start+(move[axis]-e[axis])/length);
        d.onlostpointercapture = () => {d.onpointermove = null;};
      };
      return d;
    }

    function project(s, command = {}) {
      if (command.type === 'resize') {
        // Adjacent dividers share a track. Keep pointer capture and update both.
        for (const sync of syncDividers) sync(s);
        schedule();
        return;
      }
      syncDividers = [];
      const focus = surface.contains(document.activeElement);
      const previous = document.activeElement?.dataset.action;
      close();
      const fullChanged = s.full !== surface.classList.contains('lb-full');
      if (fullChanged) {
        surface.classList.toggle('lb-full',s.full);
        if (s.full) document.body.append(surface);
        else marker.after(surface);
      }
      surface.dataset.display = s.display;
      const fragment = document.createDocumentFragment();
      for (const {slot} of slots) observer.unobserve(slot);
      slots = [];
      tabs = new Map();
      if (controls) {
        const bar = element('div','bar'), list = element('div','tabs');
        bar.append(list);
        for (const id of s.tabs) {
          const entry = s.entries[id], shown = layout.leaves(s.tree).includes(id);
          const names = layout.pages(s,id).map(k => s.entries[k].label);
          const icon = entry.icon || (entry.tree ? '▤' : entry.source==='code-server' ? '⌨' : '◎');
          const tab = button(entry.label, '', () => dispatch({type:'select',source:id}));
          tab.title = entry.label + (entry.tree ? ' · '+names.join(', ') : '');
          tab.setAttribute('aria-pressed', shown);
          tab.setAttribute('aria-current', id===s.active);
          tab.append(element('span','icon',icon),element('span','name',entry.label));
          if (entry.tree) {
            tab.append(element('small','count',String(entry.count)));
            tab.setAttribute('aria-description',entry.count+' pages: '+names.join(', '));
          }
          if (s.locks.includes(id)) {
            tab.append(element('span','lock','🔒'));
            tab.setAttribute('aria-description',tab.title+' locked');
          }
          if (shown) {
            tab.oncontextmenu = e => popup(e,id);
            tab.onkeydown = e => {
              if (e.key==='ContextMenu' || e.shiftKey && e.key==='F10') popup(e,id);
            };
          }
          list.append(tab);
          tabs.set(id,tab);
        }
        function tool(key, label, icon, fn) {
          const b = button(label,icon,fn);
          b.dataset.action=key;
          bar.append(b);
          return b;
        }
        if (s.solo) tool('solo','Restore pane','↙',()=>dispatch({type:'solo',page:s.solo}));
        tool('split','Split','◫',e=>popup(e,s.active,s.solo)).setAttribute('aria-haspopup','dialog');
        tool('addresses',s.addresses?'Hide addresses':'Show addresses','URL',()=>dispatch({type:'addresses'})).setAttribute('aria-pressed',s.addresses);
        tool('full',s.full?'Restore browser':'Maximize browser',s.full?'↙':'⛶',()=>dispatch({type:'full'}));
        tool('return','Return to slide','↩',returnToSlide);
        fragment.append(bar);
      }
      const tree = (region, group = null, path = [], owner = null) => {
        if (typeof region !== 'string') {
          const panel = element('div','split');
          panel.dataset.axis = region.axis;
          region.children.forEach((child,i)=>{
            if (i) panel.append(divider(region,group,path,i-1,panel));
            const part = tree(child,group,[...path,i],owner);
            part.style.flexGrow = region.weights[i];
            panel.append(part);
          });
          return panel;
        }
        const entry=s.entries[region], target=owner||region;
        if (entry.tree) return tree(entry.tree,region,[],target);
        const pane=element('div','pane'), slot=element('div','slot');
        const activate = () => {
          if (controller.state.active!==target) dispatch({type:'select',source:target});
        };
        if (controls) {
          pane.oncontextmenu=e=>popup(e,target,region);
          if (s.addresses) {
            const row=element('div','address');
            row.append(button('Reload '+entry.label,'↻',()=>dispatch({type:'reload',page:region})),
              element('span','host'),button('Open '+entry.label+' in new tab','↗',()=>dispatch({type:'open',page:region})),
              button('Actions for '+entry.label,'⋯',e=>popup(e,target,region)));
            pane.append(row);
          }
        }
        pane.append(slot);
        slots.push({entry,slot,activate});
        observer.observe(slot);
        return pane;
      };
      fragment.append(tree(s.solo||s.tree,null,[],s.solo?s.active:null), feedback);
      surface.replaceChildren(fragment);
      for (const sync of syncDividers) sync(s);
      host.querySelectorAll('[data-browser-caption]').forEach(node => {
        node.hidden = !slots.some(({entry}) => entry === s.entries[node.id]);
      });
      refresh();
      schedule();
      if (focus || fullChanged) (surface.querySelector('[data-action="'+previous+'"]') || tabs.get(s.active))?.focus({preventScroll:true});
      const selected=tabs.get(s.active);
      if (selected) {
        const list=selected.parentElement;
        if (selected.offsetLeft<list.scrollLeft || selected.offsetLeft+selected.offsetWidth>list.scrollLeft+list.clientWidth)
          list.scrollLeft=selected.offsetLeft;
      }
    }

    function refresh() {
      for (const {entry,slot} of slots) {
        const url = destination(entry), row = slot.previousElementSibling;
        if (row) {
          row.querySelector('.lb-host').textContent = url?.host || entry.label;
          for (const b of [...row.querySelectorAll('button')].slice(0,2)) b.disabled = !url;
        }
        slot.textContent = url ? '' : entry.label+' is unavailable. Check the Preview session.';
      }
    }
    project(controller.state);
    return {get state(){return controller.state;}, get slots(){return slots;}, surface, host, close, refresh};
  }
  return {mount};
})();
