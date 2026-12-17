// Negative fixture: every line below must be reported by the boundary check.
import { render } from 'preact';
import '../../../../../template-modules/apps/lecturer-demo/app/experiment.js';
export { helper } from '/absolute/helper.js';
const lazy = name => import(name);
const chart = await import('https://cdn.example.org/chart.js');
fetch('./samples.json');
new WebSocket('wss://example.org/live');
