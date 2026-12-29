// Screenshots of the generated Presentation of the tour, taken in Chromium at
// the native size of the deck.
import path from 'node:path';
import { withDeck } from './deck.mjs';
import { selects } from './manifest.mjs';

/**
 * The Presentation scenes. `slide` is the title of the Slide to show; `before`
 * names an action on the page that runs before the screenshot.
 */
export const PRESENTATION_SCENES = [
  { file: 'dice-speaker.png', lecture: 'Logseq Lecturer in 18 slides', slide: 'Imagine teaching a lesson with two dice', speaker: true, scene: 'Speaker view with the voting prompt, the upcoming experiment and notes' },
  { file: 'dice-slide.png', lecture: 'Logseq Lecturer in 18 slides', slide: 'Which sum came up most?', before: 'roll', controls: 'Roll the dice', batches: 1, scene: 'The complete histogram Slide in the short tour after 100 rolls' },
  { file: 'preview-title.png', slide: 'Logseq Lecturer tour', scene: 'The title Slide of the tour' },
  { file: 'preview-slide.png', slide: 'Columns', scene: 'A Slide of the tour with the layout Columns' },
  { file: 'preview-experiment.png', slide: 'The same samples on another Slide', before: 'roll', scene: 'The histogram of the demonstration App after 300 samples' },
];

/**
 * A random source with a fixed sequence, so that the samples of the
 * demonstration App are the same in every capture (mulberry32).
 */
const FIXED_RANDOM = `(() => { let state = 20261212; Math.random = () => { state = (state + 0x6D2B79F5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();`;

async function show(page, title) {
  const found = await page.evaluate(async wanted => {
    const index = window.LecturerDeck.getSlides().findIndex(slide => slide.querySelector('.pub-slide-title')?.textContent.trim() === wanted);
    if (index < 0) return false;
    window.LecturerDeck.slide(index);
    await new Promise(resolve => setTimeout(resolve, 1200));
    await Promise.all([...window.LecturerDeck.getCurrentSlide().querySelectorAll('img')].map(image => image.decode().catch(() => {})));
    return true;
  }, title);
  if (!found) throw new Error(`The Presentation has no Slide "${title}".`);
}

/** Takes the Presentation scenes from the generated tour and returns `[{file, scene, surface, data}]`. */
export async function capturePresentation(publications, { only = null, log = () => {} } = {}) {
  const scenes = PRESENTATION_SCENES.filter(scene => selects(only, scene.file));
  const captures = [];
  const titleOf = scene => scene.lecture ?? 'Logseq Lecturer tour';
  for (const title of new Set(scenes.map(titleOf))) {
    const tour = publications.find(publication => publication.title === title);
    if (!tour) throw new Error(`The generated Lectures do not contain "${title}".`);
    await withDeck(path.join(tour.directory, 'presentation'), async ({ page }) => {
      for (const scene of scenes.filter(item => titleOf(item) === title)) {
        log(`Scene ${scene.file}`);
        if (scene.before === 'roll') {
          await show(page, scene.controls ?? 'A program inside a Slide');
          const roll = page.locator('section.present button', { hasText: 'Roll 100' }).first();
          for (let click = 0; click < (scene.batches ?? 3); click += 1) await roll.click();
        }
        await show(page, scene.slide);
        await page.mouse.move(2, 2);
        let target = page;
        if (scene.speaker) {
          [target] = await Promise.all([page.waitForEvent('popup', { timeout: 10000 }), page.keyboard.press('s')]);
          await target.locator('.speaker-controls-notes .value').getByText(/Take a vote/).waitFor({ timeout: 10000 });
          for (const [id, heading] of [['current-slide', scene.slide], ['upcoming-slide', 'Roll the dice']]) {
            const frame = target.frameLocator('#' + id + ' iframe');
            const slide = frame.locator('section.present').filter({ hasText: heading });
            await slide.waitFor({ timeout: 10000 });
            if (id === 'upcoming-slide') await slide.getByRole('button', { name: 'Roll 100', exact: true }).waitFor({ timeout: 10000 });
            await slide.evaluate(async element => {
              await document.fonts.ready;
              await Promise.all([...element.querySelectorAll('img')].map(image => image.decode()));
            });
          }
          await target.evaluate(() => document.fonts.ready);
          // Both previews change slides after the notes window connects.
          await target.waitForTimeout(1200);
        }
        captures.push({ file: scene.file, scene: scene.scene, surface: 'presentation', data: await target.screenshot() });
        if (scene.speaker) await target.close();
      }
    }, { init: FIXED_RANDOM });
  }
  return captures;
}
