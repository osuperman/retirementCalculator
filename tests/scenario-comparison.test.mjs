import test from 'node:test';
import assert from 'node:assert/strict';
import { scenarioChange, scenarioAges, scenarioStatus, roadShare } from '../src/ui/scenarioComparison.js';

const plan = (over = {}) => ({ valid:true, failed:false, baseExpenses:50000, end:1000000, ...over });
const say = (base, next) => scenarioChange(base, next, { value:s => s.end, money:v => `$${v}`, until:95 });

test('status separates lasting, close, short and unknown plans', () => {
  assert.equal(scenarioStatus(plan(), 250000), 'lasts');
  assert.equal(scenarioStatus(plan(), 249999), 'close');
  assert.equal(scenarioStatus(plan({ failed:true }), 900000), 'short');
  assert.equal(scenarioStatus(plan({ valid:false, failed:true }), 0), 'review');
});
test('change text never quotes a balance for a plan that runs short', () => {
  assert.match(say(plan(), plan({ end:1200000 })), /\$200000 more left at age 95/);
  assert.match(say(plan(), plan({ end:700000 })), /\$300000 less left/);
  assert.equal(say(plan(), plan({ failed:true, shortAge:83 })), 'With this change, you could have a shortfall at age 83.');
  assert.match(say(plan({ failed:true }), plan()), /Your plan could cover your bills through age 95, with \$1000000 left/);
  assert.match(say(plan({ failed:true }), plan({ failed:true, shortAge:88 })), /still have a shortfall at age 88/);
});

test('retired people are not offered a later retirement age', () => {
  assert.deepEqual(scenarioAges(64, 66, false), [64]);
    assert.deepEqual(scenarioAges(60, 60, true), [60]);
  assert.deepEqual(scenarioAges(60, 60, false, 7), [60, 62, 65]);
  assert.deepEqual(scenarioAges(60, 58, false), [59, 60, 62, 65]);
  assert.deepEqual(scenarioAges(60, 45, true), [57, 60, 62, 65]);
});

test('SR04 small roads place each age by its share of the plan', () => {
  // Ages 60 to 90 span 30 years, so 63 is 3 of 30 and 84 is 24 of 30.
  assert.equal(roadShare(60, 60, 90), 0);
  assert.equal(roadShare(63, 60, 90), 10);
  assert.equal(roadShare(84, 60, 90), 80);
  assert.equal(roadShare(90, 60, 90), 100);
  assert.equal(roadShare(95, 60, 90), 100);
  assert.equal(roadShare(55, 60, 90), 0);
  assert.equal(roadShare(90, 90, 90), 0);
});
