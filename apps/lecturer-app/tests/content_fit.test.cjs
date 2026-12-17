// Pure distribution rules of Fit slide content (slide-content-fitting, design V5).
const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');

const { distribute } = require(path.resolve(__dirname, '../app/renderer/resources/runtime/content-fit.js'));

const close = (actual, expected, tolerance = 0.5) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
const m = (mode, preferred, minimum = 0, maximum) => ({ mode, preferred, minimum, ...(maximum === undefined ? {} : { maximum }) });

test('content that fits and has no Fill media stays unchanged', () => {
  const result = distribute(700, 500, [m('fit', 200, 50), m('off', 100)]);
  assert.deepEqual(result.heights, [200, 100]);
  assert.equal(result.residual, 0);
});

test('one Fit to slide medium absorbs the whole overflow', () => {
  const result = distribute(714, 900, [m('fit', 420, 170)]);
  close(result.heights[0], 234);
  assert.equal(result.residual, 0);
});

test('two Fit to slide media give up height in proportion to their budgets', () => {
  const result = distribute(1000, 1150, [m('fit', 300, 100), m('fit', 200, 100)]);
  close(result.heights[0], 200);
  close(result.heights[1], 150);
  assert.equal(result.residual, 0);
});

test('overflow larger than every budget stops at the minimums and reports the rest', () => {
  const result = distribute(714, 1075, [m('fit', 420, 178.5)]);
  close(result.heights[0], 178.5);
  close(result.residual, 1075 - 714 - (420 - 178.5));
});

test('Fill media share free height equally', () => {
  const result = distribute(1000, 600, [m('fill', 100, 50), m('fill', 150, 50)]);
  close(result.heights[0], 300);
  close(result.heights[1], 350);
  assert.equal(result.residual, 0);
});

test('Fill media also shrink when the box overflows, alongside Fit to slide media', () => {
  const result = distribute(500, 700, [m('fill', 300, 100), m('fit', 300, 100)]);
  close(result.heights[0], 200);
  close(result.heights[1], 200);
});

test('free height is not given to Fit to slide or Off media', () => {
  const result = distribute(1000, 600, [m('fit', 200, 50), m('off', 100)]);
  assert.deepEqual(result.heights, [200, 100]);
});

test('a minimum at or above the preferred height leaves the medium unchanged', () => {
  const result = distribute(500, 800, [m('fit', 240, 320)]);
  assert.deepEqual(result.heights, [240]);
  assert.equal(result.residual, 300);
});

test('Off media never change', () => {
  const result = distribute(500, 800, [m('off', 400, 0), m('fit', 100, 50)]);
  assert.equal(result.heights[0], 400);
  close(result.heights[1], 50);
  close(result.residual, 250);
});

test('no media leaves the overflow as residual', () => {
  assert.deepEqual(distribute(500, 650, []), { heights: [], residual: 150 });
});

test('invalid numbers and modes are rejected', () => {
  for (const args of [
    [Number.NaN, 100, []], [500, -1, []], [500, Infinity, []],
    [500, 600, [m('fit', Number.NaN, 0)]], [500, 600, [m('fit', 100, -5)]],
    [500, 600, [m('stretch', 100, 0)]],
  ]) assert.throws(() => distribute(...args), RangeError);
});

test('Fill media stop at their maximum and pass the rest to the others', () => {
  const result = distribute(1000, 600, [m('fill', 300, 50, 350), m('fill', 300, 50)]);
  assert.deepEqual(result.heights, [350, 650]);
  assert.equal(result.residual, 0);
});

test('free height beyond every maximum stays unused', () => {
  const result = distribute(1000, 600, [m('fill', 388, 100, 388)]);
  assert.deepEqual(result.heights, [388]);
});

test('invalid maxima are rejected', () => {
  assert.throws(() => distribute(500, 400, [m('fill', 100, 0, Number.NaN)]), RangeError);
});

test('random cases respect minimums, conserve the reduction and are idempotent', () => {
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const modes = ['off', 'fit', 'fill'];
  for (let i = 0; i < 500; i++) {
    const media = Array.from({ length: 1 + Math.floor(random() * 4) }, () => {
      const preferred = 20 + random() * 500;
      // Half of the media are limited by their column width.
      return m(modes[Math.floor(random() * 3)], preferred, random() * 600, random() < 0.5 ? undefined : preferred + random() * 300);
    });
    const box = 200 + random() * 800, content = 100 + random() * 1500;
    const result = distribute(box, content, media);
    const change = result.heights.reduce((sum, h, k) => sum + h - media[k].preferred, 0);
    media.forEach((medium, k) => {
      if (medium.mode === 'off') assert.equal(result.heights[k], medium.preferred);
      if (result.heights[k] < medium.preferred) close(Math.max(result.heights[k], medium.minimum), result.heights[k], 1e-6);
    });
    if (content > box) {
      const budget = media.reduce((sum, x) => sum + (x.mode === 'off' ? 0 : Math.max(0, x.preferred - x.minimum)), 0);
      close(-change, Math.min(content - box, budget), 1e-6);
      close(result.residual, content - box + change, 1e-6);
    } else {
      assert.equal(result.residual, 0);
      // Fill media take the free height up to their maxima, never beyond.
      const headroom = media.reduce((sum, x) => sum + (x.mode === 'fill' ? (x.maximum ?? Infinity) - x.preferred : 0), 0);
      close(change, Math.min(box - content, headroom), 1e-6);
      media.forEach((x, k) => assert.ok(result.heights[k] <= (x.maximum ?? Infinity) + 1e-6));
    }
    // Applying the result again changes nothing.
    const again = distribute(box, content + change, media.map((x, k) => ({ ...x, preferred: result.heights[k] })));
    again.heights.forEach((h, k) => close(h, result.heights[k], 1e-6));
  }
});
