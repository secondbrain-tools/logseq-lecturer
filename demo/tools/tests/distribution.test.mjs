import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExperiment } from '../../../template-modules/apps/lecturer-demo/app/experiment.js';
import { compareRolls, predictionRange } from '../../../template-modules/apps/lecturer-demo/app/distribution.js';

test('a prefix counts only the recorded throws up to its cursor', () => {
  const values = [1,6, 2,4, 3,3];
  const experiment = createExperiment({ random: () => (values.shift() - .5) / 6 });
  experiment.roll(3);
  const state = experiment.snapshot();
  assert.deepEqual(compareRolls(state,0).leaders,[]);
  assert.deepEqual(compareRolls(state,1).leaders,[7]);
  assert.deepEqual(compareRolls(state,2).leaders,[6,7]);
  const all = compareRolls(state,3);
  assert.deepEqual(all.leaders,[6]);
  assert.deepEqual(all.bins.map(bin => bin.count),state.counts);
  assert.equal(all.bins[4].share,2/3);
  assert.ok(Math.abs(all.bins[5].expected - .5)<1e-12);
  assert.deepEqual(experiment.snapshot(), state);
});

test('the most probable outcomes account for ties and the number of dice', () => {
  const e = createExperiment();
  for (const [n, best] of [[1,[1,2,3,4,5,6]], [2,[7]], [3,[10,11]]]) {
    e.setDice(n);
    assert.deepEqual(compareRolls(e.snapshot(),0).favorites,best);
  }
});

test('central 95% binomial count ranges use integer quantiles, including rare sums', () => {
  assert.deepEqual(predictionRange(1,1/6),[0,1]);
  assert.deepEqual(predictionRange(100,1/6),[10,24]);
  assert.deepEqual(predictionRange(300,1/6),[38,63]);
  assert.deepEqual(predictionRange(300,1/216),[0,4]);
});
