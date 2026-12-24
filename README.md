# Pathfinder Solver

Pathfinder (much like Numbrix) is a 6 × 6 grid where the numbers 1 to 36 make one path, each number touching the next by a side. A few numbers are given; this app fills in the rest.

1. Go here: https://bracketdash.github.io/pathfinder/
2. Type the numbers you know into their squares, or tap *random puzzle* to fill in one.
3. Tap **Complete the grid**. The numbers it found are shown in blue, and the bar under the grid turns green. If no path fits your numbers, the bar turns red.
4. Or tap **Show one number** for just the next one: a number that can be worked out from what's on the grid, and how. Numbers you type in between count too.
5. **Auto** keeps showing numbers until it's solved. With no puzzle in, it starts on a random one. Turn on *Auto goes on to another puzzle* to keep it going, and use the arrow at the top right to speed it up.

Change any number and tap Complete again: the blue numbers from last time don't count as clues. Undo goes back a step, whether that was Complete, one more number shown or a change to the clues (typing a number counts as one, until you move to another square), Clear empties the grid, and the grid is saved in your browser.

## How it works

Before searching, it checks the clues can work at all: each number from 1 to 36 at most once, and two clues k apart no more than k steps apart on the board (and, as on a chessboard, on the same color only when k is even). Then it starts from the lowest clue, fills in the numbers below it back to 1, then the numbers above it up to 36, one square at a time. (If there are more numbers before the lowest clue than after the highest, it numbers the path from the other end, so the longer loose end comes last.) It backs up at a dead end: when the next number on the board is too far away to get to in time, or when an empty square can no longer be reached or passed through.

The random puzzles (in `puzzles.js`) each have exactly one answer.

Showing one step at a time uses plainer rules than the solver, the kind you'd use by hand, and picks the first step they settle. When they settle nothing, it takes the likeliest place to look from the full answer and says that one is harder to see.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the Auto button, the help window and the light / dark / system switch. Its utils plugin saves the grid with its undo history and picks the random puzzles. All of it loads from jsDelivr, and the switch for how fast Auto goes comes from [Hatchlings](https://github.com/bracketdash/hatchlings), so the folder is just the page, `app.js` (the page's code and the solver), `puzzles.js` (the random puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks the solver on random paths with some numbers hidden, impossible clues, boards with only a few numbers, and that each puzzle in `puzzles.js` has exactly one answer. It also shows every puzzle a step at a time to the end, and checks that a step which gives a reason holds in every answer that fits what's shown, on puzzles with several answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
