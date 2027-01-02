/**
 * Straightens a network of lines so that every segment is horizontal or vertical.
 * It trades some accuracy for being able to walk without zigzagging.
 */
export type Pt = [number, number];

export type Options = {
  /** Deviation (in tiles) below which a curve counts as straight. */
  simplify: number;
  /** Segments shorter than this collapse into a single point. */
  merge: number;
  /** How far apart points that end up on the same line may originally be. */
  spread: number;
  /** Maximum sideways advance of each step when converting a diagonal. */
  jog: number;
  /** Maximum length of a cul-de-sac loop, which keeps its shape. 0: none. */
  loop: number;
};
export const STREETS: Options = { simplify: 4, merge: 4, spread: 22, jog: 24, loop: 50 };
/** For whatever borders the streets: follows their shape more closely. */
export const FENCES: Options = { simplify: 2, merge: 2, spread: 8, jog: 10, loop: 0 };

export type Bend = { from: number; to: number; by: Pt[]; end?: Pt };

export type Straightened = {
  /** One per input line; each with its segments already straight, on whole cells. */
  lines: Pt[][][];
  /** Turning loops at the end of a street: outline not straightened, already in place. */
  loops: { line: number; ring: Pt[] }[];
  /** Origin → destination pairs, used to drag along whatever is nearby. */
  controls: { from: Pt; to: Pt }[];
};

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function lengths(pts: Pt[]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + dist(pts[i - 1], pts[i]));
  return acc;
}

/** Point at a fraction (0 to 1) of the way along. */
function along(pts: Pt[], acc: number[], t: number): Pt {
  const want = acc.at(-1)! * t;
  let i = 1;
  while (i < pts.length - 1 && acc[i] < want) i++;
  if (pts.length < 2) return pts[0];
  const f = (want - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
}

/** Douglas-Peucker: indices of the points that define the shape. */
function keyPoints(pts: Pt[], from: number, to: number, simplify: number): number[] {
  const [a, b] = [pts[from], pts[to]];
  const len = dist(a, b);
  let worst = 0;
  let at = -1;
  for (let i = from + 1; i < to; i++) {
    const d = len
      ? Math.abs((b[0] - a[0]) * (pts[i][1] - a[1]) - (b[1] - a[1]) * (pts[i][0] - a[0])) / len
      : dist(a, pts[i]);
    if (d > worst) [worst, at] = [d, i];
  }
  if (worst <= simplify) return [from, to];
  return [...keyPoints(pts, from, at, simplify), ...keyPoints(pts, at, to, simplify).slice(1)];
}

/** Groups of points sharing one coordinate. */
class Shared {
  private readonly parent = new Map<number, number>();
  private readonly members = new Map<number, number[]>();
  private readonly fixed = new Map<number, number>();
  private readonly value: (id: number) => number;
  private readonly spread: number;

  constructor(ids: Iterable<number>, spread: number, value: (id: number) => number) {
    this.value = value;
    this.spread = spread;
    for (const id of ids) {
      this.parent.set(id, id);
      this.members.set(id, [id]);
    }
  }

  private root(id: number): number {
    while (this.parent.get(id) !== id) id = this.parent.get(id)!;
    return id;
  }

  /** `anyway`: even if they are too far apart. */
  join(a: number, b: number, anyway = false) {
    const [ra, rb] = [this.root(a), this.root(b)];
    if (ra === rb) return;
    const all = [...this.members.get(ra)!, ...this.members.get(rb)!];
    const values = all.map(this.value);
    if (!anyway && Math.max(...values) - Math.min(...values) > this.spread) return;
    this.parent.set(rb, ra);
    this.members.set(ra, all);
    this.members.delete(rb);
  }

  /** The whole group goes there, wherever it was. */
  fix(id: number, value: number) {
    this.fixed.set(id, value);
  }

  get(id: number): number {
    const all = this.members.get(this.root(id))!;
    const fixed = all.find((m) => this.fixed.has(m));
    if (fixed !== undefined) return this.fixed.get(fixed)!;
    return Math.round(all.reduce((sum, m) => sum + this.value(m), 0) / all.length);
  }
}

/** Joins two points with straight segments: one if aligned; otherwise, steps as long as possible. */
function connect(a: Pt, b: Pt, maxJog: number): Pt[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  if (!dx || !dy) return [a, b];
  const vertical = Math.abs(dy) >= Math.abs(dx);
  const jogs = Math.ceil(Math.min(Math.abs(dx), Math.abs(dy)) / maxJog);
  const pts: Pt[] = [a];
  for (let i = 0; i < jogs; i++) {
    const main = (i + 0.5) / jogs;
    const side = [i / jogs, (i + 1) / jogs];
    for (const s of side)
      pts.push(
        vertical
          ? [Math.round(a[0] + dx * s), Math.round(a[1] + dy * main)]
          : [Math.round(a[0] + dx * main), Math.round(a[1] + dy * s)],
      );
  }
  return [...pts, b];
}

/**
 * `level`: pairs of points whose street has to come out horizontal however much it slants.
 * `upright`: points that go in a vertical line, all at that `x`.
 * `bends`: streets between two crossings whose way is given, diagonals included; `end`, if any, is where the last one goes.
 */
export function straighten(
  source: number[][], position: (id: number) => Pt, options: Options,
  level: [number, number][] = [], upright: { x: number; nodes: number[] }[] = [],
  bends: Bend[] = [],
): Straightened {
  // A closed loop starts where it joins the rest, not at an arbitrary point.
  const shared = (id: number) => source.filter((l) => l.includes(id)).length > 1;
  const input = source.map((ids) => {
    if (ids.length < 4 || ids[0] !== ids.at(-1) || shared(ids[0])) return ids;
    const at = ids.findIndex(shared);
    return at < 0 ? ids : [...ids.slice(at), ...ids.slice(1, at + 1)];
  });

  // Crossings and ends: lines are cut there, so they stay joined when moved.
  const uses = new Map<number, number>();
  for (const line of input)
    line.forEach((id, i) => uses.set(id, (uses.get(id) ?? 0) + (i === 0 || i === line.length - 1 ? 2 : 1)));

  type Piece = { line: number; ids: number[]; by?: Pt[] };
  const pieces: Piece[] = [];
  const rings: Piece[] = [];
  const loops: Piece[] = [];
  input.forEach((ids, line) => {
    let start = 0;
    for (let i = 1; i < ids.length; i++) {
      if (uses.get(ids[i])! < 2) continue;
      const chain = ids.slice(start, i + 1);
      start = i;
      if (chain[0] === chain.at(-1)) {
        rings.push({ line, ids: chain });
        continue;
      }
      const bend = bends.find((b) => b.from === chain[0] && b.to === chain.at(-1));
      if (bend) {
        pieces.push({ line, ids: chain, by: bend.by });
        continue;
      }
      const pts = chain.map(position);
      const length = lengths(pts).at(-1)!;
      if (length <= options.loop && length > 15 && dist(pts[0], pts.at(-1)!) < length * 0.3) {
        loops.push({ line, ids: chain });
        continue;
      }
      const keys = keyPoints(pts, 0, pts.length - 1, options.simplify);
      for (let k = 1; k < keys.length; k++) pieces.push({ line, ids: chain.slice(keys[k - 1], keys[k] + 1) });
    }
  });

  const ends = new Set([...pieces, ...rings, ...loops].flatMap((p) => [p.ids[0], p.ids.at(-1)!]));
  const xs = new Shared(ends, options.spread, (id) => position(id)[0]);
  const ys = new Shared(ends, options.spread, (id) => position(id)[1]);
  const links = pieces.filter((p) => !p.by).map(({ ids }) => {
    const [a, b] = [ids[0], ids.at(-1)!];
    const [pa, pb] = [position(a), position(b)];
    return { a, b, dx: Math.abs(pa[0] - pb[0]), dy: Math.abs(pa[1] - pb[1]) };
  });
  // What is almost straight goes first; the doubtful parts then adapt to it.
  links.sort((p, q) => Math.min(p.dx, p.dy) - Math.min(q.dx, q.dy));
  for (const { a, b, dx, dy } of links) {
    const short = Math.hypot(dx, dy) < options.merge;
    if (short || dy <= dx * 0.7) ys.join(a, b);
    if (short || dx <= dy * 0.7) xs.join(a, b);
  }
  for (const [a, b] of level) ys.join(a, b, true);
  for (const { x, nodes } of upright) {
    for (const id of nodes) xs.join(nodes[0], id, true);
    xs.fix(nodes[0], x);
  }

  for (const { to, end } of bends) {
    if (!end) continue;
    xs.fix(to, end[0]);
    ys.fix(to, end[1]);
  }

  const result: Straightened = { lines: input.map(() => []), loops: [], controls: [] };
  const moved = (id: number): Pt => [xs.get(id), ys.get(id)];
  for (const { line, ids, by } of pieces) {
    const from = ids.map(position);
    const [start, end] = [moved(ids[0]), moved(ids.at(-1)!)];
    const to = by ? [start, ...by, end] : connect(start, end, options.jog);
    result.lines[line].push(to);
    const [fromAcc, toAcc] = [lengths(from), lengths(to)];
    const steps = Math.max(1, Math.ceil(fromAcc.at(-1)! / 3));
    for (let s = 0; s <= steps; s++)
      result.controls.push({ from: along(from, fromAcc, s / steps), to: along(to, toAcc, s / steps) });
  }
  // A loop that leaves and enters through the same point becomes a rectangle.
  for (const { line, ids } of rings) {
    const pts = ids.map(position);
    const [ax, ay] = moved(ids[0]);
    const [ox, oy] = [ax - pts[0][0], ay - pts[0][1]];
    const px = pts.map((p) => p[0] + ox);
    const py = pts.map((p) => p[1] + oy);
    let [x0, x1] = [Math.round(Math.min(...px)), Math.round(Math.max(...px))];
    let [y0, y1] = [Math.round(Math.min(...py)), Math.round(Math.max(...py))];
    // The side closest to the entrance is adjusted to pass through it.
    const near = Math.min(ax - x0, x1 - ax, ay - y0, y1 - ay);
    if (near === ax - x0) x0 = ax;
    else if (near === x1 - ax) x1 = ax;
    else if (near === ay - y0) y0 = ay;
    else y1 = ay;
    result.lines[line].push([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]);
    for (const p of pts) result.controls.push({ from: p, to: [p[0] + ox, p[1] + oy] });
  }
  for (const { line, ids } of loops) {
    const pts = ids.map(position);
    const [a, b] = [moved(ids[0]), moved(ids.at(-1)!)];
    const [ox, oy] = [0, 1].map((k) => (a[k] - pts[0][k] + b[k] - pts.at(-1)![k]) / 2);
    const ring = pts.map((p): Pt => [p[0] + ox, p[1] + oy]);
    result.loops.push({ line, ring: [a, ...ring, b, a] });
    pts.forEach((from, i) => result.controls.push({ from, to: ring[i] }));
  }
  return result;
}

/** Smoothly displaces any point according to how far the nearby lines have moved. */
export function dragBy(controls: Straightened['controls']): (p: Pt) => Pt {
  return ([x, y]) => {
    let total = 1 / 40 ** 3; // far from every street, nothing moves
    let dx = 0;
    let dy = 0;
    for (const { from, to } of controls) {
      const w = 1 / (Math.hypot(from[0] - x, from[1] - y) + 0.05) ** 3;
      total += w;
      dx += w * (to[0] - from[0]);
      dy += w * (to[1] - from[1]);
    }
    return [dx / total, dy / total];
  };
}
