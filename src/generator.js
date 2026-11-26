export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left
export const TOTAL_LEVELS = 300;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function difficulty(n) {
  return n <= 7 ? 'Easy' : n <= 15 ? 'Medium' : 'Hard';
}

export function levelConfig(n) {
  const size = Math.min(14, 5 + Math.floor((n - 1) / 33));
  const cols = size;
  const rows = Math.min(16, size + (n % 4 === 0 ? 2 : 0));
  const density = 0.28 + Math.min(0.12, n / 2500);
  return { rows, cols, target: Math.round(rows * cols * density), maxLen: Math.min(9, 3 + Math.floor(n / 40)) };
}

// Arrows are placed one by one; each new arrow's escape ray must be free of all
// existing cells, so removing them in reverse placement order always works.
export function generateLevel(n) {
  const { rows, cols, target, maxLen } = levelConfig(n);
  const rand = rng(n * 7919 + 13);
  const occ = new Set();
  const arrows = [];
  const key = (r, c) => r * cols + c;
  let tries = 0;
  while (arrows.length < target && tries < 6000) {
    tries++;
    const r0 = Math.floor(rand() * rows), c0 = Math.floor(rand() * cols);
    if (occ.has(key(r0, c0))) continue;
    const len = 2 + Math.floor(rand() * (maxLen - 1));
    const path = [{ r: r0, c: c0 }];
    const used = new Set([key(r0, c0)]);
    while (path.length < len) {
      const { r, c } = path[path.length - 1];
      const opts = [];
      DIRS.forEach(([dr, dc]) => {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !occ.has(key(nr, nc)) && !used.has(key(nr, nc))) opts.push({ r: nr, c: nc });
      });
      if (!opts.length) break;
      const o = opts[Math.floor(rand() * opts.length)];
      path.push(o);
      used.add(key(o.r, o.c));
    }
    if (path.length < 2) continue;
    const h = path[path.length - 1], p = path[path.length - 2];
    const dir = DIRS.findIndex(([a, b]) => a === h.r - p.r && b === h.c - p.c);
    let r = h.r + DIRS[dir][0], c = h.c + DIRS[dir][1], ok = true;
    while (r >= 0 && r < rows && c >= 0 && c < cols) {
      if (occ.has(key(r, c)) || used.has(key(r, c))) { ok = false; break; }
      r += DIRS[dir][0]; c += DIRS[dir][1];
    }
    if (!ok) continue;
    path.forEach((x) => occ.add(key(x.r, x.c)));
    arrows.push({ id: arrows.length, cells: path, dir });
  }
  return { rows, cols, arrows };
}

export function isFree(arrows, a, rows, cols) {
  const occ = new Set();
  arrows.forEach((o) => { if (o.id !== a.id && !o.moving) o.cells.forEach((p) => occ.add(p.r * cols + p.c)); });
  const h = a.cells[a.cells.length - 1];
  const [dr, dc] = DIRS[a.dir];
  let r = h.r + dr, c = h.c + dc;
  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    if (occ.has(r * cols + c)) return false;
    r += dr; c += dc;
  }
  return true;
}
