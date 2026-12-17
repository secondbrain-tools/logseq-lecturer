import definition from '../config/schema.js';
import styles from '../config/styles.js';
import { resolveSchema, identity } from './model.js';
import { compileCss } from './style-engine.js';
const schema = await resolveSchema(definition);
const tone = document.getElementById('kind');
for (const choice of schema.properties.find(p=>p.key==='tone').choices) {
  if (!choice.legacy) tone.add(new Option(choice.label, choice.key));
}
tone.value = 'warning';
const nodes = [];
for (const element of document.querySelectorAll('[data-key]')) {
  const key=element.dataset.key, uuid=await identity('preview:' + key);
  element.setAttribute('blockid',uuid); nodes.push({uuid,tagKeys:[['callout','question','exercise'].includes(key)?'block':key],key,values:{}});
}
function update() {
  for (const node of nodes) {
    if (node.key === 'callout') node.values = {view:'callout',tone:tone.value};
    if (node.key === 'question' || node.key === 'exercise') node.values = {view:'card',tone:node.key};
    if (node.key === 'slide') node.values = {
      slide_type:document.getElementById('slide-type').value,
      visibility:document.getElementById('visibility').value
    };
  }
  document.getElementById('compiled-styles').textContent = compileCss(nodes,schema,styles,{showLabels:document.getElementById('labels').checked});
}
for (const input of document.querySelectorAll('select,input')) input.addEventListener('change',update);
update();
