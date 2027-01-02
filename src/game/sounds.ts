import { strokeAt } from '../core/bells.ts';
import { Terrain, type WorldMap } from '../core/map.ts';
import type { Car } from '../core/traffic.ts';
import type { Sky } from './sky.ts';
import { isTyping } from './typing.ts';

/** Tiles from which the sea, the gulls, the bells and the cows can be heard. */
const SEA_REACH = 48;
const GULLS_REACH = 45;
const BELLS_REACH = 190;
const COWS_REACH = 26;
const HORN_REACH = 30;
const CAR_REACH = 15;
const MOTOR_REACH = 22;
const CHEER_REACH = 32;
/** How often the distance to the sea is measured again. */
const LISTEN_MS = 400;
const VOLUME = 0.8;

type Loop = { gain: GainNode; filter: BiquadFilterNode };
type Speakers = { context: AudioContext; out: GainNode; sea: Loop; rain: Loop; wind: Loop; road: Loop; motor: Motor };
type Motor = { gain: GainNode; pitch: AudioParam[]; beat: AudioParam };

/** What can be heard: the sea, the rain, the wind, the gulls and the bells. All of it is made here, without recordings. */
export class Sounds {
  private readonly button = document.getElementById('sound') as HTMLButtonElement;
  private readonly world: WorldMap;
  private readonly church: { x: number; y: number };
  private speakers: Speakers | null = null;
  private muted = localStorage.getItem('sound') === 'off';
  private listenAt = 0;
  private cryAt = 0;
  private clankAt = 0;
  private stroke: number | null = null;

  constructor(world: WorldMap) {
    this.world = world;
    this.church = world.data.buildings.find((b) => b.kind === 'church')!;
    const toggle = () => {
      this.muted = !this.muted;
      localStorage.setItem('sound', this.muted ? 'off' : 'on');
      this.start();
    };
    this.button.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyN' && !isTyping(e) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
    });
    document.addEventListener('visibilitychange', () => this.settle());
    // A phone call stops the sound for good on some phones, until the screen is touched again
    for (const touch of ['pointerup', 'touchend', 'click', 'keydown'])
      window.addEventListener(touch, () => this.speakers && this.speakers.context.state !== 'running' && this.settle());
    this.settle();
  }

  /** Browsers only allow sound after a click or a key, so this has to be called from one. */
  start() {
    if (!this.muted) this.speakers ??= build();
    this.settle();
  }

  private settle() {
    this.button.setAttribute('aria-pressed', String(!this.muted));
    const context = this.speakers?.context;
    if (!context) return;
    void (this.muted || document.hidden ? context.suspend() : context.resume()).catch(() => {});
  }

  /** A ball being hit. */
  kick(hard: boolean) {
    if (this.speakers?.context.state !== 'running') return;
    const { context, out } = this.speakers;
    const now = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(hard ? 0.5 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    const thump = new OscillatorNode(context, { frequency: 190 });
    thump.frequency.exponentialRampToValueAtTime(65, now + 0.1);
    thump.connect(gain).connect(out);
    thump.start(now);
    thump.stop(now + 0.15);
  }

  /** The children shouting a goal, so many tiles away. */
  cheer(away: number) {
    if (this.speakers?.context.state !== 'running' || away > CHEER_REACH) return;
    const { context, out } = this.speakers;
    for (let i = 0; i < 5; i++) {
      const from = context.currentTime + Math.random() * 0.15;
      const long = 0.8 + Math.random() * 0.4;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, from);
      gain.gain.linearRampToValueAtTime(0.05 * (1 - away / CHEER_REACH), from + 0.08);
      gain.gain.linearRampToValueAtTime(0, from + long);
      const mouth = new BiquadFilterNode(context, { type: 'bandpass', frequency: 750 + i * 60, Q: 2.5 });
      const pitch = 330 + i * 42;
      const voice = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch });
      voice.frequency.linearRampToValueAtTime(pitch * 1.25, from + 0.2);
      voice.frequency.linearRampToValueAtTime(pitch * 0.9, from + long);
      voice.connect(mouth).connect(gain).connect(out);
      voice.start(from);
      voice.stop(from + long);
    }
  }

  /** The horn of a car so many tiles away: one long blast, or a short one before it. Each car has its own pitch. */
  horn(car: number, twice: boolean, away: number) {
    if (this.speakers?.context.state !== 'running') return;
    const { context, out } = this.speakers;
    const volume = 0.16 * Math.max(0.15, 1 - away / HORN_REACH);
    const pitch = 350 + ((car * 37) % 110);
    if (twice) blast(context, out, pitch, volume, 0, 0.12);
    blast(context, out, pitch, volume, twice ? 0.2 : 0, 0.55);
  }

  /** Engines and tyres of the cars going by: it swells as they come near and fades as they leave. */
  drive(cars: Car[], at: { x: number; y: number }) {
    if (this.speakers?.context.state !== 'running') return;
    const { context, road } = this.speakers;
    let near = 0;
    // One that is waiting only ticks over
    for (const c of cars) if (c.out) near += Math.max(0, 1 - Math.hypot(c.x - at.x - 0.5, c.y - at.y - 0.5) / CAR_REACH) ** 2 * (c.waiting > 0.3 ? 0.3 : 1);
    near = Math.min(1, near);
    road.gain.gain.setTargetAtTime(near * 1.3, context.currentTime, 0.1);
    road.filter.frequency.setTargetAtTime(300 + near * 900, context.currentTime, 0.1);
  }

  /** The outboard motor of the nearest boat that has one and somebody in it: it ticks over when stopped and revs when under way. */
  outboard(aboard: { x: number; y: number; travel: string; motor: boolean; moving: boolean }[], at: { x: number; y: number }) {
    if (this.speakers?.context.state !== 'running') return;
    const { context, motor } = this.speakers;
    let volume = 0;
    let revs = 0;
    for (const a of aboard) {
      if (a.travel !== 'boat' || !a.motor) continue;
      const near = Math.max(0, 1 - Math.hypot(a.x - at.x, a.y - at.y) / MOTOR_REACH) ** 2;
      const loud = near * (a.moving ? 0.22 : 0.09);
      if (loud > volume) [volume, revs] = [loud, a.moving ? 1 : 0];
    }
    const now = context.currentTime;
    motor.gain.gain.setTargetAtTime(volume, now, 0.12);
    motor.pitch.forEach((pitch, i) => pitch.setTargetAtTime((revs ? 82 : 44) * (i ? 1.52 : 1), now, 0.25));
    motor.beat.setTargetAtTime(revs ? 27 : 11, now, 0.25);
  }

  /** `at` is where the player is, in tiles, and `cows` where the cows are. */
  update(sky: Sky, now: number, time: number, at: { x: number; y: number }, cows: { x: number; y: number }[]) {
    const stroke = strokeAt(now);
    const struck = stroke !== null && stroke !== this.stroke;
    this.stroke = stroke;
    if (!this.speakers || this.speakers.context.state !== 'running') return;
    const { context, out, sea, rain, wind } = this.speakers;
    const inside = at.y >= this.world.data.outdoors;
    if (time >= this.listenAt) {
      this.listenAt = time + LISTEN_MS;
      const ease = (loop: Loop, volume: number) => loop.gain.gain.setTargetAtTime(volume, context.currentTime, 0.5);
      const near = inside ? 0 : Math.max(0, 1 - this.toSea(at) / SEA_REACH);
      const blowing = Math.min(1, sky.weather.wind / 60);
      ease(sea, near ** 1.6 * (1.7 + blowing * 1.3));
      ease(rain, sky.weather.snow ? 0 : (sky.rain > 0 ? 0.2 + sky.rain * 0.6 : 0) * (inside ? 0.5 : 1));
      rain.filter.frequency.setTargetAtTime(inside ? 500 : 5200, context.currentTime, 0.2);
      ease(wind, inside ? 0 : blowing * 0.8);
    }
    if (struck) {
      // Inside a building, as from its door
      const from = this.world.interiorAt(at.x, at.y)?.outside ?? at;
      const far = Math.hypot(this.church.x - from.x, this.church.y - from.y);
      const volume = Math.max(0.03, 1 - far / BELLS_REACH) ** 2;
      bell(context, out, volume * 0.45);
    }
    if (time >= this.clankAt) {
      this.clankAt = time + 500 + Math.random() * 2600;
      const far = Math.min(COWS_REACH, ...cows.map((b) => Math.hypot(b.x - at.x, b.y - at.y)));
      if (!inside && far < COWS_REACH) clank(context, out, 0.09 * (1 - far / COWS_REACH));
    }
    if (time >= this.cryAt) {
      this.cryAt = time + 2500 + Math.random() * 9000;
      if (inside || sky.dark > 0.6 || sky.pouring) return;
      const far = Math.min(...this.world.data.gulls.map((g) => Math.hypot(g.x - at.x, g.y - at.y)));
      if (far < GULLS_REACH) cry(context, out, 0.1 * (1 - far / GULLS_REACH));
    }
  }

  /** Distance in tiles to the nearest sea, roughly: it looks around in rings. */
  private toSea({ x, y }: { x: number; y: number }): number {
    const [cx, cy] = [Math.round(x), Math.round(y)];
    for (let r = 0; r < SEA_REACH; r += 2)
      for (let i = -r; i <= r; i += 2)
        for (const [dx, dy] of [[i, -r], [-r, i], [r, i], [i, r]])
          if (this.world.terrain(cx + dx, cy + dy) === Terrain.Sea) return r;
    return SEA_REACH;
  }
}

function build(): Speakers {
  // Otherwise an iPhone with its ringer off plays nothing
  const { audioSession } = navigator as { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'playback';
  const context = new AudioContext();
  const out = context.createGain();
  out.gain.value = VOLUME;
  // Keeps the sum of everything from distorting
  out.connect(new DynamicsCompressorNode(context, { threshold: -12, ratio: 8 })).connect(context.destination);
  const noise = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const loop = (type: BiquadFilterType, frequency: number, swell?: { every: number; depth: number }): Loop => {
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type, frequency });
    const body = context.createGain();
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(body).connect(gain).connect(out);
    if (swell) {
      // It rises and falls, without ever going quite silent
      body.gain.value = 1 - swell.depth;
      const slow = new OscillatorNode(context, { frequency: 1 / swell.every });
      slow.connect(new GainNode(context, { gain: swell.depth })).connect(body.gain);
      slow.start();
    }
    source.start(0, Math.random() * 5);
    return { gain, filter };
  };
  return {
    context,
    out,
    sea: loop('lowpass', 1300, { every: 7.5, depth: 0.42 }),
    rain: loop('lowpass', 5200),
    road: loop('lowpass', 300),
    wind: loop('bandpass', 320, { every: 11, depth: 0.4 }),
    motor: engine(context, out),
  };
}

/** Two rough tones through a muffled pipe, throbbing with the firing of the cylinder. */
function engine(context: AudioContext, out: AudioNode): Motor {
  const gain = new GainNode(context, { gain: 0 });
  const throb = new GainNode(context, { gain: 0.65 });
  const pipe = new BiquadFilterNode(context, { type: 'lowpass', frequency: 520, Q: 1.4 });
  pipe.connect(throb).connect(gain).connect(out);
  const tones = (['sawtooth', 'square'] as const).map((type, i) => new OscillatorNode(context, { type, frequency: i ? 67 : 44 }));
  const beat = new OscillatorNode(context, { frequency: 11 });
  beat.connect(new GainNode(context, { gain: 0.35 })).connect(throb.gain);
  for (const tone of tones) tone.connect(pipe);
  for (const node of [...tones, beat]) node.start();
  return { gain, pitch: tones.map((t) => t.frequency), beat: beat.frequency };
}

/** One stroke: the partials of a bell, each fading at its own pace. */
function bell(context: AudioContext, out: AudioNode, volume: number) {
  const now = context.currentTime;
  for (const [ratio, strength, seconds] of [[0.5, 0.5, 5], [1, 0.6, 3.6], [1.19, 0.4, 2.8], [1.5, 0.25, 2], [2, 0.45, 1.8], [2.74, 0.2, 0.9], [4.1, 0.12, 0.4]]) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume * strength, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    const tone = new OscillatorNode(context, { frequency: 392 * ratio });
    tone.connect(gain).connect(out);
    tone.start(now);
    tone.stop(now + seconds);
  }
}

/** A car horn: two notes at once, a third apart. */
function blast(context: AudioContext, out: AudioNode, pitch: number, volume: number, after: number, seconds: number) {
  const from = context.currentTime + after;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.015);
  gain.gain.setValueAtTime(volume, from + seconds - 0.04);
  gain.gain.linearRampToValueAtTime(0, from + seconds);
  const filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 2400 });
  filter.connect(gain).connect(out);
  for (const ratio of [1, 1.25]) {
    const tone = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch * ratio });
    tone.connect(filter);
    tone.start(from);
    tone.stop(from + seconds);
  }
}

/** A cowbell: short and a bit out of tune. */
function clank(context: AudioContext, out: AudioNode, volume: number) {
  const now = context.currentTime;
  const pitch = 560 + Math.random() * 180;
  for (const [ratio, strength, seconds] of [[1, 1, 0.5], [1.48, 0.7, 0.35], [2.71, 0.4, 0.15]]) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    const tone = new OscillatorNode(context, { type: 'triangle', frequency: pitch * ratio });
    tone.connect(gain).connect(out);
    tone.start(now);
    tone.stop(now + seconds);
  }
}

/** A few calls of a gull, each one falling in pitch. */
function cry(context: AudioContext, out: AudioNode, volume: number) {
  const pitch = 900 + Math.random() * 250;
  const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: pitch * 2, Q: 1.2 });
  filter.connect(out);
  const calls = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < calls; i++) {
    const from = context.currentTime + i * 0.34;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, from);
    gain.gain.linearRampToValueAtTime(volume, from + 0.04);
    gain.gain.linearRampToValueAtTime(0, from + 0.27);
    const voice = new OscillatorNode(context, { type: 'sawtooth' });
    voice.frequency.setValueAtTime(pitch * 0.8, from);
    voice.frequency.linearRampToValueAtTime(pitch * 1.15, from + 0.07);
    voice.frequency.linearRampToValueAtTime(pitch * 0.72, from + 0.28);
    voice.connect(gain).connect(filter);
    voice.start(from);
    voice.stop(from + 0.3);
  }
}
