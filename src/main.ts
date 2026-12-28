import Phaser from 'phaser';
import './style.css';
import { Input } from './game/input.ts';
import { WorldScene } from './game/scene.ts';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#4a90e0',
  pixelArt: true,
  banner: false,
  scale: { mode: Phaser.Scale.RESIZE },
  audio: { noAudio: true },
  scene: new WorldScene(new Input(document.getElementById('pad')!)),
});
