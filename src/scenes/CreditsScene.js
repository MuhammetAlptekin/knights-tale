import Phaser from 'phaser';
import { gameState, DEFAULT_VILLAGE_SPAWN } from '../systems/GameState.js';
import { saveGame, unregisterActiveScene } from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CreditsScene' });
    this.buttonsReady = false;
    this.selectedIndex = 0;
    this.isTransitioning = false;
    this.sparkles = [];
    this.buttons = [];
  }

  init(data) {
    this.returnPos = data?.returnPos || { ...DEFAULT_VILLAGE_SPAWN };
    this.buttonsReady = false;
    this.selectedIndex = 0;
    this.isTransitioning = false;
  }

  create() {
    unregisterActiveScene();
    gameState.markCreditsShown();
    saveGame(null, { force: true, silent: true });

    const cam = this.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.sparkles = [];
    this.buttons = [];

    // Deep obsidian-black background
    this.add.rectangle(w / 2, h / 2, w, h, 0x07050a, 1).setDepth(0);

    // Subtle drifting golden dust particles
    for (let i = 0; i < 32; i++) {
      const sp = this.add
        .rectangle(
          Phaser.Math.Between(20, w - 20),
          Phaser.Math.Between(20, h - 20),
          i % 3 === 0 ? 3 : 2,
          i % 3 === 0 ? 3 : 2,
          i % 2 === 0 ? 0xf5d782 : 0xd49646,
          0.2 + Math.random() * 0.45
        )
        .setDepth(2);
      this.sparkles.push({
        sprite: sp,
        vy: -(8 + Math.random() * 14),
        phase: Math.random() * Math.PI * 2,
      });
    }

    cam.fadeIn(1000, 5, 4, 10);
    musicManager.setCreditsMode();

    const titleText = this.add
      .text(w / 2, 108, "KNIGHT'S TALE", {
        fontFamily: 'monospace',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#f5d782',
        stroke: '#1e1410',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0);

    const subText = this.add
      .text(w / 2, 152, 'KRALLIK KURTULDU — FİNAL', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e8d7b7',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0);

    const divider = this.add.graphics().setDepth(10).setAlpha(0);
    divider.fillStyle(0xd49646, 0.9);
    divider.fillRect(w / 2 - 170, 178, 340, 2);

    // Centered glowing golden credit text (exact name & student number)
    const glowShadow = this.add
      .text(w / 2 + 2, h / 2 - 12, 'MUHAMMET ALPEREN ALPTEKİN', {
        fontFamily: 'monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#8a5a19',
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setAlpha(0);

    const studentName = this.add
      .text(w / 2, h / 2 - 14, 'MUHAMMET ALPEREN ALPTEKİN', {
        fontFamily: 'monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#f5d782',
        stroke: '#3b240b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0);

    const studentNumber = this.add
      .text(w / 2, h / 2 + 34, '24YÖBİ1007', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffe8a3',
        stroke: '#2e1c09',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0);

    this.tweens.add({
      targets: [titleText, subText, divider],
      alpha: 1,
      duration: 1100,
      delay: 300,
      ease: 'Sine.easeOut',
    });

    this.tweens.add({
      targets: [studentName, glowShadow, studentNumber],
      alpha: 1,
      duration: 1400,
      delay: 900,
      ease: 'Sine.easeOut',
      onComplete: () => {
        if (!this.scene.isActive()) return;
        this.tweens.add({
          targets: glowShadow,
          alpha: { from: 0.45, to: 0.95 },
          duration: 1400,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    // Keep credits displayed peacefully before revealing navigation options
    this.time.delayedCall(4600, () => {
      if (!this.scene.isActive()) return;
      this.createPostCreditsButtons(w, h);
    });

    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: this.input.keyboard.addKey(Keys.LEFT),
      right: this.input.keyboard.addKey(Keys.RIGHT),
      a: this.input.keyboard.addKey(Keys.A),
      d: this.input.keyboard.addKey(Keys.D),
      enter: this.input.keyboard.addKey(Keys.ENTER),
      space: this.input.keyboard.addKey(Keys.SPACE),
    };

    this.events.once('shutdown', () => {
      soundFX.stopCreditsMusic();
      this.sparkles = [];
      this.buttons = [];
    });
  }

  createPostCreditsButtons(w, h) {
    const specs = [
      {
        label: 'DÜNYADA SERBEST DOLAŞ',
        x: w / 2 - 150,
        action: () => this.continueFreeRoam(),
      },
      {
        label: 'ANA MENÜYE DÖN',
        x: w / 2 + 150,
        action: () => this.returnToMainMenu(),
      },
    ];

    const by = h - 94;
    const bw = 250;
    const bh = 42;

    specs.forEach((spec, idx) => {
      const container = this.add.container(spec.x, by).setDepth(20).setAlpha(0);
      const bg = this.add.graphics();
      const label = this.add
        .text(0, 0, spec.label, {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f5d782',
        })
        .setOrigin(0.5);

      const hit = this.add
        .rectangle(0, 0, bw, bh, 0x000000, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          this.selectedIndex = idx;
          soundFX.playHover();
          this.redrawButtons();
        })
        .on('pointerdown', () => {
          this.selectedIndex = idx;
          spec.action();
        });

      container.add([bg, label, hit]);
      this.buttons.push({ container, bg, label, bw, bh, rawLabel: spec.label, action: spec.action });

      this.tweens.add({
        targets: container,
        alpha: 1,
        duration: 800,
        ease: 'Sine.easeOut',
      });
    });

    this.buttonsReady = true;
    this.redrawButtons();
  }

  redrawButtons() {
    this.buttons.forEach((btn, idx) => {
      const selected = idx === this.selectedIndex;
      const hw = btn.bw / 2;
      const hh = btn.bh / 2;
      btn.bg.clear();
      btn.bg.fillStyle(selected ? 0x4b3221 : 0x221712, 0.96);
      btn.bg.fillRect(-hw, -hh, btn.bw, btn.bh);
      btn.bg.lineStyle(2, selected ? 0xffdf73 : 0x9c6b3d, 1);
      btn.bg.strokeRect(-hw, -hh, btn.bw, btn.bh);
      btn.label.setText(selected ? `► ${btn.rawLabel} ◄` : btn.rawLabel);
      btn.label.setColor(selected ? '#fff2b2' : '#f5d782');
    });
  }

  continueFreeRoam() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    soundFX.playConfirm();
    this.cameras.main.fadeOut(500, 5, 4, 10);
    this.time.delayedCall(520, () => {
      this.scene.start('VillageScene', {
        spawnPos: { ...DEFAULT_VILLAGE_SPAWN },
        facing: 'down',
      });
    });
  }

  returnToMainMenu() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    soundFX.playConfirm();
    this.cameras.main.fadeOut(500, 5, 4, 10);
    this.time.delayedCall(520, () => {
      this.scene.start('MainMenuScene');
    });
  }

  update(_time, delta) {
    const dt = (Number.isFinite(delta) && delta > 0 ? delta : 16) / 1000;
    const h = this.cameras.main.height;
    const w = this.cameras.main.width;

    for (const sp of this.sparkles) {
      if (!sp.sprite || !sp.sprite.active) continue;
      sp.sprite.y += sp.vy * dt;
      sp.sprite.x += Math.sin(_time * 0.0015 + sp.phase) * 6 * dt;
      if (sp.sprite.y < -10) {
        sp.sprite.y = h + 10;
        sp.sprite.x = Phaser.Math.Between(20, w - 20);
      }
    }

    if (!this.buttonsReady || this.isTransitioning) return;

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.left) ||
      Phaser.Input.Keyboard.JustDown(this.keys.a) ||
      Phaser.Input.Keyboard.JustDown(this.keys.right) ||
      Phaser.Input.Keyboard.JustDown(this.keys.d)
    ) {
      this.selectedIndex = (this.selectedIndex + 1) % this.buttons.length;
      soundFX.playHover();
      this.redrawButtons();
    } else if (
      Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space)
    ) {
      this.buttons[this.selectedIndex]?.action();
    }
  }
}
