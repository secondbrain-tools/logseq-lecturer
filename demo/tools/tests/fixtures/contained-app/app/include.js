// Positive fixture: sibling imports and an XML namespace name are allowed.
import { value } from './value.js';
import './nested/extra.js';
export const namespace = 'http://www.w3.org/2000/svg';
export const lazy = () => import('./value.js');
export { value };
