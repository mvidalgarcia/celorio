/**
 * Endereza una red de líneas para que todos sus tramos sean horizontales o verticales.
 * Se pierde algo de fidelidad a cambio de poder caminar sin zigzag.
 */
export type Pt = [number, number];

export type Options = {
  /** Desvío (tiles) por debajo del cual una curva se considera recta. */
  simplify: number;
  /** Los tramos más cortos que esto se funden en un solo punto. */
  merge: number;
  /** Cuánto pueden separarse, en origen, los puntos que acaban en la misma recta. */
  spread: number;
  /** Avance lateral máximo de cada escalón al convertir una diagonal. */
  jog: number;
  /** Longitud máxima de un lazo de fondo de saco, que conserva su forma. 0: ninguno. */
  loop: number;
};
export const STREETS: Options = { simplify: 4, merge: 4, spread: 22, jog: 24, loop: 50 };
/** Para lo que bordea las calles: sigue su forma más de cerca. */
export const FENCES: Options = { simplify: 2, merge: 2, spread: 8, jog: 10, loop: 0 };

export type Straightened = {
  /** Una por línea de entrada; cada una con sus tramos ya rectos, en celdas enteras. */
  lines: Pt[][][];
  /** Lazos para dar la vuelta al final de una calle: contorno sin enderezar, ya en su sitio. */
  loops: { line: number; ring: Pt[] }[];
  /** Pares origen → destino, para arrastrar lo que hay alrededor. */
  controls: { from: Pt; to: Pt }[];
};

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function lengths(pts: Pt[]): number[] {
  const acc = [0];
  for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + dist(pts[i - 1], pts[i]));
  return acc;
}

/** Punto a una fracción (0 a 1) del recorrido. */
function along(pts: Pt[], acc: number[], t: number): Pt {
  const want = acc.at(-1)! * t;
  let i = 1;
  while (i < pts.length - 1 && acc[i] < want) i++;
  if (pts.length < 2) return pts[0];
  const f = (want - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
}

/** Douglas-Peucker: índices de los puntos que definen la forma. */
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

/** Grupos de puntos que comparten una coordenada. */
class Shared {
  private readonly parent = new Map<number, number>();
  private readonly members = new Map<number, number[]>();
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

  join(a: number, b: number) {
    const [ra, rb] = [this.root(a), this.root(b)];
    if (ra === rb) return;
    const all = [...this.members.get(ra)!, ...this.members.get(rb)!];
    const values = all.map(this.value);
    if (Math.max(...values) - Math.min(...values) > this.spread) return;
    this.parent.set(rb, ra);
    this.members.set(ra, all);
    this.members.delete(rb);
  }

  get(id: number): number {
    const all = this.members.get(this.root(id))!;
    return Math.round(all.reduce((sum, m) => sum + this.value(m), 0) / all.length);
  }
}

/** Une dos puntos con tramos rectos: uno si están alineados; si no, escalones lo más largos posible. */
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

export function straighten(source: number[][], position: (id: number) => Pt, options: Options): Straightened {
  // Una vuelta cerrada empieza donde se une al resto, no en un punto cualquiera.
  const shared = (id: number) => source.filter((l) => l.includes(id)).length > 1;
  const input = source.map((ids) => {
    if (ids.length < 4 || ids[0] !== ids.at(-1) || shared(ids[0])) return ids;
    const at = ids.findIndex(shared);
    return at < 0 ? ids : [...ids.slice(at), ...ids.slice(1, at + 1)];
  });

  // Cruces y extremos: ahí se cortan las líneas, para que sigan unidas al moverse.
  const uses = new Map<number, number>();
  for (const line of input)
    line.forEach((id, i) => uses.set(id, (uses.get(id) ?? 0) + (i === 0 || i === line.length - 1 ? 2 : 1)));

  type Piece = { line: number; ids: number[] };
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
  const links = pieces.map(({ ids }) => {
    const [a, b] = [ids[0], ids.at(-1)!];
    const [pa, pb] = [position(a), position(b)];
    return { a, b, dx: Math.abs(pa[0] - pb[0]), dy: Math.abs(pa[1] - pb[1]) };
  });
  // Primero lo que ya es casi recto; así lo dudoso se adapta a ello.
  links.sort((p, q) => Math.min(p.dx, p.dy) - Math.min(q.dx, q.dy));
  for (const { a, b, dx, dy } of links) {
    const short = Math.hypot(dx, dy) < options.merge;
    if (short || dy <= dx * 0.7) ys.join(a, b);
    if (short || dx <= dy * 0.7) xs.join(a, b);
  }

  const result: Straightened = { lines: input.map(() => []), loops: [], controls: [] };
  const moved = (id: number): Pt => [xs.get(id), ys.get(id)];
  for (const { line, ids } of pieces) {
    const from = ids.map(position);
    const to = connect(moved(ids[0]), moved(ids.at(-1)!), options.jog);
    result.lines[line].push(to);
    const [fromAcc, toAcc] = [lengths(from), lengths(to)];
    const steps = Math.max(1, Math.ceil(fromAcc.at(-1)! / 3));
    for (let s = 0; s <= steps; s++)
      result.controls.push({ from: along(from, fromAcc, s / steps), to: along(to, toAcc, s / steps) });
  }
  // Una vuelta que sale y entra por el mismo punto pasa a ser un rectángulo.
  for (const { line, ids } of rings) {
    const pts = ids.map(position);
    const [ax, ay] = moved(ids[0]);
    const [ox, oy] = [ax - pts[0][0], ay - pts[0][1]];
    const px = pts.map((p) => p[0] + ox);
    const py = pts.map((p) => p[1] + oy);
    let [x0, x1] = [Math.round(Math.min(...px)), Math.round(Math.max(...px))];
    let [y0, y1] = [Math.round(Math.min(...py)), Math.round(Math.max(...py))];
    // El lado más próximo a la entrada se ajusta para pasar por ella.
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

/** Desplazamiento suave de cualquier punto según lo que se han movido las líneas cercanas. */
export function dragBy(controls: Straightened['controls']): (p: Pt) => Pt {
  return ([x, y]) => {
    let total = 1 / 40 ** 3; // lejos de toda calle, nada se mueve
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
