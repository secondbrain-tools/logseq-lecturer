import './scalemenu.js';
const deck=window.LecturerDeck;
if(!deck)throw Error('NATIVE_DECK_REQUIRED');
const plugin=globalThis.RevealScalemenu();
deck.registerPlugin(plugin.id,plugin);
