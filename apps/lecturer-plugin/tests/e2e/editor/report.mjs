/** Per-launch summaries and matched differences. Keep individual timings visible. */
import fs from 'node:fs';
import assert from 'node:assert/strict';

function median(values) {
  const x = values.toSorted((a, b) => a - b);
  return (x[Math.floor(x.length / 2)] + x[Math.floor((x.length - 1) / 2)]) / 2;
}

function launch(record, page) {
  const phase = (kind) => record.rows.find((row) => row.page === page && row.what === kind);
  const keys = phase('edit')
    .keys.filter((k) => k.key.length === 1)
    .map((k) => k.second)
    .sort((a, b) => a - b);
  const structure = phase('structure');
  assert.ok(structure.verified && keys.length === 25 && keys.every(Number.isFinite));
  const [enter, first, back, second, again] = structure.actions.map((a) => a.frame);
  return {
    startup: record.restore,
    medianKey: median(keys),
    p95Key: keys[Math.ceil(0.95 * keys.length) - 1],
    enter,
    indent: median([first, second]),
    secondIndent: second,
    outdent: median([back, again]),
    task: structure.TaskDuration,
    scroll: phase('scroll').ms,
    open: phase('open').open,
    controls: phase('open').controlsAt,
    allVisible: phase('open').allVisibleAt,
    returnOpen: phase('reopen')?.open,
    returnControls: phase('reopen')?.controlsAt,
  };
}

const records = process.argv
  .slice(2)
  .map((file) => JSON.parse(fs.readFileSync(file)))
  .sort((a, b) => a.run - b.run);
assert.ok(records.length && records.length % 3 === 0);
const names = records[0].rows.filter((row) => row.what === 'edit').map((row) => row.page);
assert.ok(names.length);
const power = records[0].power[0];
for (const [i, r] of records.entries()) {
  assert.equal(r.run, i);
  assert.equal(r.exploratory, records[0].exploratory);
  assert.ok(!r.noStartup);
  if (r.mode !== 'off') assert.equal(r.plugin[0], records.find((other) => other.mode === r.mode).plugin[0]);
  assert.ok(r.complete && !r.proof && r.power.every((p) => p[0] === power[0] && p[1] === power[1]));
  assert.deepEqual(r.screen, records[0].screen);
  assert.deepEqual(r.host.slice(0, 2), records[0].host.slice(0, 2));
}
for (const page of names) {
  const sets = [];
  for (let i = 0; i < records.length; i += 3) {
    const group = Object.fromEntries(records.slice(i, i + 3).map((r) => [r.mode, launch(r, page)]));
    assert.ok(group.on && group.off && group.baseline);
    sets.push(group);
  }
  const metrics = Object.keys(sets[0].on).filter((k) =>
    sets.every((g) => Number.isFinite(g.on[k]) && Number.isFinite(g.baseline[k]))
  );
  const differences = Object.fromEntries(
    metrics.map((key) => [
      key,
      {
        candidateMinusAbsent: sets.every((g) => Number.isFinite(g.off[key]))
          ? median(sets.map((g) => g.on[key] - g.off[key]))
          : null,
        absentRange: sets.every((g) => Number.isFinite(g.off[key]))
          ? Math.max(...sets.map((g) => g.off[key])) - Math.min(...sets.map((g) => g.off[key]))
          : null,
        candidateMinusBaseline: median(sets.map((g) => g.on[key] - g.baseline[key])),
      },
    ])
  );
  const taskPercent = median(sets.map((g) => 100 * (g.on.task / g.off.task - 1)));
  console.log(
    JSON.stringify(
      { page, power, exploratory: records[0].exploratory, sets, differences, taskPercent },
      null,
      2
    )
  );
}
