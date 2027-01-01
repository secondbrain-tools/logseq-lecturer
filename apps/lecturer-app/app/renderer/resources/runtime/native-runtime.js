/* Immutable native Reveal bootstrap. Session configuration is fetched separately. */
(() => {
  'use strict';
  if(window.LecturerDeck)return;
  // Let same-origin live Preview take its comparison snapshot before Reveal moves slides.
  window.frameElement?.dispatchEvent(new Event('lecturer-before-reveal'));
  const configElement=document.getElementById('lecturer-presentation');
  const options=configElement ? JSON.parse(configElement.textContent) : {version:1,width:1280,height:720,margin:0.02,controls:true,progress:true};
  if(options.version!==1)throw new Error('Unsupported presentation interface version');
  const authored=[...document.querySelectorAll('section.pub-slide')];
  if(!authored.length)return;
  for(const parent of document.querySelectorAll('.pub-publication,.pub-chapter')){
    const first=parent.querySelector('section.pub-slide');if(first)parent.dataset.pubSlide=first.id;
  }
  // Slide sequences move each accepted DOM cell once. Chrome clones have no
  // canonical IDs; each generated frame has a planned, source-derived step ID.
  for(const group of [...document.querySelectorAll('[data-sequence]')]){
    const spec=JSON.parse(group.dataset.sequence),cells=[...group.children].filter(e=>e.dataset.sequenceStep);
    if(spec.mode!=='slides'||cells.length<2)continue;
    const owner=group.closest('section.pub-slide');if(!owner)continue;
    let previous=owner;
    cells.forEach((cell,index)=>{
      if(index===0){owner.dataset.sequenceStep=cell.dataset.sequenceStep;return;}
      // Preserve the template's complete composition, including nested chrome.
      const slide=owner.cloneNode(true);
      slide.removeAttribute('id');for(const element of slide.querySelectorAll('[id]'))element.removeAttribute('id');
      slide.id=cell.dataset.sequenceStep;slide.dataset.sequenceStep=cell.dataset.sequenceStep;
      slide.dataset.autoAnimateId=owner.id;owner.dataset.autoAnimateId=owner.id;
      for(const notes of slide.querySelectorAll('.pub-note,.pub-sources'))notes.remove();
      const content=slide.querySelector('.pub-content');
      if(!content)throw new Error('Presentation template requires one .pub-content per slide');
      const holder=group.cloneNode(false);holder.removeAttribute('id');holder.removeAttribute('data-sequence');holder.append(cell);content.replaceChildren(holder);
      if(spec.automatic)slide.dataset.pubAdvanceMs=String(spec.intervalMs??1000);
      previous.after(slide);previous=slide;
    });
    if(spec.automatic)owner.dataset.pubAdvanceMs=String(spec.intervalMs??1000);
    group.removeAttribute('data-sequence');
  }
  // The renderer counted the steps: give each one, in deck order, its own footer texts.
  for(const owner of authored){
    const steps=JSON.parse(owner.dataset.footerSteps??'[]');owner.removeAttribute('data-footer-steps');
    let slide=owner;
    for(const texts of steps){
      slide=slide.nextElementSibling;if(!slide?.matches('section.pub-slide'))break;
      slide.removeAttribute('data-footer-steps');
      ['left','center','right'].forEach((side,index)=>{
        slide.setAttribute('data-footer-'+side,texts[index]);
        for(const element of slide.querySelectorAll('.pub-footer-'+side))element.textContent=texts[index];
      });
    }
  }
  let root=document.querySelector('[data-lecturer-deck]');
  if(!root){root=document.createElement('div');root.className='reveal pub-reveal';document.body.append(root);}
  let stage=root.querySelector(':scope > .slides');
  if(!stage){stage=document.createElement('div');stage.className='slides';root.append(stage);}
  // Flatten structural chapter wrappers inside the supplied stage, never move
  // a template's deck or its decorations out of their styling scope.
  for(const slide of [...document.querySelectorAll('section.pub-slide')])stage.append(slide);
  root.style.setProperty('--pub-slide-width',options.width+'px');
  root.style.setProperty('--pub-slide-height',options.height+'px');
  const overlays=[];
  for(const group of stage.querySelectorAll('[data-sequence]')){
    const spec=JSON.parse(group.dataset.sequence);if(spec.mode!=='overlay')continue;
    const cells=[...group.children].filter(e=>e.dataset.sequenceStep),controls=[];
    group.classList.add('pub-overlay');group.style.setProperty('--pub-overlay-duration',(spec.durationMs??300)+'ms');
    cells.forEach((cell,i)=>{
      cell.classList.add('pub-overlay-cell');if(i===0)cell.classList.add('pub-sequence-current');
      if(i){const control=document.createElement('span');control.className='fragment pub-sequence-control';control.dataset.id=cell.dataset.sequenceStep;control.setAttribute('aria-hidden','true');group.append(control);controls.push(control);}
    });
    overlays.push({group,cells,controls,spec});
  }
  const deck=new Reveal(root,{width:options.width,height:options.height,margin:options.margin,controls:options.controls,progress:options.progress,center:false,hash:true,fragmentInURL:true,autoAnimate:false,plugins:[window.RevealNotes,window.RevealHighlight].filter(Boolean),highlight:{highlightOnLoad:true}});
  window.LecturerDeck=deck;
  // The first slide must not wait for the syntax highlighter: it loads off the
  // critical path once the deck is ready, then decorates the visible code.
  function loadHighlighter(){
    if(window.RevealHighlight||window.__pubHighlightLoading)return;
    window.__pubHighlightLoading=true;
    const script=document.createElement('script');
    script.src='resources/runtime/highlight.js';
    // The bundle defines the Reveal plugin factory RevealHighlight, not a global
    // hljs. Its init colours every code block and splits highlight steps into
    // fragments; sync makes Reveal count those fragments.
    script.onload=()=>{
      try{
        const plugin=window.RevealHighlight&&window.RevealHighlight();
        if(!plugin)return;
        plugin.init(deck);deck.sync();numberCode();
        document.documentElement.classList.add('pub-code-highlighted');
      }catch(error){console.error('[Lecturer] Code highlighting failed',error)}
    };
    document.head.appendChild(script);
  }
  deck.on('ready',loadHighlighter);
  deck.on('slidechanged',loadHighlighter);
  const appComponents = [...stage.querySelectorAll('.pub-app-component')];
  const componentEntries = JSON.parse(document.getElementById('lecturer-app-components')?.textContent || '{}');
  const appComponentIds = new Map();
  for (const {dataset: {appId, componentId}} of appComponents) {
    if (!appComponentIds.has(appId)) appComponentIds.set(appId, new Set());
    appComponentIds.get(appId).add(componentId);
  }
  const appStartups = new Map();
  const componentInstances = new Map();
  let disposingComponents = false;
  if (appComponents.length) {
    const keyboard = new Map(Object.entries(JSON.parse(
      document.getElementById('lecturer-component-keyboard')?.textContent || '{}')));
    const hosts = new Map(appComponents.map(placement => {
      const {appId, componentId} = placement.dataset;
      const host = placement.querySelector(':scope > .pub-component-host');
      return [host, keyboard.get(appId)?.includes(componentId) ?? false];
    }));
    // Reveal's triggerKey takes a numeric key code and creates a non-DOM event.
    const presentationKeys = new Map([['ArrowLeft', 37], ['ArrowRight', 39], [' ', 32], ['Escape', 27]]);
    deck.configure({keyboardCondition: event => !event.composedPath?.().some(node => hosts.has(node))});

    function usesEditingKeys(node) {
      return node instanceof Element && (node.isContentEditable || node.matches(
        'input:not([type="button"],[type="submit"],[type="reset"],[type="image"]),textarea,select,' +
        '[role="textbox"],[role="combobox"],[role="slider"],[role="spinbutton"],[role="listbox"],' +
        '[role="radio"],[role="checkbox"],[role="switch"],[role="searchbox"]'));
    }

    // Intercept before listeners in the App can swallow a presentation key.
    function routeComponentKey(event) {
      if (!presentationKeys.has(event.key) || event.isComposing || event.shiftKey ||
          event.ctrlKey || event.altKey || event.metaKey || !deck.isReady()) return;
      const path = event.composedPath();
      const host = path.find(node => hosts.has(node));
      if (!host) return;
      const optedIn = hosts.get(host);
      if (optedIn ? event.key !== 'Escape' : path.some(usesEditingKeys)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === 'keyup') return;
      if (optedIn) {
        document.activeElement?.blur();
        return;
      }
      // Reveal ignores synthetic keys while any input, even a button, has focus.
      if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
      deck.triggerKey(presentationKeys.get(event.key));
    }
    window.addEventListener('keydown', routeComponentKey, true);
    window.addEventListener('keyup', routeComponentKey, true);
  }
  function startApp(appId) {
    if (!appStartups.has(appId)) {
      const entry = componentEntries[appId];
      const startup = (async () => {
        if (!entry) throw new Error('Component entry missing');
        const module = await import(new URL(entry, document.baseURI).href);
        if (!disposingComponents) {
          await module.initializeApp?.({deck, componentIds: [...appComponentIds.get(appId)]});
        }
        return module;
      })();
      // A startup can fail before its first placement becomes visible.
      // Keep the rejection for each placement's fallback without an unhandled promise.
      startup.catch(() => {});
      appStartups.set(appId, startup);
    }
    return appStartups.get(appId);
  }
  function updateAppComponents(slide) {
    if (disposingComponents || !deck.isReady()) return;
    for (const placement of appComponents) {
      const visible = placement.closest('section.pub-slide') === slide &&
        !document.hidden && !placement.closest('.fragment:not(.visible),[inert]');
      const instance = componentInstances.get(placement);
      if (instance) {
        if (instance.visible !== visible) {
          instance.visible = visible;
          try {
            instance.handle?.setVisible?.(visible);
          } catch (error) {
            console.error('Could not update app component visibility', error);
          }
        }
        continue;
      }
      if (!visible) continue;
      const state = {visible};
      componentInstances.set(placement, state);
      const {appId, componentId} = placement.dataset;
      const host = placement.querySelector(':scope > .pub-component-host');
      const fallback = placement.querySelector(':scope > .pub-component-fallback');
      const status = placement.querySelector(':scope > .pub-component-status');
      startApp(appId)
        .then(module => disposingComponents ? undefined : module.mountComponent({host, componentId, deck}))
        .then(handle => {
          if (disposingComponents) {
            handle?.dispose?.();
            return;
          }
          state.handle = handle;
          handle?.setVisible?.(state.visible);
          fallback.hidden = handle?.available !== false;
          scheduleFit();
        })
        .catch(error => {
          if (disposingComponents) return;
          host.replaceChildren();
          status.textContent = `Could not start ${appId} / ${componentId}.`;
          status.hidden = false;
          console.error(status.textContent, error);
          scheduleFit();
        });
    }
  }
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    disposingComponents = true;
    for (const {handle} of componentInstances.values()) {
      try {
        handle?.dispose?.();
      } catch (error) {
        console.error('Could not dispose app component', error);
      }
    }
  });
  const fitBackgrounds=()=>{
    if(root.classList.contains('overview'))return;
    const viewport=root.getBoundingClientRect(),canvas=stage.getBoundingClientRect();
    const sx=canvas.width/stage.offsetWidth,sy=canvas.height/stage.offsetHeight;
    if(!(sx>0&&sy>0))return;
    // Backgrounds cover the viewport; the scaled content retains its margin.
    // Static offsets keep slide-transition transforms out of the measurement.
    for(const slide of stage.querySelectorAll(':scope > section.pub-slide')){
      if(!slide.querySelector(':scope > .pub-slide-background'))continue;
      slide.style.setProperty('--pub-background-left',((viewport.left-canvas.left)/sx-slide.offsetLeft)+'px');
      slide.style.setProperty('--pub-background-top',((viewport.top-canvas.top)/sy-slide.offsetTop)+'px');
      slide.style.setProperty('--pub-background-width',(viewport.width/sx)+'px');
      slide.style.setProperty('--pub-background-height',(viewport.height/sy)+'px');
    }
  };
  // Fit slide content (slide-content-fitting): Fit to slide and Fill free space media first, then one uniform scale.
  const fitContent=()=>{
    fitBackgrounds();
    const slide=deck.getCurrentSlide();
    if(!slide)return;
    if(slide.classList.contains('pub-expand-height')){delete slide.dataset.pubContentScale;return;}
    const content=slide.querySelector('.pub-content');
    let scale=null;
    try{
      // content-fit.js is a required runtime resource of every generated deck.
      scale=window.LecturerContentFit.fitSlide(slide,content);
    }catch(error){
      console.error('Could not fit slide content',error);
      content?.style.setProperty('--pub-content-scale','1');scale=1;
    }
    if(scale===null){delete slide.dataset.pubContentScale;return;}
    if(slide.dataset.pubContentScale!==String(scale)){
      slide.dataset.pubContentScale=String(scale);
      window.dispatchEvent(new CustomEvent('lecturer-content-fit',{detail:{slide,scale}}));
    }
  };
  let fitFrame;
  const scheduleFit=()=>{
    cancelAnimationFrame(fitFrame);
    fitFrame=requestAnimationFrame(fitContent);
  };
  const contentResize=new ResizeObserver(scheduleFit);
  for(const content of stage.querySelectorAll('.pub-content')){
    contentResize.observe(content);
    for(const body of content.querySelectorAll('.pub-body'))contentResize.observe(body);
  }
  const contentChanges=new MutationObserver(scheduleFit);
  contentChanges.observe(stage,{subtree:true,childList:true,characterData:true});
  stage.addEventListener('load',scheduleFit,true);
  stage.addEventListener('loadedmetadata',scheduleFit,true);
  document.fonts.ready.then(scheduleFit);
  deck.on('resize',scheduleFit);
  deck.on('overviewhidden',scheduleFit);
  let timer,activeLightbox;
  const update=()=>{
    clearTimeout(timer);const slide=deck.getCurrentSlide();
    for(const o of overlays){
      const index=o.controls.filter(e=>e.classList.contains('visible')).length;
      o.cells.forEach((cell,i)=>{cell.classList.toggle('pub-sequence-current',i===index);cell.inert=i!==index;});
    }
    for(const diagram of stage.querySelectorAll('.pub-diagram[data-diagram-viewport="fit-visible"]')){
      const svg=diagram.querySelector('svg');if(!svg)continue;
      if(!svg.dataset.fullViewBox)svg.dataset.fullViewBox=svg.getAttribute('viewBox')||`0 0 ${svg.width.baseVal.value} ${svg.height.baseVal.value}`;
      const full=svg.dataset.fullViewBox.split(/[ ,]+/).map(Number),boxes=[...svg.querySelectorAll('.pub-diagram-layer')].filter(e=>!e.classList.contains('fragment')||e.classList.contains('visible')).map(e=>{
        const b=e.getBBox(),matrix=svg.getCTM().inverse().multiply(e.getCTM()),corners=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(matrix));
        const x=Math.min(...corners.map(p=>p.x)),y=Math.min(...corners.map(p=>p.y));return {x,y,width:Math.max(...corners.map(p=>p.x))-x,height:Math.max(...corners.map(p=>p.y))-y};
      }).filter(b=>b.width>0&&b.height>0);
      if(!boxes.length)continue;
      const padding=Number(diagram.dataset.padding),min=Number(diagram.dataset.minScale),max=Number(diagram.dataset.maxScale);
      let x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y)),right=Math.max(...boxes.map(b=>b.x+b.width)),bottom=Math.max(...boxes.map(b=>b.y+b.height));
      let width=Math.max(1,right-x),height=Math.max(1,bottom-y);x-=width*padding;y-=height*padding;width*=1+2*padding;height*=1+2*padding;
      const scale=Math.min(max,Math.max(min,Math.min(full[2]/width,full[3]/height)));const targetWidth=full[2]/scale,targetHeight=full[3]/scale;
      const target=[x+width/2-targetWidth/2,y+height/2-targetHeight/2,targetWidth,targetHeight];
      const start=(svg.getAttribute('viewBox')||svg.dataset.fullViewBox).split(/[ ,]+/).map(Number),duration=Number(diagram.dataset.durationMs),generation=(diagram.__viewportGeneration||0)+1;diagram.__viewportGeneration=generation;
      const started=performance.now(),easing=diagram.dataset.easing;
      const frame=now=>{if(diagram.__viewportGeneration!==generation)return;let t=duration===0?1:Math.min(1,(now-started)/duration);const eased=easing==='linear'?t:easing==='ease-in'?t*t:easing==='ease-out'?1-(1-t)**2:t*t*(3-2*t);svg.setAttribute('viewBox',start.map((v,i)=>v+(target[i]-v)*eased).join(' '));if(t<1)requestAnimationFrame(frame);};requestAnimationFrame(frame);
    }
    for(const video of stage.querySelectorAll('video.pub-background-media')){
      const visible=video.closest('section.pub-slide')===slide&&!document.hidden&&
        !video.closest('.fragment:not(.visible),[inert]');
      if(!visible||video.dataset.backgroundAutoplay!=='true')video.pause();
      else if(video.paused){video.muted=true;const playing=video.play();if(playing?.catch)playing.catch(()=>{});}
    }
    const active=overlays.find(o=>o.group.closest('section')===slide&&o.spec.automatic&&o.controls.some(c=>!c.classList.contains('visible')));
    if(activeLightbox)return;
    if(active)timer=setTimeout(()=>deck.nextFragment(),active.spec.intervalMs??1000);
    else if(slide?.dataset.pubAdvanceMs!==undefined)timer=setTimeout(()=>deck.next(),Number(slide.dataset.pubAdvanceMs));
    updateAppComponents(slide);
    window.dispatchEvent(new CustomEvent('lecturer-step-change',{detail:{deck,slide}}));
    scheduleFit();
  };
  document.addEventListener('visibilitychange',update);
  deck.on('slidechanged',()=>{update();window.dispatchEvent(new CustomEvent('lecturer-slide-change',{detail:{deck,slide:deck.getCurrentSlide()}}));});deck.on('fragmentshown',update);deck.on('fragmenthidden',update);
  document.addEventListener('click',event=>{
    const link=event.target.closest('.pub-toc-list a[href^="#occ-"]');
    if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const destination=document.getElementById(link.hash.slice(1));
    const current=deck.getCurrentSlide();
    if(!destination?.matches('section.pub-slide')||!current?.id)return;
    // Capture before Reveal's link handler changes the current slide.
    event.preventDefault();
    event.stopPropagation();
    if(destination===current)return;
    const {f}=deck.getIndices();
    history.replaceState(history.state,'','#/'+encodeURIComponent(current.id)+(f>=0?'/'+f:''));
    history.pushState(null,'','#/'+encodeURIComponent(destination.id));
    const {h,v}=deck.getIndices(destination);
    deck.slide(h,v);
  },true);
  document.addEventListener('click',event=>{
    const lightbox=event.target.closest('.pub-lightbox');
    if(lightbox){
      // Start with the asset alone. Slide fitting, borders and cropping belong to the thumbnail.
      const slide=lightbox.closest('section.pub-slide');
      const position=deck.getIndices();
      const buttonIndex=[...slide.querySelectorAll('.pub-lightbox')].indexOf(lightbox);
      const source=lightbox.querySelector('img');
      const image=new Image();
      image.src=source.currentSrc || source.src;
      image.alt=source.alt;
      image.draggable=false;
      const dialog=document.createElement('dialog');
      dialog.className='pub-lightbox-dialog';
      dialog.dataset.rectdrawSurface='';
      dialog.setAttribute('aria-label',source.alt || 'Enlarged image');
      const fit=()=>dialog.style.setProperty('--image-ratio',image.naturalWidth/image.naturalHeight);
      image.addEventListener('load',fit,{once:true});
      if(image.naturalHeight)fit();
      dialog.append(image);
      // The modal is above every body-level overlay, including the optional laser.
      const laser=document.getElementById('reveal-laserpointer-dot');
      if(laser)dialog.append(laser);
      // Keep navigation keys in the modal. Escape still invokes native dismissal.
      dialog.addEventListener('keydown',key=>key.stopPropagation());
      dialog.addEventListener('click',click=>{
        click.stopPropagation();
        if(!click.defaultPrevented)dialog.close();
      });
      dialog.addEventListener('close',()=>{
        if(laser?.parentNode===dialog)document.body.append(laser);
        dialog.remove();
        activeLightbox=null;
        // Reveal can switch between paged and scrolling views on rotation.
        const {h,v,f}=deck.getIndices();
        if(h!==position.h || v!==position.v || f!==position.f)
          deck.slide(position.h,position.v,position.f);
        // Leaving scroll view can recreate the slide and its buttons.
        const opener=lightbox.isConnected ? lightbox :
          document.getElementById(slide.id)?.querySelectorAll('.pub-lightbox')[buttonIndex];
        opener?.focus({preventScroll:true});
        update();
      },{once:true});
      clearTimeout(timer);
      activeLightbox=dialog;
      document.body.append(dialog);
      dialog.showModal();
      return;
    }
    const link=event.target.closest('a[href^="#occ-"]');if(!link)return;
    const target=document.getElementById(link.getAttribute('href').slice(1));
    const slide=target?.closest('section.pub-slide')||document.getElementById(target?.dataset.pubSlide||'');
    if(slide){event.preventDefault();const indices=deck.getIndices(slide);deck.slide(indices.h,indices.v);target?.scrollIntoView({block:'nearest'});}
  });
  window.addEventListener('pagehide',()=>{clearTimeout(timer);cancelAnimationFrame(fitFrame);contentResize.disconnect();contentChanges.disconnect();document.removeEventListener('visibilitychange',update);for(const video of stage.querySelectorAll('video.pub-background-media'))video.pause();},{once:true});
  // A highlight step is a copy of its code block; each copy gets an id of its own.
  function numberCode(){
    for(const pre of stage.querySelectorAll('pre.pub-code')){
      const codes=[...pre.querySelectorAll('code[data-id]')];if(!codes.length)continue;
      const base=pre.dataset.id||codes[0].dataset.id;pre.dataset.id=base;
      codes.forEach((code,index)=>code.dataset.id=base+':highlight:'+index);
    }
  }
  deck.initialize().then(()=>{
    numberCode();
    if (stage.querySelector('[data-browser-plan]')) window.LecturerBrowserView.mount(deck, stage);
    document.documentElement.classList.add('pub-runtime-ready');update();window.dispatchEvent(new CustomEvent('lecturer-ready',{detail:{deck,slide:deck.getCurrentSlide()}}));
    if (!appComponentIds.size) return;
    // Visible placements start in update(). Give the deck a paint before
    // other apps can compete with the visible slide for network and CPU.
    const startRemainingApps = () => {
      if (!disposingComponents) {
        for (const appId of appComponentIds.keys()) startApp(appId);
      }
    };
    if (document.hidden) startRemainingApps();
    else requestAnimationFrame(() => requestAnimationFrame(startRemainingApps));
  });
})();
