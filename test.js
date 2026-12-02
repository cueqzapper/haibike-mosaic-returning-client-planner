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
const say = (cap, text, want, s, e) => P.advise(P.plan(cap * 60, P.parse(text), 12), want * 60, s, e);
test('advice: returning client first, full diary later', () => {
  const r = say(10, 'P,9,paused,1,0\nA,10,active,3,3', 2, 0, 3);
  A.deepEqual([r.safe, r.free, r.level], [1, 3, 'bad']);
  A.match(r.answer, /Returning clients need the time in week 1\. In week 3 the diary itself is too full/);
  A.equal(r.more, 'A shorter promise works: week 0 to 0.');
});
test('advice: full diary only still offers the shorter promise', () => {
  const r = say(10, 'A,10,active,3,3', 2, 0, 5);
  A.equal(r.answer, 'No. The diary is already too full in week 3.'); A.equal(r.more, 'A shorter promise works: week 0 to 2.');
});
test('advice: shorter promise warns about clients without a date', () => A.match(say(10, 'P,9,paused,4,0\nQ,9,paused,?,0', 2, 0, 5).more, /week 0 to 3\. Clients without a date could still need the time from week 0/));
test('advice: yes, and yes unless', () => { A.equal(say(10, 'A,2,active,0,9', 2, 0, 5).level, 'ok'); A.equal(say(10, 'Q,9,paused,?,0', 2, 0, 5).level, 'mid'); });
test('advice: conflict in the first week leaves no shorter promise', () => A.equal(say(10, 'A,10,active,0,3', 2, 0, 3).more, ''));
