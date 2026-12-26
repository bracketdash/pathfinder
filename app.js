/* Pathfinder: the page. The rules and the solver live in solver.js; Playset.puzzle has the moves, hints, Auto and saving. */
(() => {
  "use strict";
  const S = window.PathfinderSolver;
  const SIZE = 6, LAST = 36;

  const boardEl = document.getElementById("board");
  boardEl.innerHTML = Array.from({ length: LAST }, () => '<input type="text" inputmode="numeric" autocomplete="off" maxlength="2" />').join("");
  const inputs = [...boardEl.children];

  const both = (p, marks) => p.cells.map((v, i) => v || marks[i]);
  const toNumber = (text) => parseInt(text.replace(/\D/g, ""), 10) || 0;

  /** Squares that break a rule on sight: a number twice, one past 36, or neighbors in the count that don't touch. */
  function wrong(board) {
    const bad = new Set(), at = new Map();
    board.forEach((v, i) => {
      if (!v) return;
      if (v > LAST) bad.add(i);
      if (at.has(v)) { bad.add(i); bad.add(at.get(v)); } else at.set(v, i);
    });
    for (const [v, i] of at) if (at.has(v + 1) && !S.areAdjacent(i, at.get(v + 1))) { bad.add(i); bad.add(at.get(v + 1)); }
    return bad;
  }

  function draw(page) {
    const { cells } = page.puzzle;
    const board = page.setup ? cells : both(page.puzzle, page.marks);
    const bad = wrong(board);
    inputs.forEach((input, i) => {
      const v = board[i], given = !!cells[i] && !page.setup, found = !given && !page.setup && !!v && !!page.by[i];
      if (toNumber(input.value) !== v || !v) input.value = v || "";
      input.readOnly = given;
      input.classList.toggle("is-given", given);
      input.classList.toggle("is-found", found);
      input.classList.toggle("is-new", page.latest.has(i));
      input.classList.toggle("is-error", bad.has(i));
      input.setAttribute("aria-label", `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}${given ? ", given" : found ? ", from the answer" : ""}`);
    });
  }

  const empty = () => ({ size: SIZE, cells: new Array(LAST).fill(0) });

  const page = Playset.puzzle({
    storageKey: "pathfinder",
    most: 99,
    things: "numbers",
    none: "No path fits these numbers.",
    how: {
      play: "Tap a square and type its number. Each number touches the next, up, down, left or right.",
      setup: "Type the numbers your puzzle gives you.",
    },
    read: (s) => (Array.isArray(s.cells) && s.cells.length === LAST && s.cells.every((v) => Number.isInteger(v) && v >= 0 && v <= 999) ? { size: SIZE, cells: s.cells.slice() } : null),
    random(size, last) {
      const other = PathfinderPuzzles.filter((p) => !last || p.some((v, i) => (v || 0) !== last.cells[i]));
      return { size: SIZE, cells: Playset.random.pick(other).map((v) => v || 0) };
    },
    clear: empty,
    blank: (p) => !p.cells.some(Boolean),
    resize: (p) => p,
    count: () => LAST,
    solve(p) {
      const answer = S.solve(p.cells.map((v) => v || NaN));
      return answer ? [answer] : [];
    },
    next(p, marks, answer) {
      const s = S.nextNumber(both(p, marks), answer);
      return s && { got: [[s.i, s.v]], words: `Row ${Math.floor(s.i / SIZE) + 1}, column ${(s.i % SIZE) + 1} is ${s.v}. ${s.why || "This one is harder to see."}` };
    },
    full: (p, marks) => both(p, marks).every(Boolean),
    finished(p, marks) {
      const board = both(p, marks);
      return board.every(Boolean) && !wrong(board).size;
    },
    name: (i, v) => `The ${v} at row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}`,
    focus: () => {},
    draw,
  });

  boardEl.addEventListener("input", (e) => {
    const i = inputs.indexOf(e.target), v = toNumber(e.target.value);
    e.target.value = v || "";
    if (page.setup) {
      const cells = page.puzzle.cells.slice();
      cells[i] = v;
      page.change({ size: SIZE, cells });
    } else page.mark([[i, v]], i); // typing 1 then 2 is one move
  });
  boardEl.addEventListener("focusin", (e) => { page.selected = inputs.indexOf(e.target); if (!e.target.readOnly) e.target.select(); });
  boardEl.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const to = Playset.grid.arrow(inputs.indexOf(e.target), e.key, SIZE);
    if (to < 0) return;
    e.preventDefault();
    inputs[to].focus();
  });
  window.PathfinderApp = page;
})();
