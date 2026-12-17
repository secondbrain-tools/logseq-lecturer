import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import definition from '../config/schema.js';
import styles from '../config/styles.js';
import { resolveSchema } from '../src/model.js';
import { validateStyles } from '../src/style-engine.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let files = 0;
for (const dir of ['src','config','scripts','tests']) for (const name of await fs.readdir(path.join(root,dir))) {
  if (!/\.(m?js)$/.test(name)) continue;
  execFileSync(process.execPath, ['--check', path.join(root,dir,name)], { stdio:'inherit' }); files++;
}
const schema = await resolveSchema(definition); validateStyles(styles, schema);
const identities = [...schema.tags.map(t => t.uuid), ...schema.properties.flatMap(p => (p.choices ?? []).map(c => c.uuid))];
if (new Set(identities).size !== identities.length) throw new Error('Duplicate schema identity.');
console.log(`Checked ${files} JavaScript files. Valid schema: ${schema.tags.length} tags, ${schema.properties.length} properties, ${identities.length - schema.tags.length} choices.`);
