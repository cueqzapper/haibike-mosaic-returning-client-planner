// node --test
const test = require('node:test'), A = require('node:assert/strict'), P = require('./planner.js');
const ex = P.parse('# x\nA1, 15, active, 0, 11\nP1, 2, paused, 6, 3\nP2, 2, paused, 8, 3\nP3, 1, paused, ?, 3\n');
const rows = P.plan(1200, ex, 12);
test('safe hours', () => A.deepEqual(rows.map((r) => r.safe), [300, 300, 300, 180, 180, 60, 60, 180, 180, 300, 300, 300]));
test('free says yes, safe names the week', () => { A.equal(P.firstConflict(rows, 120, 0, 9, 'free'), null); A.equal(P.firstConflict(rows, 120, 0, 9, 'safe'), 5); });
test('shorter promise fits', () => A.equal(P.firstConflict(rows, 120, 0, 4, 'safe'), null));
test('unknown date only in worst case', () => A.equal(rows[0].safe - rows[0].worst, 60));
test('sum is the capacity', () => rows.forEach((r) => A.equal(r.confirmed + r.returning + r.unknown + r.worst, 1200)));
test('short plan is an error', () => A.throws(() => P.firstConflict(rows, 60, 0, 12, 'safe'), /shorter/));
test('end week is included', () => A.deepEqual(P.plan(100, P.parse('a,1,active,1,2'), 4).map((r) => r.confirmed), [0, 60, 60, 0]));
test('past deadline counts nothing', () => A.equal(P.plan(100, P.parse('a,1,paused,-1,2'), 2)[0].returning, 0));
test('overbooking stays negative', () => A.equal(P.plan(30, P.parse('a,1,active,0,0'), 1)[0].free, -30));
test('duplicate refs', () => A.throws(() => P.plan(100, P.parse('a,1,active,0,1\na,1,paused,3,1'), 4), /duplicate/));
test('bad lines name the line', () => {
  for (const l of ['a,1,active,0', 'a,x,active,0,1', 'a,1,resting,0,1', 'a,1,paused,,1', 'a,1,active,0.5,1', 'a,-1,active,0,1']) A.throws(() => P.parse('# c\n' + l), /line 2/, l);
});
test('zero hours and reversed weeks', () => { A.throws(() => P.plan(1, P.parse('a,0,active,0,1'), 2)); A.throws(() => P.plan(1, P.parse('a,1,active,2,1'), 2)); });
