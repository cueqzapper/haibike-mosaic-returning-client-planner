// Weekly capacity with paused clients who may return. Whole minutes, whole weeks (0 = this week).
(function (root) {
  'use strict';
  const isInt = (n) => Number.isSafeInteger(n);

  // clients: {ref, minutes, state:'active', start, end} (end inclusive)
  //       or {ref, minutes, state:'paused', due, lead}  (due = deadline week or null, lead = weeks before it)
  function plan(capacity, clients, weeks) {
    if (!isInt(capacity) || capacity < 0) throw new Error('capacity');
    if (!isInt(weeks) || weeks < 1 || weeks > 520) throw new Error('weeks');
    const seen = new Set();
    for (const c of clients) {
      if (!c.ref || seen.has(c.ref)) throw new Error('duplicate or empty ref: ' + c.ref);
      seen.add(c.ref);
      if (!isInt(c.minutes) || c.minutes <= 0) throw new Error('minutes: ' + c.ref);
      if (c.state === 'active') {
        if (!isInt(c.start) || !isInt(c.end) || c.end < c.start) throw new Error('weeks: ' + c.ref);
      } else if (c.state === 'paused') {
        if (c.due !== null && !isInt(c.due)) throw new Error('due: ' + c.ref);
        if (!isInt(c.lead) || c.lead < 0) throw new Error('lead: ' + c.ref);
      } else throw new Error('state: ' + c.ref);
    }
    const sum = (f) => clients.reduce((s, c) => s + (f(c) ? c.minutes : 0), 0);
    const unknown = sum((c) => c.state === 'paused' && c.due === null);
    const rows = [];
    for (let w = 0; w < weeks; w++) {
      const confirmed = sum((c) => c.state === 'active' && c.start <= w && w <= c.end);
      const returning = sum((c) => c.state === 'paused' && c.due !== null && c.due - c.lead <= w && w <= c.due);
      const free = capacity - confirmed, safe = free - returning;
      rows.push({ week: w, confirmed, returning, unknown, free, safe, worst: safe - unknown });
    }
    return rows;
  }

  // First week in which the promise breaks, or null. A plan shorter than the promise is an error, not a yes.
  function firstConflict(rows, minutes, start, end, level) {
    if (!['free', 'safe', 'worst'].includes(level)) throw new Error('level');
    if (!isInt(minutes) || minutes <= 0) throw new Error('minutes');
    if (!isInt(start) || !isInt(end) || start < 0 || end < start) throw new Error('weeks');
    if (end >= rows.length) throw new Error('plan is shorter than the promise');
    for (let w = start; w <= end; w++) if (rows[w][level] < minutes) return w;
    return null;
  }

  // What the page says. safe <= free, so the first unsafe week is never later than the first full week.
  function advise(rows, minutes, start, end) {
    const at = (level) => firstConflict(rows, minutes, start, end, level);
    const free = at('free'), safe = at('safe'), worst = at('worst');
    const out = { free, safe, worst, level: 'ok', answer: 'Yes. It fits even if all paused clients return.', more: '' };
    if (safe !== null) {
      out.level = 'bad';
      if (free === safe) out.answer = 'No. The diary is already too full in week ' + free + '.';
      else {
        out.answer = 'Careful. Returning clients need the time in week ' + safe + '.';
        out.answer += free === null ? ' The diary itself looks free.' : ' In week ' + free + ' the diary itself is too full.';
      }
      if (safe > start) {
        out.more = 'A shorter promise works: week ' + start + ' to ' + (safe - 1) + '.';
        if (worst < safe) out.more += ' Clients without a date could still need the time from week ' + worst + '.';
      }
    } else if (worst !== null) { out.level = 'mid'; out.answer = 'Yes, unless clients without a date return by week ' + worst + '.'; }
    return out;
  }

  // Lines: "ref, hours, active, start, end"  or  "ref, hours, paused, due|?, lead"
  function parse(text) {
    const out = [];
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim() || line.trim().startsWith('#')) return;
      const p = line.split(/[,;\t]/).map((s) => s.trim());
      const bad = (why) => { throw new Error('line ' + (i + 1) + ': ' + why); };
      const int = (s, n) => (/^-?\d+$/.test(s || '') ? Number(s) : bad(n + ' must be a whole number'));
      if (p.length !== 5) bad('needs 5 fields, has ' + p.length);
      if (!/^\d+(\.\d+)?$/.test(p[1])) bad('hours must be a number like 1.5');
      const minutes = Math.round(Number(p[1]) * 60);
      if (p[2] === 'active') out.push({ ref: p[0], minutes, state: 'active', start: int(p[3], 'start week'), end: int(p[4], 'end week') });
      else if (p[2] === 'paused') out.push({ ref: p[0], minutes, state: 'paused', due: p[3] === '?' ? null : int(p[3], 'return week'), lead: int(p[4], 'lead weeks') });
      else bad('third field must be active or paused');
    });
    return out;
  }

  const api = { plan, firstConflict, advise, parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Planner = api;
})(typeof window === 'undefined' ? globalThis : window);
