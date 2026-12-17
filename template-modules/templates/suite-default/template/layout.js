/* Viewport decoration and footer behavior; Lecturer owns the Reveal instance.
   The deck footer shows the three footer texts that Publishing wrote on the current Slide. */
function updateFrame(event) {
  const {slide, deck} = event.detail;
  if (!slide) return;
  const root = deck.getRevealElement();
  const edge = root.querySelector('[data-theme-edges]');
  const hideDecoration = slide.dataset.slideType === 'title' || slide.dataset.hideChrome === 'true';
  if (edge) edge.hidden = hideDecoration;
  // The area around the Slide, the decoration and the footer take the variant of the Slide.
  const variant = slide.dataset.slideVariant ?? 'standard';
  document.body.dataset.frameVariant = variant;
  if (edge) edge.dataset.slideVariant = variant;
  const hidden = hideDecoration || slide.dataset.hideFooter === 'true';
  const footer = root.querySelector('[data-template-footer]');
  if (!footer) return;
  footer.hidden = hidden;
  footer.dataset.slideVariant = variant;
  for (const [side, value] of [['left', slide.dataset.footerLeft], ['center', slide.dataset.footerCenter], ['right', slide.dataset.footerRight]]) {
    const text = footer.querySelector('.' + side);
    if (text) text.textContent = value ?? '';
  }
}
/* Publish the scale and the offsets of the slide canvas for the footer. The
   canvas is centred in the Reveal element (config width x height times scale). */
function updateCanvas(deck) {
  const root = deck.getRevealElement();
  const {width, height} = deck.getConfig();
  const scale = deck.getScale();
  if (!(scale > 0)) return;
  const horizontal = (root.clientWidth - width * scale) / 2;
  const vertical = (root.clientHeight - height * scale) / 2;
  root.style.setProperty('--suite-canvas-scale', String(scale));
  root.style.setProperty('--suite-canvas-left', horizontal + 'px');
  root.style.setProperty('--suite-canvas-right', horizontal + 'px');
  root.style.setProperty('--suite-canvas-bottom', vertical + 'px');
}
let canvasDeck;
function watchCanvas(event) {
  const {deck} = event.detail;
  updateCanvas(deck);
  if (canvasDeck === deck) return;
  canvasDeck = deck;
  deck.on('resize', () => updateCanvas(deck));
}
window.addEventListener('lecturer-ready', watchCanvas);
window.addEventListener('lecturer-ready', updateFrame);
window.addEventListener('lecturer-slide-change', updateFrame);
if (window.LecturerDeck?.isReady()) {
  const ready = {detail: {deck: window.LecturerDeck, slide: window.LecturerDeck.getCurrentSlide()}};
  watchCanvas(ready);
  updateFrame(ready);
}
let timer;
function showCursor() {
  clearTimeout(timer);
  document.body.classList.remove('cursor-hidden');
  timer = setTimeout(() => {
    if (!document.activeElement?.matches('input,textarea,select,button,[contenteditable="true"]')) document.body.classList.add('cursor-hidden');
  }, 2000);
}
for (const event of ['mousemove','mousedown','wheel','keydown','touchstart']) window.addEventListener(event, showCursor, {passive: true});
window.addEventListener('pagehide', () => clearTimeout(timer), {once: true});
showCursor();
