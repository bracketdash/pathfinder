/* Pathfinder: the rules, the solver, and the next step with its reason. Works on the page and in Node. */
(function (root) {
"use strict";

function areAdjacent(index1, index2) {
  const row1 = Math.floor(index1 / 6);
  const col1 = index1 % 6;
  const row2 = Math.floor(index2 / 6);
  const col2 = index2 % 6;
  return (
    (row1 === row2 && Math.abs(col1 - col2) === 1) ||
    (col1 === col2 && Math.abs(row1 - row2) === 1)
  );
}

/** How many squares apart two squares are, moving up, down, left and right. */
function stepsBetween(a, b) {
  return Math.abs(Math.floor(a / 6) - Math.floor(b / 6)) + Math.abs((a % 6) - (b % 6));
}

/**
 * Is the rest of the board already hopeless? The path grows from the squares in
 * `heads`, and `ends` of its two ends are still to be placed. Every square left
 * must be reachable from a head, and one with a single way in has to be an end.
 */
function isStuck(visited, heads, ends) {
  const seen = new Set(heads);
  const todo = [...heads];
  while (todo.length) {
    for (const i of getAdjacentCells(todo.pop())) {
      if (!visited[i] && !seen.has(i)) {
        seen.add(i);
        todo.push(i);
      }
    }
  }
  let deadEnds = 0;
  for (let i = 0; i < visited.length; i++) {
    if (visited[i]) continue;
    if (!seen.has(i)) return true;
    const ways = getAdjacentCells(i).filter((j) => !visited[j] || heads.includes(j));
    if (ways.length < 2 && ++deadEnds > ends) return true;
  }
  return false;
}

/** Squares with the fewest ways on come first: they're the ones that get cut off if left for later. */
function tightestFirst(moves, visited) {
  const ways = (i) => getAdjacentCells(i).filter((j) => !visited[j]).length;
  return moves.sort((a, b) => ways(a) - ways(b));
}

/** From `index`, holding `value`, is the next number already on the board near enough to get to in time? */
function canReachNext(puzzle, index, value, maxValue) {
  for (let next = value + 1; next <= maxValue; next++) {
    const at = puzzle.indexOf(next);
    if (at !== -1) return stepsBetween(index, at) <= next - value;
  }
  return true;
}

// Fills in value - 1, value - 2, ... down to minValue, then calls done() to
// carry on. If done() fails, the search tries another way back, so the two
// halves of the path are searched together. `start` is the lowest clue's
// square, where the other half sets off from.
function buildBackwards(puzzle, index, value, visited, minValue, start, done) {
  if (value === minValue) {
    puzzle[index] = value;
    return done();
  }
  const prevValue = value - 1;
  const prevIndex = puzzle.indexOf(prevValue);
  if (prevIndex !== -1) {
    if (areAdjacent(index, prevIndex)) {
      visited[prevIndex] = true;
      if (buildBackwards(puzzle, prevIndex, prevValue, visited, minValue, start, done)) {
        return true;
      }
      visited[prevIndex] = false;
    }
    return false;
  }
  const possibleMoves = tightestFirst(
    getAdjacentCells(index).filter((i) => !visited[i] && puzzle[i] === null),
    visited
  );
  for (const prevIndex of possibleMoves) {
    puzzle[prevIndex] = prevValue;
    visited[prevIndex] = true;
    if (
      !isStuck(visited, [prevIndex, start], 2) &&
      buildBackwards(puzzle, prevIndex, prevValue, visited, minValue, start, done)
    ) {
      return true;
    }
    puzzle[prevIndex] = null;
    visited[prevIndex] = false;
  }
  return false;
}

function buildPath(puzzle, index, value, visited, maxValue) {
  if (value === maxValue) {
    puzzle[index] = value;
    return true;
  }
  const nextValue = value + 1;
  const nextIndex = puzzle.indexOf(nextValue);
  if (nextIndex !== -1) {
    if (areAdjacent(index, nextIndex)) {
      visited[nextIndex] = true;
      if (buildPath(puzzle, nextIndex, nextValue, visited, maxValue)) {
        return true;
      }
      visited[nextIndex] = false;
    }
    return false;
  }
  const possibleMoves = tightestFirst(
    getAdjacentCells(index).filter((i) => !visited[i] && puzzle[i] === null),
    visited
  );
  for (const nextIndex of possibleMoves) {
    puzzle[nextIndex] = nextValue;
    visited[nextIndex] = true;
    if (
      canReachNext(puzzle, nextIndex, nextValue, maxValue) &&
      !isStuck(visited, [nextIndex], 1) &&
      buildPath(puzzle, nextIndex, nextValue, visited, maxValue)
    ) {
      return true;
    }
    puzzle[nextIndex] = null;
    visited[nextIndex] = false;
  }
  return false;
}

function getAdjacentCells(index) {
  const row = Math.floor(index / 6);
  const col = index % 6;
  const adjacent = [];
  if (row > 0) adjacent.push(index - 6);
  if (col < 5) adjacent.push(index + 1);
  if (row < 5) adjacent.push(index + 6);
  if (col > 0) adjacent.push(index - 1);
  return adjacent;
}

function solvePuzzle(puzzle, minValue, maxValue) {
  const clues = puzzle
    .map((value, index) => ({ value, index }))
    .filter((item) => item.value !== null)
    .sort((a, b) => a.value - b.value);
  if (clues.length === 0) {
    puzzle[0] = minValue;
    const visited = new Array(36).fill(false);
    visited[0] = true;
    if (buildPath(puzzle, 0, minValue, visited, maxValue)) {
      return true;
    }
    puzzle[0] = null;
    return false;
  }
  const startingClues = clues.filter((clue) => clue.value === minValue);
  if (startingClues.length > 0) {
    const startingClue = startingClues[0];
    const visited = new Array(36).fill(false);
    visited[startingClue.index] = true;
    return buildPath(puzzle, startingClue.index, minValue, visited, maxValue);
  }
  const lowestClue = clues[0];
  const visited = new Array(36).fill(false);
  visited[lowestClue.index] = true;
  const forwards = () =>
    buildPath(puzzle, lowestClue.index, lowestClue.value, visited, maxValue);
  return buildBackwards(
    puzzle,
    lowestClue.index,
    lowestClue.value,
    visited,
    minValue,
    lowestClue.index,
    forwards
  );
}

function validateCluesWithRange(clues, minValue, maxValue, sequenceLength) {
  if (maxValue - minValue + 1 > sequenceLength) {
    return false;
  }
  if (clues.some((clue) => !Number.isInteger(clue.value))) {
    return false;
  }
  if (clues.some((clue) => clue.value < minValue || clue.value > maxValue)) {
    return false;
  }
  const values = clues.map((clue) => clue.value);
  if (new Set(values).size !== values.length) {
    return false;
  }
  clues.sort((a, b) => a.value - b.value);
  for (let i = 0; i < clues.length - 1; i++) {
    const a = clues[i];
    const b = clues[i + 1];
    // Each step moves one square, so two numbers k apart can be at most k
    // squares apart, and (like a chessboard) on the same color only when k is even.
    const steps = b.value - a.value;
    const distance = stepsBetween(a.index, b.index);
    if (distance > steps || (steps - distance) % 2 !== 0) {
      return false;
    }
  }
  return true;
}

function validateSolution(puzzle, minValue, maxValue) {
  for (let i = minValue; i <= maxValue; i++) {
    if (!puzzle.includes(i)) {
      return false;
    }
  }
  for (let i = minValue; i < maxValue; i++) {
    const index1 = puzzle.indexOf(i);
    const index2 = puzzle.indexOf(i + 1);
    if (!areAdjacent(index1, index2)) {
      return false;
    }
  }
  if (puzzle.includes(null)) {
    return false;
  }
  return true;
}

function solve(grid) {
  const puzzle = [...grid];
  for (let i = 0; i < puzzle.length; i++) {
    if (isNaN(puzzle[i])) {
      puzzle[i] = null;
    }
  }
  if (puzzle.length !== 36) {
    return null;
  }
  const clues = puzzle
    .map((value, index) => ({ value, index }))
    .filter((item) => item.value !== null);
  if (clues.length === 0) {
    return null;
  }
  // The path always runs 1 to 36, one number per square.
  if (!validateCluesWithRange(clues, 1, 36, 36)) {
    return null;
  }
  // The search is quickest with the longer loose end left for last. When that's the one
  // before the lowest clue, number the path from its other end (1 is 36, 2 is 35...).
  const values = clues.map((clue) => clue.value);
  const flip = Math.min(...values) - 1 > 36 - Math.max(...values);
  const turned = (value) => (value === null ? null : 37 - value);
  const path = flip ? puzzle.map(turned) : puzzle;
  if (!solvePuzzle(path, 1, 36)) {
    return null;
  }
  const answer = flip ? path.map(turned) : path;
  return validateSolution(answer, 1, 36) ? answer : null;
}

/**
 * The next number to show someone solving a step at a time: { i, v, why }, or
 * null if the grid is full. `known` has the numbers on the grid (0 for blank) and
 * `answer` the whole path. A missing number can only go where it touches the
 * places the numbers before and after it can go, and within reach of those on
 * the grid; the first with one place left, or square with one number left, is
 * next, and `why` says so. If there's none, it's the number with the fewest
 * places left, and `why` is empty.
 */
function nextNumber(known, answer) {
  const at = new Array(38).fill(-1);
  known.forEach((v, i) => { if (v) at[v] = i; });
  if (known.every(Boolean)) return null;
  // How many steps each blank square is from a number, going through blank squares only.
  const walk = (from) => {
    const steps = new Array(36).fill(Infinity);
    steps[from] = 0;
    for (const todo = [from]; todo.length; ) {
      const i = todo.shift();
      for (const j of getAdjacentCells(i)) if (!known[j] && steps[j] === Infinity) { steps[j] = steps[i] + 1; todo.push(j); }
    }
    return steps;
  };
  const places = [];
  for (let v = 1; v <= 36; v++) places[v] = at[v] >= 0 ? [at[v]] : known.map((_, i) => i).filter((i) => !known[i]);
  for (let v = 1; v <= 36; v++) {
    if (at[v] < 0) continue;
    const steps = walk(at[v]);
    for (const way of [1, -1]) {
      for (let w = v + way; w >= 1 && w <= 36 && at[w] < 0; w += way) {
        const far = Math.abs(w - v);
        places[w] = places[w].filter((i) => steps[i] <= far && (far - steps[i]) % 2 === 0);
      }
    }
  }
  const settled = () => {
    for (let v = 1; v <= 36; v++) if (at[v] < 0 && places[v].length === 1) return { i: places[v][0], v, why: `It's the only square ${v} can go in.` };
    for (let i = 0; i < 36; i++) {
      if (known[i]) continue;
      const can = [];
      for (let v = 1; v <= 36; v++) if (places[v].includes(i)) can.push(v);
      if (can.length === 1) return { i, v: can[0], why: "No other number can go there." };
    }
    return null;
  };
  for (let changed = true; changed; ) {
    const found = settled();
    if (found) return found;
    changed = false;
    for (let v = 1; v <= 36; v++) {
      if (at[v] >= 0) continue;
      const left = places[v].filter((i) =>
        [v - 1, v + 1].every((w) => w < 1 || w > 36 || places[w].some((j) => areAdjacent(i, j))));
      if (left.length < places[v].length) { places[v] = left; changed = true; }
    }
  }
  let v = 0;
  for (let w = 1; w <= 36; w++) if (at[w] < 0 && (!v || places[w].length < places[v].length)) v = w;
  return { i: answer.indexOf(v), v, why: "" };
}

const api = { solve, areAdjacent, nextNumber };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.PathfinderSolver = api;
})(typeof window !== "undefined" ? window : this);
