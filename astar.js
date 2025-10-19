const fs = require('fs');
const path = require('path');

function nowSeconds() {
  const ns = process.hrtime.bigint();
  return Number(ns) / 1e9;
}

function nearlyInt(x, tol = 1e-12) {
  return Math.abs(x - Math.round(x)) < tol;
}
function floatEq(a, b, tol = 1e-12) {
  return Math.abs(a - b) < tol;
}
function parseGraph(filepath) {
  const text = fs.readFileSync(filepath, { encoding: 'utf8' });
  const lines = text.split(/\r?\n/);
  const vertices = new Map();
  const coords = new Map();   
  const adj = new Map();      
  let source = null;
  let dest = null;

  for (let raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('S,') || line.startsWith('s,')) {
      const parts = line.split(',').map(s => s.trim());
      if (parts.length !== 2) throw new Error(`Bad source line: ${line}`);
      source = Number(parts[1]);
      continue;
    }
    if (line.startsWith('D,') || line.startsWith('d,')) {
      const parts = line.split(',').map(s => s.trim());
      if (parts.length !== 2) throw new Error(`Bad destination line: ${line}`);
      dest = Number(parts[1]);
      continue;
    }

    const parts = line.split(',').map(s => s.trim());
    if (parts.length === 2) {
      const vid = Number(parts[0]);
      const cell = Number(parts[1]);
      if (Number.isNaN(vid) || Number.isNaN(cell)) throw new Error(`Bad vertex line: ${line}`);
      vertices.set(vid, cell);
      coords.set(vid, [Math.floor(cell / 10), cell % 10]);
    } else if (parts.length === 3) {
      const u = Number(parts[0]);
      const v = Number(parts[1]);
      const w = Number(parts[2]);
      if (Number.isNaN(u) || Number.isNaN(v) || Number.isNaN(w)) throw new Error(`Bad edge line: ${line}`);
      if (w < 0) throw new Error(`Edge weight must be non-negative: ${line}`);
      if (!adj.has(u)) adj.set(u, []);
      if (!adj.has(v)) adj.set(v, []);
      adj.get(u).push({ v: v, w: w });
      adj.get(v).push({ v: u, w: w });
    } else {
      throw new Error(`Unrecognized line: ${line}`);
    }
  }

  if (source === null || dest === null) {
    throw new Error('Missing source (S,...) or destination (D,...)');
  }

  for (let [u, nbrs] of adj.entries()) {
    if (!coords.has(u)) throw new Error(`Node ${u} has edges but no vertex line declaring cell_id.`);
    for (let { v } of nbrs) {
      if (!coords.has(v)) throw new Error(`Node ${v} has edges but no vertex line declaring cell_id.`);
    }
  }

  return { vertices, coords, adj, source, dest };
}
//heuristik funksiyalar
function hZero(n, goal, coords) {
  return 0.0;
}
function hEuclidean(n, goal, coords) {
  const [x1, y1] = coords.get(n);
  const [x2, y2] = coords.get(goal);
  const dx = x1 - x2, dy = y1 - y2;
  return Math.hypot(dx, dy);
}
function hManhattan(n, goal, coords) {
  const [x1, y1] = coords.get(n);
  const [x2, y2] = coords.get(goal);
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}
const HEURISTICS = {
  ucs: hZero,
  euclidean: hEuclidean,
  manhattan: hManhattan
};


class MinHeap {
  constructor() {
    this.arr = []; 
  }
  size() {
    return this.arr.length;
  }
  push(item) {
    this.arr.push(item);
    this._siftUp(this.arr.length - 1);
  }
  pop() {
    if (this.arr.length === 0) return null;
    const top = this.arr[0];
    const last = this.arr.pop();
    if (this.arr.length > 0) {
      this.arr[0] = last;
      this._siftDown(0);
    }
    return top;
  }
  _compare(a, b) {
    if (a[0] !== b[0]) return a[0] < b[0];
    if (a[1] !== b[1]) return a[1] < b[1];
    if (a[2] !== b[2]) return a[2] < b[2];
    return a[3] < b[3];
  }
  _siftUp(i) {
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (this._compare(this.arr[i], this.arr[p])) {
        [this.arr[i], this.arr[p]] = [this.arr[p], this.arr[i]];
        i = p;
      } else break;
    }
  }
  _siftDown(i) {
    const n = this.arr.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this._compare(this.arr[l], this.arr[smallest])) smallest = l;
      if (r < n && this._compare(this.arr[r], this.arr[smallest])) smallest = r;
      if (smallest === i) break;
      [this.arr[i], this.arr[smallest]] = [this.arr[smallest], this.arr[i]];
      i = smallest;
    }
  }
}

///esaass funksiyamiz
function astar(source, dest, adj, coords, heuristic) {
  const start_t = nowSeconds();

  const gBest = new Map();
  gBest.set(source, 0.0);
  const parent = new Map();
  parent.set(source, null);

  const h0 = heuristic(source, dest, coords);
  const heap = new MinHeap();
  heap.push([h0, source, 0.0, source]);

  let pushes = 1;
  let maxFrontier = 1;
  let expanded = 0;

  while (heap.size() > 0) {
    if (heap.size() > maxFrontier) maxFrontier = heap.size();

    const entry = heap.pop();
    const [f, tie, g, node] = entry;

    if (!gBest.has(node) || !floatEq(gBest.get(node), g)) {
      continue;
    }

    expanded += 1;

    if (node === dest) {
      const path = [];
      let cur = dest;
      while (cur !== null) {
        path.push(cur);
        cur = parent.get(cur);
      }
      path.reverse();
      const runtime_s = nowSeconds() - start_t;
      return { cost: g, path: path, stats: {
        expanded: expanded,
        pushes: pushes,
        max_frontier: maxFrontier,
        runtime_s: runtime_s
      }};
    }

    const nbrs = adj.get(node) || [];
    for (let { v: nbr, w } of nbrs) {
      const tentative = g + w;
      if (tentative + 0 < (gBest.has(nbr) ? gBest.get(nbr) : Infinity)) {
        gBest.set(nbr, tentative);
        parent.set(nbr, node);
        const h = heuristic(nbr, dest, coords);
        const f_n = tentative + h;
        heap.push([f_n, nbr, tentative, nbr]);
        pushes += 1;
      }
    }
  }

  const runtime_s = nowSeconds() - start_t;
  return { cost: null, path: null, stats: {
    expanded: expanded,
    pushes: pushes,
    max_frontier: maxFrontier,
    runtime_s: runtime_s
  }};
}
function checkHeuristicAdmissibility(adj, coords) {
  let okEuclid = true;
  let okManhat = true;
  const seen = new Set();
  for (let [u, nbrs] of adj.entries()) {
    for (let { v, w } of nbrs) {
      const key = `${Math.min(u,v)}|${Math.max(u,v)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const [x1, y1] = coords.get(u);
      const [x2, y2] = coords.get(v);
      const euclid = Math.hypot(x1 - x2, y1 - y2);
      const manhat = Math.abs(x1 - x2) + Math.abs(y1 - y2);
      if (w < euclid - 1e-12) okEuclid = false;
      if (w < manhat - 1e-12) okManhat = false;
    }
  }
  return { euclidean_ok: okEuclid, manhattan_ok: okManhat };
}

function formatReport(modeName, cost, path, stats) {
  const lines = [];
  lines.push(`MODE: ${modeName}`);
  if (cost === null) {
    lines.push('Optimal cost: NO PATH');
  } else {
    const cStr = nearlyInt(cost) ? String(Math.round(cost)) : cost.toFixed(6);
    lines.push(`Optimal cost: ${cStr}`);
  }
  if (path !== null) {
    lines.push('Path: ' + path.join(' -> '));
  }
  lines.push(`Expanded: ${stats.expanded}`);
  lines.push(`Pushes: ${stats.pushes}`);
  lines.push(`Max frontier: ${stats.max_frontier}`);
  lines.push(`Runtime (s): ${stats.runtime_s.toFixed(6)}`);
  return lines.join('\n');
}

//output ucun funksiya
function runAllModes(filepath) {
  const { vertices, coords, adj, source, dest } = parseGraph(filepath);

  const results = [];
  const modes = [
    ['ucs', 'UCS'],
    ['euclidean', "A* Euclidean"],
    ['manhattan', "A* Manhattan"]
  ];
  for (let [key, name] of modes) {
    const res = astar(source, dest, adj, coords, HEURISTICS[key]);
    results.push({ name, res });
  }

  for (let { name, res } of results) {
    console.log(formatReport(name, res.cost, res.path, res.stats));
    console.log();
  }

  const valid = checkHeuristicAdmissibility(adj, coords);
  console.log('Heuristic validity checks:');
  console.log(`  Edge weights >= Euclidean distances: ${valid.euclidean_ok ? 'YES' : 'NO'}`);
  console.log(`  Edge weights >= Manhattan distances: ${valid.manhattan_ok ? 'YES' : 'NO'}`);
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) {
    console.error('Usage: node astar.js <input> [--mode ucs|euclidean|manhattan|all]');
    process.exit(2);
  }
  const input = argv[0];
  let mode = 'all';
  for (let i = 1; i < argv.length; i++) {
    if (argv[i].startsWith('--mode')) {
      const parts = argv[i].split('=');
      if (parts.length === 2) {
        mode = parts[1];
      } else {
        if (i + 1 < argv.length) {
          mode = argv[i+1];
          i++;
        } else {
          console.error('Expected value after --mode');
          process.exit(2);
        }
      }
    }
  }
  if (!['ucs','euclidean','manhattan','all'].includes(mode)) {
    console.error('Invalid mode. Choose one of ucs, euclidean, manhattan, all');
    process.exit(2);
  }

  const { vertices, coords, adj, source, dest } = parseGraph(input);

  if (mode === 'all') {
    runAllModes(input);
    return;
  }

  const h = HEURISTICS[mode];
  const res = astar(source, dest, adj, coords, h);
  const nameMap = { ucs: 'UCS', euclidean: "A* Euclidean", manhattan: "A* Manhattan" };
  console.log(formatReport(nameMap[mode], res.cost, res.path, res.stats));
  console.log();
  const valid = checkHeuristicAdmissibility(adj, coords);
  console.log('Heuristic validity checks:');
  console.log(` Edge weights >= Euclidean distances: ${valid.euclidean_ok ? 'YES' : 'NO'}`);
  console.log(`  Edge weights >= Manhattan distances: ${valid.manhattan_ok ? 'YES' : 'NO'}`);
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}