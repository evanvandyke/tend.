import assert from 'node:assert/strict';
import test from 'node:test';
import { getRecentlyClosedTasks, type ModuleTaskTemplate } from './index';
import { lawnUtahModule } from './lawn-utah';

const aprilSlugs = [
  'sprinkler-startup', 'begin-mowing', 'fertilizer-1-early-spring', 'begin-watering', 'begin-edging',
];

const lawnCases = [
  { date: new Date(2026, 4, 16), name: 'May 16', expected: aprilSlugs },
  {
    date: new Date(2026, 11, 9), name: 'Dec 9',
    expected: ['clean-store-tools', 'leaf-cleanup', 'fertilizer-5-winterizer', 'final-mow'],
  },
  {
    date: new Date(2026, 2, 10), name: 'Mar 10',
    expected: ['minimize-traffic', 'avoid-salt', 'plan-next-season'],
  },
  { date: new Date(2026, 4, 1), name: 'May 1', expected: aprilSlugs },
  {
    date: new Date(2026, 6, 15), name: 'Jul 15',
    expected: ['fertilizer-2-catchup', 'adjust-watering-heat'],
  },
];

for (const { date, name, expected } of lawnCases) {
  test(`lawn windows on ${name} are ordered by closing day, then template order`, () => {
    const results = getRecentlyClosedTasks(date, lawnUtahModule.tasks);
    assert.deepEqual(results.map(({ task }) => task.slug), expected);
    for (const { task, closedOn } of results) {
      const { month, day } = task.windowEnd!;
      assert.deepEqual(closedOn, new Date(2026, month - 1, day));
    }
  });
}

const autumnTask: ModuleTaskTemplate = {
  slug: 'autumn', kind: 'seasonal', title: 'Autumn task', content: '',
  windowStart: { month: 10, day: 1 }, windowEnd: { month: 10, day: 31 },
};

test('the last window day is still open, including late in the evening', () => {
  assert.deepEqual(getRecentlyClosedTasks(new Date(2026, 9, 31, 23, 59), [autumnTask], 400), []);
});

test('counts local calendar days across the autumn clock change', () => {
  for (const daysAgo of [1, 30, 31]) {
    const today = new Date(2026, 9, 31 + daysAgo, 23, 59);
    const results = getRecentlyClosedTasks(today, [autumnTask]);
    assert.deepEqual(results, daysAgo <= 30 ? [{ task: autumnTask, closedOn: new Date(2026, 9, 31) }] : []);
  }
});

test('January includes the previous December and excludes open winter windows', () => {
  const decemberTask = { ...autumnTask, windowEnd: { month: 12, day: 28 } };
  const winterTask = lawnUtahModule.tasks.find((task) => task.slug === 'minimize-traffic')!;
  const results = getRecentlyClosedTasks(new Date(2027, 0, 3), [winterTask, decemberTask], 400);
  assert.deepEqual(results, [{ task: decemberTask, closedOn: new Date(2026, 11, 28) }]);
});

test('leap day counts toward the 30-day lookback for February 28 winter tasks', () => {
  const expected = ['minimize-traffic', 'avoid-salt', 'plan-next-season'].map((slug) => ({
    slug, closedOn: new Date(2028, 1, 28),
  }));
  for (const today of [new Date(2028, 1, 29), new Date(2028, 2, 1), new Date(2028, 2, 29)]) {
    const results = getRecentlyClosedTasks(today, lawnUtahModule.tasks);
    assert.deepEqual(results.map(({ task, closedOn }) => ({ slug: task.slug, closedOn })), expected);
  }
  assert.deepEqual(getRecentlyClosedTasks(new Date(2028, 2, 30), lawnUtahModule.tasks), []);
});

test('templates need both window bounds', () => {
  const tasks = [
    { ...autumnTask, windowStart: undefined },
    { ...autumnTask, windowEnd: undefined },
    { ...autumnTask, windowStart: undefined, windowEnd: undefined },
  ];
  assert.deepEqual(getRecentlyClosedTasks(new Date(2026, 10, 1), tasks), []);
});

test('a custom lookback includes its last day', () => {
  const today = new Date(2026, 10, 7);
  assert.deepEqual(getRecentlyClosedTasks(today, [autumnTask], 6), []);
  assert.deepEqual(getRecentlyClosedTasks(today, [autumnTask], 7), [
    { task: autumnTask, closedOn: new Date(2026, 9, 31) },
  ]);
});
