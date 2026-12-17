/** Searchable, view-only field disclosure popover. Uses the proven menu lifecycle
 * for theme/position/cleanup, but dialog semantics for its search + button list. */
import {OutlineMenu} from './outline-menu.js';
import {labelWithGlyph} from './property-glyph.js';
let serial=0;
export class PropertyPicker extends OutlineMenu {
  open(trigger,items,source,onPick) {
    super.open(trigger,[],source);
    const menu=this.menu,doc=this.doc;menu.classList.add('ll-property-picker');menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Add property');
    menu.removeEventListener('keydown',this.key);
    const intro=doc.createElement('div');intro.className='ll-picker-intro';intro.textContent='Find a field…';menu.append(intro);
    const search=doc.createElement('input');search.type='search';search.placeholder='Find a property...';search.setAttribute('aria-label','Find a property');search.autocomplete='off';menu.append(search);
    const list=doc.createElement('div');list.className='ll-picker-results';list.id=`ll-property-results-${++serial}`;menu.append(list);search.setAttribute('aria-controls',list.id);
    const status=doc.createElement('div');status.className='ll-picker-status';status.setAttribute('aria-live','polite');menu.append(status);
    const draw=()=>{
      list.replaceChildren();const query=search.value.toLocaleLowerCase().trim();const filtered=items.filter(i=>`${i.label} ${i.property.label} ${i.property.key} ${i.tab??''} ${i.property.ui?.group??''}`.toLocaleLowerCase().includes(query));
      for(const active of [true,false]) {
        const group=filtered.filter(i=>i.active===active);if(!group.length)continue;
        const heading=doc.createElement('div');heading.className='ll-picker-group';heading.textContent=active?'Available fields':'Inactive for this selection';list.append(heading);
        for(const item of group){const button=doc.createElement('button');button.type='button';button.dataset.llAddField=item.property.key;button.setAttribute('aria-label',item.label);button.title=item.hint||`Show ${item.label}`;
          const name=doc.createElement('span');labelWithGlyph(name,item.property,item.label);button.append(name);
          const info=doc.createElement('small');info.className='ll-picker-hint';info.id=`ll-property-hint-${++serial}`;info.textContent=[item.property.ui?.help,item.hint].filter(Boolean).join(' ');button.append(info);button.setAttribute('aria-describedby',info.id);
          button.addEventListener('click',event=>{event.stopPropagation();this.close(false);onPick(item.property);});list.append(button);
        }
      }
      status.textContent=filtered.length?`${filtered.length} field${filtered.length===1?'':'s'}. Values are not changed until saved.`:'No additional fields match.';this.position();
    };
    search.addEventListener('input',draw);
    menu.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();this.close(true);return;}
      const fields=[...list.querySelectorAll('button')],inside=doc.activeElement===search,index=fields.indexOf(doc.activeElement);let target;
      if(event.key==='ArrowDown')target=inside?fields[0]:fields[index+1]??search;
      if(event.key==='ArrowUp')target=inside?fields.at(-1):index<=0?search:fields[index-1];
      if(event.key==='Home'&&!inside)target=fields[0];if(event.key==='End'&&!inside)target=fields.at(-1);
      if(event.key==='Tab'){
        if(event.shiftKey&&inside){event.preventDefault();this.close(true);}
        else if(!event.shiftKey&&doc.activeElement===(fields.at(-1)??search)){event.preventDefault();this.close(true);}
      }
      if(event.key==='Enter'&&inside){event.preventDefault();fields[0]?.click();}
      if(target){event.preventDefault();target.focus({preventScroll:true});}event.stopPropagation();
    });
    draw();search.focus({preventScroll:true});
  }
}
