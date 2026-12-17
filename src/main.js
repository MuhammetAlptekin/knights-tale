import Phaser from 'phaser';
import { MainMenuScene } from './scenes/MainMenuScene.js';
import { VillageScene } from './scenes/VillageScene.js';
import { InteriorScene } from './scenes/InteriorScene.js';
import { ThroneRoomScene } from './scenes/ThroneRoomScene.js';
import { CaveScene } from './scenes/CaveScene.js';
import { PortalRealmScene } from './scenes/PortalRealmScene.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { UIScene } from './scenes/UIScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 960,
  height: 600,
  backgroundColor: '#141013',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [
    MainMenuScene,
    VillageScene,
    InteriorScene,
    ThroneRoomScene,
    CaveScene,
    PortalRealmScene,
    CreditsScene,
    UIScene,
  ],
};

new Phaser.Game(config);
