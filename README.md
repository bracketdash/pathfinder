# Pathfinder Solver

Pathfinder (much like Numbrix) is a 6 × 6 grid where the numbers 1 to 36 make one path, each number touching the next by a side. A few numbers are given; this app fills in the rest.

1. Go here: https://bracketdash.github.io/pathfinder/
2. Type the numbers you know into their squares, or tap *random puzzle* to fill in one.
3. Tap **Complete the grid**. The numbers it found are shown in blue, and the bar under the grid turns green. If no path fits your numbers, the bar turns red.

Change any number and tap Complete again: the blue numbers from last time don't count as clues. Undo goes back a step (typing a number counts as one, until you move to another square), Clear empties the grid, and the grid is saved in your browser.

## How it works

Before searching, it checks the clues can work at all: each number from 1 to 36 at most once, and two clues k apart no more than k steps apart on the board (and, as on a chessboard, on the same color only when k is even). Then it starts from the lowest clue, fills in the numbers below it back to 1, then the numbers above it up to 36, one square at a time. (If there are more numbers before the lowest clue than after the highest, it numbers the path from the other end, so the longer loose end comes last.) It backs up at a dead end: when the next number on the board is too far away to get to in time, or when an empty square can no longer be reached or passed through.

The random puzzles (in `puzzles.js`) each have exactly one answer.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the help window and the light / dark / system switch. Its utils plugin saves the grid with its undo history and picks the random puzzles. All of it loads from jsDelivr, so the folder is just the page, `app.js` (the page's code and the solver), `puzzles.js` (the random puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks the solver on random paths with some numbers hidden, impossible clues, boards with only a few numbers, and that each puzzle in `puzzles.js` has exactly one answer.
