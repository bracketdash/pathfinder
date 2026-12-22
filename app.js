const container = document.querySelector(".grid");
const button = document.querySelector(".button");
const statusBar = document.querySelector(".ps-status-bar");
const said = document.querySelector("#said");
const clearButton = document.querySelector("#clear");

/** The bar: "" (waiting), "is-busy", "is-done" or "is-error", with words for screen readers. */
function show(how) {
  statusBar.className = "ps-status-bar" + (how ? " " + how : "");
  said.textContent = how === "is-done" ? "Solved." : how === "is-error" ? "No path fits these numbers." : "";
}

/** Clear is only on while there's something to clear. */
function updateClear() {
  clearButton.disabled = [...document.querySelectorAll(".grid input")].every((input) => input.value === "");
}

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

/* ---------- the page: the clues are saved, with an undo history ---------- */

const STORAGE_KEY = "pathfinder";
const HISTORY_LIMIT = 200;
const undoButton = document.querySelector("#undo");

/** A saved grid, or an empty one: the clues typed in (0 for a blank square), and whether it was completed. */
function normalize(s) {
  const ok = s && Array.isArray(s.cells) && s.cells.length === 36 &&
    s.cells.every((v) => Number.isInteger(v) && v >= 0 && v <= 999);
  return { cells: ok ? s.cells.slice() : new Array(36).fill(0), solved: !!(ok && s.solved) };
}

let state = normalize(null);
let history = Playset.store.history(HISTORY_LIMIT);
let pending = 0;   // so an answer for clues since changed is never shown
let editing = -1;  // the square being typed in: a run of typing in one square is one Undo step

container.innerHTML = Array.from({ length: 36 }, (_, i) =>
  `<input type="number" inputmode="numeric" aria-label="Row ${Math.floor(i / 6) + 1}, column ${(i % 6) + 1}" />`).join("");
const inputs = [...document.querySelectorAll(".grid input")];

const toClue = (text) => {
  const n = parseInt(text, 10);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : 0;
};
// Numbers the solver filled in last time aren't clues: the person may have changed one.
const cluesOnPage = () => inputs.map((input) => (input.classList.contains("solved") ? 0 : toClue(input.value)));
const same = (a, b) => a.every((v, i) => v === b[i]);

/** Put the clues on the page, and the numbers an answer adds to them, shown in the accent color. */
function draw(answer) {
  inputs.forEach((input, i) => {
    const found = !state.cells[i] && answer ? answer[i] : 0;
    input.value = state.cells[i] || found || "";
    input.classList.toggle("solved", !!found);
  });
}

/** After each change: the buttons, and the save. */
function update() {
  updateClear();
  undoButton.disabled = !history.canUndo();
  Playset.store.write(STORAGE_KEY, { state, history: history.list }, { shrink: () => history.halve() }); // private mode: carry on
}

/** Replace the clues, keeping the old ones for Undo. */
function change(cells) {
  history.push(state);
  state = normalize({ cells });
  editing = -1;
  pending++;
  draw(null);
  show("");
  update();
}

function complete() {
  editing = -1;
  if (!state.cells.some(Boolean)) {
    show("");
    return;
  }
  const mine = ++pending;
  show("is-busy");
  setTimeout(() => {
    if (mine !== pending) return;
    const solution = solve(state.cells.map((v) => v || NaN));
    state.solved = !!solution;
    draw(solution);
    show(solution ? "is-done" : "is-error");
    update();
  }, 50);
}

container.addEventListener("input", (event) => {
  const i = inputs.indexOf(event.target);
  event.target.classList.remove("solved");
  const cells = cluesOnPage();
  if (same(cells, state.cells)) {
    // Only a found number changed: the clues are the same, but the answer shown isn't whole any more.
    state.solved = false;
    pending++;
    show("");
    update();
    return;
  }
  if (i !== editing) {
    history.push(state);
    editing = i;
  }
  state = { cells, solved: false };
  pending++;
  show("");
  update();
});
// Coming back to a square later is a new Undo step.
container.addEventListener("focusout", () => { editing = -1; });

button.addEventListener("click", complete);

let lastPuzzle = null;

/** Fill the grid with one of the puzzles in puzzles.js, ready to complete. */
document.querySelector("#random").addEventListener("click", () => {
  const puzzle = Playset.random.another(PathfinderPuzzles, lastPuzzle);
  lastPuzzle = puzzle;
  change(puzzle.map((v) => v || 0));
});

undoButton.addEventListener("click", () => {
  if (!history.canUndo()) return;
  state = normalize({ ...history.undo(), solved: false });
  editing = -1;
  pending++;
  draw(null);
  show("");
  update();
});

clearButton.addEventListener("click", () => {
  if (clearButton.disabled) return;
  change(new Array(36).fill(0));
  container.querySelector("input").focus();
});

const saved = Playset.store.read(STORAGE_KEY);
if (saved && typeof saved === "object") {
  state = normalize(saved.state);
  history = Playset.store.history(HISTORY_LIMIT, saved.history, normalize);
}
draw(null);
update();
if (state.solved) complete();

if (typeof module !== "undefined") {
  module.exports = { solve, areAdjacent };
}
