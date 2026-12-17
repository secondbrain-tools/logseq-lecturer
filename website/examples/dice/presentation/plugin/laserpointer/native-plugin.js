import './laserpointer.js';
const deck=window.LecturerDeck;
if(!deck)throw Error('NATIVE_DECK_REQUIRED');
const plugin=globalThis.RevealLaserpointer();
deck.registerPlugin(plugin.id,plugin);
