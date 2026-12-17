// State of the Sampling experiment (design V6): rolling, dice changes, statistics, subscriptions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExperiment, MAX_DICE } from '../../../template-modules/apps/lecturer-demo/app/experiment.js';

/** A random function that returns the given die faces (1 to 6) in order, repeating. */
function faces(...values) {
  let index = 0;
  return () => (values[index++ % values.length] - 0.5) / 6;
}

test('starts with two dice and no samples', () => {
  const state = createExperiment().snapshot();
  assert.equal(state.dice, 2);
  assert.equal(state.automatic, false);
  assert.equal(state.samples, 0);
  assert.equal(state.minSum, 2);
  assert.equal(state.maxSum, 12);
  assert.deepEqual(state.counts, new Array(11).fill(0));
  assert.equal(state.mean, null);
  assert.equal(state.deviation, null);
  assert.equal(state.expectedMean, 7);
  assert.ok(Math.abs(state.expectedDeviation - Math.sqrt(35 / 6)) < 1e-12);
});

test('gives the probability of every sum for the selected number of dice', () => {
  const experiment = createExperiment();
  const two = experiment.snapshot().expectedShares;
  assert.equal(two.length, 11);
  assert.ok(Math.abs(two[7 - 2] - 6 / 36) < 1e-12);
  assert.ok(Math.abs(two[2 - 2] - 1 / 36) < 1e-12);
  assert.ok(Math.abs(two.reduce((sum, share) => sum + share, 0) - 1) < 1e-12);
  experiment.setDice(1);
  assert.deepEqual(experiment.snapshot().expectedShares.map(share => share.toFixed(6)), new Array(6).fill((1 / 6).toFixed(6)));
  experiment.setDice(3);
  const three = experiment.snapshot().expectedShares;
  assert.ok(Math.abs(three[10 - 3] - 27 / 216) < 1e-12);
  assert.ok(Math.abs(three[18 - 3] - 1 / 216) < 1e-12);
});

test('records the sum of all dice for each roll', () => {
  const experiment = createExperiment({ random: faces(1, 1, 6, 6, 3, 4) });
  experiment.roll(3);
  const state = experiment.snapshot();
  assert.equal(state.samples, 3);
  assert.equal(state.counts[2 - state.minSum], 1);
  assert.equal(state.counts[12 - state.minSum], 1);
  assert.equal(state.counts[7 - state.minSum], 1);
  assert.equal(state.counts.reduce((sum, count) => sum + count, 0), 3);
});

test('reports the mean and the standard deviation of the recorded sums', () => {
  const experiment = createExperiment({ random: faces(1, 1, 6, 6) });
  experiment.roll(2);
  const state = experiment.snapshot();
  assert.equal(state.mean, 7);
  assert.equal(state.deviation, 5);
});

test('never records a face above six when the random source returns its upper bound', () => {
  const experiment = createExperiment({ random: () => 1 });
  experiment.setDice(1);
  experiment.roll(1);
  const state = experiment.snapshot();
  assert.equal(state.counts[6 - state.minSum], 1);
  assert.equal(state.counts.length, 6);
});

test('clears the samples when the number of dice changes', () => {
  const experiment = createExperiment({ random: faces(2, 5) });
  experiment.roll(10);
  experiment.setDice(3);
  const state = experiment.snapshot();
  assert.equal(state.dice, 3);
  assert.equal(state.samples, 0);
  assert.equal(state.mean, null);
  assert.equal(state.minSum, 3);
  assert.equal(state.maxSum, 18);
  assert.equal(state.counts.length, 16);
  assert.equal(state.expectedMean, 10.5);
});

test('keeps the samples when the same number of dice is selected again', () => {
  const experiment = createExperiment({ random: faces(2, 5) });
  experiment.roll(4);
  experiment.setDice(2);
  assert.equal(experiment.snapshot().samples, 4);
});

test('rejects a number of dice outside one to the maximum and keeps its state', () => {
  const experiment = createExperiment({ random: faces(3) });
  experiment.roll(2);
  for (const value of [0, MAX_DICE + 1, 1.5, '2', null]) {
    assert.throws(() => experiment.setDice(value), RangeError);
  }
  assert.equal(experiment.snapshot().dice, 2);
  assert.equal(experiment.snapshot().samples, 2);
});

test('rejects a roll count that is not a positive whole number', () => {
  const experiment = createExperiment();
  for (const value of [0, -1, 2.5, '3']) assert.throws(() => experiment.roll(value), RangeError);
  assert.equal(experiment.snapshot().samples, 0);
});

test('reset clears the samples and keeps the dice and automatic rolling', () => {
  const experiment = createExperiment({ random: faces(4) });
  experiment.setDice(3);
  experiment.setAutomatic(true);
  experiment.roll(5);
  experiment.reset();
  const state = experiment.snapshot();
  assert.equal(state.samples, 0);
  assert.equal(state.dice, 3);
  assert.equal(state.automatic, true);
});

test('notifies subscribers once per change with the new state', () => {
  const experiment = createExperiment({ random: faces(1) });
  const seen = [];
  const unsubscribe = experiment.subscribe(state => seen.push(state.samples));
  experiment.roll(100);
  experiment.roll(1);
  assert.deepEqual(seen, [100, 101]);
  unsubscribe();
  experiment.roll(1);
  assert.deepEqual(seen, [100, 101]);
});

test('notifies about automatic rolling only when it changes', () => {
  const experiment = createExperiment();
  let calls = 0;
  experiment.subscribe(() => { calls += 1; });
  experiment.setAutomatic(true);
  experiment.setAutomatic(true);
  experiment.setAutomatic(false);
  assert.equal(calls, 2);
});

test('a failing subscriber does not stop the others', () => {
  const experiment = createExperiment({ random: faces(1) });
  let reached = false;
  experiment.subscribe(() => { throw new Error('view failed'); });
  experiment.subscribe(() => { reached = true; });
  experiment.roll(1);
  assert.equal(reached, true);
  assert.equal(experiment.snapshot().samples, 1);
});

test('hands out copies of its state', () => {
  const experiment = createExperiment({ random: faces(1) });
  experiment.roll(1);
  const state = experiment.snapshot();
  state.counts[0] = 99;
  state.samples = 99;
  assert.equal(experiment.snapshot().counts[0], 1);
  assert.equal(experiment.snapshot().samples, 1);
});

test('keeps the actual faces in order, even when two sums match', () => {
  const run = createExperiment({ random: faces(3, 4, 5, 2) });
  run.roll(2);
  const { rolls } = run.snapshot();
  assert.deepEqual(rolls, [[3, 4], [5, 2]]);
  rolls.pop();
  assert.throws(() => { rolls[0][0] = 1; }, TypeError);
  assert.deepEqual(run.snapshot().rolls, [[3, 4], [5, 2]]);
  run.setDice(3);
  assert.deepEqual(run.snapshot().rolls, []);
});

test('a partial last batch stops at 300 and reset starts a fresh run', () => {
  let draws = 0;
  const run = createExperiment({ random: () => { draws += 1; return 0; } });
  run.setAutomatic(true);
  run.roll(275);
  run.roll(100);
  run.setAutomatic(true);
  run.roll();
  const state = run.snapshot();
  assert.equal(draws, 600);
  assert.equal(state.samples, 300);
  assert.equal(state.counts[0], 300);
  assert.equal(state.rolls.length, 300);
  assert.equal(state.mean, 2);
  assert.equal(state.automatic, false);
  run.reset();
  run.roll();
  assert.deepEqual(run.snapshot().rolls, [[1, 1]]);
});
