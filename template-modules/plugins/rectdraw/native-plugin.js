import './rectdraw.js';
const deck=window.LecturerDeck;
if(!deck)throw Error('NATIVE_DECK_REQUIRED');
const plugin=globalThis.RevealRectdraw();
deck.registerPlugin(plugin.id,plugin);
