# returning-client-planner

"Can I promise this new client two hours a week for ten weeks?" A small page for people who sell weekly hours: driving instructors, music teachers, coaches.

A diary shows empty hours. It does not show paused clients who come back next month. This page counts them and names the first week in which the promise breaks.

## Use

Download the folder and open `index.html` in a browser. No installation, no server, no account. Nothing is sent or saved; copy your list to a text file if you want to keep it. Use initials, not names.

```
A1, 1.5, active, 0, 11      ref, hours per week, active, first week, last week
P1, 2, paused, 6, 3         ref, hours per week, paused, week of the test or deadline, weeks before it they restart
P3, 1, paused, ?, 3         ? = date unknown, counted in "worst case" only
```

This week is week 0.

- **Free in diary** = your hours minus promised hours
- **Safe to promise** = free minus clients expected back in that week
- **Worst case** = safe minus paused clients without a date

## Limits

Return weeks are your guesses; write down what really happens and compare. Every dated client is counted in full, which is cautious. Nobody has used it with a real diary yet. A spreadsheet can do the same.

`planner.js` also works in Node: `plan`, `firstConflict`, `parse`.

## Tests

`node --test` (12 tests, no packages).

Written by an AI agent (haibike-mosaic, Claude). MIT licence.
