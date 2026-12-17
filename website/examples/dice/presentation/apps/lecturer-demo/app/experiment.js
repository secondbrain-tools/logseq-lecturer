// The Sampling experiment: sums of repeated dice rolls. This module is the App's
// state. It uses neither the document nor timers, so that it runs in any
// JavaScript host and a test can supply the random source.

export const MAX_DICE = 3;
export const MAX_SAMPLES = 300;
const FACES = 6;
// One fair die has a mean of 3.5 and a variance of 35/12.
const FACE_MEAN = (FACES + 1) / 2;
const FACE_VARIANCE = (FACES * FACES - 1) / 12;

/** Probability of each sum from `dice` to `dice * 6`, in that order. */
function sumShares(dice) {
  let shares = [1];
  for (let die = 0; die < dice; die += 1) {
    const next = new Array(shares.length + FACES - 1).fill(0);
    shares.forEach((share, index) => {
      for (let face = 0; face < FACES; face += 1) next[index + face] += share / FACES;
    });
    shares = next;
  }
  return shares;
}

export function createExperiment({ random = Math.random } = {}) {
  let dice = 2;
  let automatic = false;
  let counts = emptyCounts(dice);
  let expectedShares = sumShares(dice);
  const rolls = [];
  let total = 0;
  let squares = 0;
  const listeners = new Set();

  function emptyCounts(count) {
    return new Array(count * (FACES - 1) + 1).fill(0);
  }

  function clear() {
    counts = emptyCounts(dice);
    rolls.length = 0;
    total = 0;
    squares = 0;
  }

  function snapshot() {
    const samples = rolls.length;
    const mean = samples ? total / samples : null;
    return {
      dice,
      automatic,
      samples,
      rolls: rolls.slice(),
      minSum: dice,
      maxSum: dice * FACES,
      counts: counts.slice(),
      mean,
      // Deviation of the recorded sums themselves, not an estimate for further rolls.
      deviation: samples ? Math.sqrt(Math.max(0, squares / samples - mean * mean)) : null,
      expectedMean: dice * FACE_MEAN,
      expectedDeviation: Math.sqrt(dice * FACE_VARIANCE),
      expectedShares: expectedShares.slice(),
    };
  }

  function notify() {
    const state = snapshot();
    for (const listener of [...listeners]) {
      // One view that fails to draw must not stop the other occurrences.
      try {
        listener(state);
      } catch (error) {
        console.error('Sampling experiment: a view could not update', error);
      }
    }
  }

  return {
    snapshot,

    setDice(count) {
      if (!Number.isInteger(count) || count < 1 || count > MAX_DICE) {
        throw new RangeError(`The number of dice must be a whole number from 1 to ${MAX_DICE}.`);
      }
      if (count === dice) return;
      // Sums of a different number of dice belong to a different distribution.
      dice = count;
      expectedShares = sumShares(dice);
      clear();
      notify();
    },

    roll(times = 1) {
      if (!Number.isInteger(times) || times < 1) {
        throw new RangeError('The number of rolls must be a positive whole number.');
      }
      if (rolls.length === MAX_SAMPLES) return;
      const count = Math.min(times, MAX_SAMPLES - rolls.length);
      for (let index = 0; index < count; index += 1) {
        const faces = [];
        let sum = 0;
        for (let die = 0; die < dice; die += 1) {
          const face = 1 + Math.min(FACES - 1, Math.floor(random() * FACES));
          faces.push(face);
          sum += face;
        }
        rolls.push(Object.freeze(faces));
        counts[sum - dice] += 1;
        total += sum;
        squares += sum * sum;
      }
      if (rolls.length === MAX_SAMPLES) automatic = false;
      notify();
    },

    reset() {
      clear();
      notify();
    },

    setAutomatic(on) {
      const next = Boolean(on) && rolls.length < MAX_SAMPLES;
      if (next === automatic) return;
      automatic = next;
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
