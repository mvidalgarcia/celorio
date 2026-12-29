/** Seagulls: some wheel around a rock out at sea, others stand on it. */
type Ctx = CanvasRenderingContext2D;

const C: Record<string, string> = {
  k: '#5c6878', w: '#fcfcfc', s: '#ccd8e4', g: '#94a4b4', d: '#2c3038', y: '#f0a820', p: '#e07850',
};

/** Every pose measures the same, so that they can share a texture. Those seen from the side look right. */
export const GULL = { width: 22, height: 16 };

/** Row of the feet in the standing poses. */
export const GULL_FEET = 15;

const POSES = {
  stand: [
    '', '', '',
    '............kkk',
    '...........kwwwk',
    '...........kwdwk',
    '...........kwwwyyy',
    '..........kwwwk',
    '....kkkkkkwwwwk',
    '.ddkggggggwwwwk',
    '..ddgggggggwwwk',
    '....kkggggwwwk',
    '......ksssssk',
    '.......kkkkk',
    '........p.p',
    '........pppp',
  ],
  /** Resting, with the head sunk between the shoulders. */
  rest: [
    '', '', '', '', '',
    '...........kkk',
    '..........kwwwk',
    '..........kwdwyy',
    '....kkkkkkwwwwk',
    '.ddkggggggwwwwk',
    '..ddgggggggwwwk',
    '....kkggggwwwk',
    '......ksssssk',
    '.......kkkkk',
    '........p.p',
    '........pppp',
  ],
  sideUp: [
    '......dd',
    '......kdd',
    '......kggk',
    '.......kggk',
    '.......kgggk',
    '........kgggk.kkk',
    '.kkk....kggggkwwwk',
    '.kwwkkkkkgggggwwdwk',
    '..kwwwwwwggggwwwwwyyy',
    '...kkswwwwwwwwwwkk',
    '.....kkssssssskk',
    '.......kkkkkkk',
  ],
  sideFlat: [
    '', '', '', '', '',
    '..............kkk',
    '.kkk..kkkkkkkkwwwk',
    '.kwwkkggggggggwwdwk',
    '..kwwdddgggggwwwwwyyy',
    '...kkswwwwwwwwwwkk',
    '.....kkssssssskk',
    '.......kkkkkkk',
  ],
  sideDown: [
    '', '', '', '', '',
    '..............kkk',
    '.kkk....kkkkkkwwwk',
    '.kwwkkkkkggggwwwdwk',
    '..kwwwwwkggggwwwwwyyy',
    '...kkswkggggkwwwkk',
    '.....kkkgggkssskk',
    '......kgggkkkkk',
    '......kggk',
    '.....kddk',
    '.....dd',
  ],
  awayUp: [
    '.dd................dd',
    '.kdd......kk......ddk',
    '..kggk...kwwk...kggk',
    '...kgggkkkwwkkkgggk',
    '....kggggwwwwggggk',
    '.....kkggwwwwggkk',
    '.......kkwwwwkk',
    '.........kwwk',
    '.........ksskk',
    '........kswwsk',
    '........kkkkkk',
  ],
  awayFlat: [
    '', '',
    '..........kk',
    '.........kwwk',
    '....kkkkkkwwkkkkkk',
    '.kkgggggggwwgggggggkk',
    'ddggggggggwwggggggggdd',
    'ddd.kkkggwwwwggkkk.ddd',
    '.......kkwwwwkk',
    '.........kwwk',
    '........kswwsk',
    '........kkkkkk',
  ],
  awayDown: [
    '', '',
    '..........kk',
    '.........kwwk',
    '.......kkkwwkkk',
    '.....kkgggwwgggkk',
    '....kggggwwwwggggk',
    '...kggkkkwwwwkkkggk',
    '..kggk...kwwk...kggk',
    '..ddk...kswwsk...kdd',
    '..d.....kkkkkk.....d',
  ],
};
export type GullPose = keyof typeof POSES;
export const GULL_POSES = Object.keys(POSES) as GullPose[];

/** Draws a gull with the top-left corner of its frame at (ox, oy). */
export function drawGull(c: Ctx, pose: GullPose, ox: number, oy: number) {
  POSES[pose].forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (key === '.') return;
      c.fillStyle = C[key];
      c.fillRect(ox + x, oy + y, 1, 1);
    }),
  );
}

export const GULL_SHADOW = { width: 10, height: 4 };

/** Shadow that a flying gull casts on the water. */
export function drawGullShadow(c: Ctx) {
  c.fillStyle = '#283048';
  c.fillRect(2, 0, 6, 4);
  c.fillRect(0, 1, 10, 2);
}

const WINGBEAT = ['Up', 'Flat', 'Down', 'Flat'] as const;

/** Where flying gull `i` is at that time: pixels from the middle of the rock to the point it flies over. */
export function flightAt(i: number, time: number): { x: number; y: number; height: number; pose: GullPose; flip: boolean } {
  const turn = i % 3 === 1 ? -1 : 1; // not all of them wheel the same way
  const angle = turn * (time / (2300 + (i % 4) * 420)) + i * 2.4;
  const sway = 1 + 0.18 * Math.sin(time / 3700 + i * 1.7);
  const wide = (62 + (i % 3) * 24) * sway;
  const high = (44 + (i % 3) * 16) * sway;
  const [vx, vy] = [-Math.sin(angle) * turn * wide, Math.cos(angle) * turn * high];
  // They flap for a while and then glide.
  const beat = time / 130 + i * 1.3;
  const wings = (time / 1000 + i * 1.9) % 5 < 2.6 ? WINGBEAT[Math.floor(beat) % 4] : 'Flat';
  // Flying down the screen they are still seen from the side: there is no pose facing us.
  const away = vy < 0 && -vy > Math.abs(vx) * 1.4;
  return {
    x: Math.round(Math.cos(angle) * wide),
    y: Math.round(Math.sin(angle) * high),
    height: Math.round(30 + (i % 3) * 7 + Math.sin(time / 1100 + i) * 4),
    pose: `${away ? 'away' : 'side'}${wings}`,
    flip: !away && vx < 0,
  };
}

/** What standing gull `i` is doing: every few seconds it may turn round or sink its head. */
export function perchedAt(i: number, time: number): { pose: GullPose; flip: boolean } {
  const spell = Math.floor(time / 2600 + i * 0.37);
  const seed = Math.sin((spell * 31 + i) * 12.9898) * 43758.5453;
  const whim = seed - Math.floor(seed);
  return { pose: whim % 0.5 < 0.2 ? 'rest' : 'stand', flip: whim > 0.5 };
}
