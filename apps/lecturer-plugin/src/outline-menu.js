/** Accessible action menu in the host document. No SDK or database mutations. */
let nextMenu = 0;
export {glyph as icon} from './property-glyph.js';
export class OutlineMenu {
  constructor(doc){this.doc=doc;this.win=doc.defaultView;}
  openToolbar(trigger,openSettings) {
    // Reserve the first row so a slow lookup cannot move a new action under
    // the pointer. Settings receives focus immediately and keeps it.
    const page={label:'Checking page…',disabled:true};
    this.open(trigger,[page,{separator:true},{label:'Settings…',run:openSettings}],trigger,this.doc.body);
    const menu=this.menu;
    return action=>{
      if(!menu || this.menu!==menu)return;
      const button=menu.querySelector('button');
      if(action){
        page.run=action;
        button.textContent='Set page as Lecture';
        button.disabled=false;
      }else{
        button.remove();
        menu.querySelector('[role=separator]').remove();
      }
      this.position();
    };
  }
  open(trigger,items,source,fontSource=source) {
    this.close(false);this.trigger=trigger;
    const menu=this.doc.createElement('div');this.menu=menu;menu.className='ll-outline-menu';menu.id=`ll-actions-${++nextMenu}`;menu.setAttribute('role','menu');menu.setAttribute('aria-label','Lecturer actions');
    this.copyTheme=()=>{
      const style=this.win.getComputedStyle(source);
      for(const key of ['--ll-c-bg','--ll-c-text','--ll-c-muted','--ll-c-border','--ll-c-hover','--ll-c-focus','--ll-c-popover','--ll-c-popover-text','--ll-c-radius'])menu.style.setProperty(key,style.getPropertyValue(key));
      const font=fontSource===source?style:this.win.getComputedStyle(fontSource);
      menu.style.fontFamily=font.fontFamily;menu.style.fontSize=font.fontSize;menu.style.colorScheme=style.colorScheme;
    };
    this.copyTheme();
    this.themeObserver=new this.win.MutationObserver(()=>this.copyTheme());
    for(const n of [this.doc.documentElement,this.doc.body])if(n)this.themeObserver.observe(n,{attributes:true,attributeFilter:['style','class','data-theme','data-color','data-font']});
    if(this.doc.head)this.themeObserver.observe(this.doc.head,{childList:true,subtree:true,characterData:true});
    this.doc.addEventListener('load',this.copyTheme,true);
    for(const item of items) {
      if(item.separator){const line=this.doc.createElement('div');line.setAttribute('role','separator');menu.append(line);continue;}
      const button=this.doc.createElement('button');button.type='button';button.textContent=item.label;button.tabIndex=-1;button.disabled=Boolean(item.disabled);
      button.setAttribute('role',item.checked===undefined?'menuitem':'menuitemcheckbox');
      if(item.checked!==undefined)button.setAttribute('aria-checked',String(item.checked));
      button.addEventListener('click',e=>{e.stopPropagation();this.close(false);item.run();});menu.append(button);
    }
    this.doc.body.append(menu);trigger.setAttribute('aria-controls',menu.id);trigger.setAttribute('aria-expanded','true');
    const buttons=()=>[...menu.querySelectorAll('button:not(:disabled)')];
    this.position=()=>{
      if(!trigger.isConnected){this.close(false);return;}
      const r=trigger.getBoundingClientRect(),m=menu.getBoundingClientRect(),w=this.win.innerWidth,h=this.win.innerHeight;
      menu.style.left=Math.max(6,Math.min(w-m.width-6,r.right-m.width))+'px';
      menu.style.top=Math.max(6,(r.bottom+m.height+6<=h?r.bottom+4:r.top-m.height-4))+'px';
    };
    this.position();
    this.key=e=>{
      const active=buttons(),i=active.indexOf(this.doc.activeElement);let target;
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.close(true);return;}
      if(e.key==='Tab'){this.close(true);return;}
      if(e.key==='ArrowDown')target=active[(i+1+active.length)%active.length];
      if(e.key==='ArrowUp')target=active[(i-1+active.length)%active.length];
      if(e.key==='Home')target=active[0];if(e.key==='End')target=active.at(-1);
      if(target){e.preventDefault();target.focus();}e.stopPropagation();
    };
    menu.addEventListener('keydown',this.key);
    for(const name of ['pointerdown','keyup','keypress'])menu.addEventListener(name,e=>e.stopPropagation());
    this.outside=e=>{if(!menu.contains(e.target)&&!trigger.contains(e.target))this.close(false);};
    this.focusout=e=>{if(!menu.contains(e.target)&&!trigger.contains(e.target))this.close(false);};
    this.doc.addEventListener('pointerdown',this.outside,true);this.doc.addEventListener('focusin',this.focusout,true);
    this.win.addEventListener('resize',this.position);this.doc.addEventListener('scroll',this.position,true);
    buttons()[0]?.focus({preventScroll:true});
  }
  close(restore=true){if(!this.menu)return;const trigger=this.trigger;this.menu.remove();this.menu=null;
    trigger?.setAttribute('aria-expanded','false');trigger?.removeAttribute('aria-controls');
    this.themeObserver?.disconnect();this.doc.removeEventListener('load',this.copyTheme,true);
    this.doc.removeEventListener('pointerdown',this.outside,true);this.doc.removeEventListener('focusin',this.focusout,true);
    this.win.removeEventListener('resize',this.position);this.doc.removeEventListener('scroll',this.position,true);
    if(restore&&trigger?.isConnected)trigger.focus({preventScroll:true});this.trigger=null;
  }
  dispose(){this.close(false);}
}
