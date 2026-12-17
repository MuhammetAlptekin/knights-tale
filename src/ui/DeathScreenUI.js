import Phaser from 'phaser';
import { gameState } from '../systems/GameState.js';
import { respawnPlayerSafely, unregisterActiveScene } from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';

export class DeathScreenUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.isTransitioning = false;
    this.buttonsReady = false;
    this.selectedIndex = 0;
    this.sourceSceneKey = null;

    this.container = null;
    this.backdrop = null;
    this.panelGroup = null;
    this.buttons = [];
    this.keys = null;
    this.openTimer = null;
    this.transitionTimer = null;
  }

  create() {
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.container = this.scene.add
      .container(0, 0)
      .setDepth(20000)
      .setVisible(false);

    this.backdrop = this.scene.add
      .rectangle(w / 2, h / 2, w, h, 0x0b0509, 0)
      .setInteractive();

    this.panelGroup = this.scene.add.container(0, 0).setAlpha(0);

    const pw = 420;
    const ph = 266;
    const px = Math.floor((w - pw) / 2);
    const py = Math.floor((h - ph) / 2);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x1b1116, 0.96);
    bg.fillRect(px, py, pw, ph);
    bg.lineStyle(4, 0x8c3b3b, 1);
    bg.strokeRect(px, py, pw, ph);
    bg.lineStyle(2, 0x0d070a, 1);
    bg.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
    bg.lineStyle(1, 0x5c3a28, 1);
    bg.strokeRect(px + 10, py + 10, pw - 20, ph - 20);

    const title = this.scene.add
      .text(w / 2, py + 44, 'ŞÖVALYE KAAN YENİLDİ', {
        fontFamily: 'monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#f27878',
        stroke: '#14080c',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const divider = this.scene.add.graphics();
    divider.fillStyle(0xa65050, 0.85);
    divider.fillRect(w / 2 - 140, py + 72, 280, 2);

    const subtext = this.scene.add
      .text(
        w / 2,
        py + 96,
        'Karanlık bu kez ağır bastı.\nİlerlemen, seviyen ve eşyaların korundu.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#e5d4c0',
          align: 'center',
          lineSpacing: 5,
        }
      )
      .setOrigin(0.5);

    this.panelGroup.add([bg, title, divider, subtext]);

    const btnW = 280;
    const btnH = 42;
    const btnSpecs = [
      {
        label: 'YENİDEN DOĞ',
        y: py + 162,
        primary: true,
        action: () => this.handleRespawn(),
      },
      {
        label: 'ANA MENÜYE DÖN',
        y: py + 216,
        primary: false,
        action: () => this.handleMainMenu(),
      },
    ];

    this.buttons = [];
    btnSpecs.forEach((spec, idx) => {
      const btnContainer = this.scene.add.container(w / 2, spec.y);
      const btnBg = this.scene.add.graphics();
      const btnLabel = this.scene.add
        .text(0, 0, spec.label, {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: spec.primary ? '#fff1b8' : '#e6cfad',
        })
        .setOrigin(0.5);

      const hit = this.scene.add
        .rectangle(0, 0, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          if (!this.buttonsReady || this.isTransitioning) return;
          if (this.selectedIndex !== idx) {
            this.selectedIndex = idx;
            soundFX.playHover();
            this.redrawButtons();
          }
        })
        .on('pointerdown', () => {
          if (!this.buttonsReady || this.isTransitioning) return;
          this.selectedIndex = idx;
          spec.action();
        });

      btnContainer.add([btnBg, btnLabel, hit]);
      this.panelGroup.add(btnContainer);
      this.buttons.push({
        bg: btnBg,
        label: btnLabel,
        rawLabel: spec.label,
        primary: spec.primary,
        bw: btnW,
        bh: btnH,
        action: spec.action,
      });
    });

    this.container.add([this.backdrop, this.panelGroup]);

    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: this.scene.input.keyboard.addKey(Keys.UP),
      down: this.scene.input.keyboard.addKey(Keys.DOWN),
      w: this.scene.input.keyboard.addKey(Keys.W),
      s: this.scene.input.keyboard.addKey(Keys.S),
      enter: this.scene.input.keyboard.addKey(Keys.ENTER),
      space: this.scene.input.keyboard.addKey(Keys.SPACE),
    };

    this.redrawButtons();
  }

  redrawButtons() {
    this.buttons.forEach((btn, idx) => {
      const selected = idx === this.selectedIndex;
      const hw = btn.bw / 2;
      const hh = btn.bh / 2;
      btn.bg.clear();
      btn.bg.fillStyle(
        selected ? (btn.primary ? 0x4f351e : 0x3f2428) : (btn.primary ? 0x2f2116 : 0x25171a),
        0.96
      );
      btn.bg.fillRect(-hw, -hh, btn.bw, btn.bh);
      btn.bg.lineStyle(
        2,
        selected ? 0xffdf73 : btn.primary ? 0xc7923e : 0x854949,
        1
      );
      btn.bg.strokeRect(-hw, -hh, btn.bw, btn.bh);
      btn.label.setText(selected ? `► ${btn.rawLabel} ◄` : btn.rawLabel);
      btn.label.setColor(selected ? '#fff4c2' : '#e6cfad');
    });
  }

  open(sourceSceneKey) {
    if (this.isOpen) return;
    if (!this.container) this.create();

    this.isOpen = true;
    this.isTransitioning = false;
    this.buttonsReady = false;
    this.selectedIndex = 0;
    this.sourceSceneKey = sourceSceneKey || this.scene.sourceSceneKey || 'VillageScene';

    this.backdrop.setAlpha(0);
    this.panelGroup.setAlpha(0);
    this.container.setVisible(true);
    this.redrawButtons();

    this.openTimer = this.scene.time.delayedCall(550, () => {
      if (!this.isOpen || !this.scene?.tweens) return;
      this.scene.tweens.add({
        targets: this.backdrop,
        alpha: 0.86,
        duration: 1100,
        ease: 'Sine.easeOut',
      });
      this.scene.tweens.add({
        targets: this.panelGroup,
        alpha: 1,
        duration: 850,
        delay: 420,
        ease: 'Sine.easeOut',
        onComplete: () => {
          if (this.isOpen && !this.isTransitioning) {
            this.buttonsReady = true;
          }
        },
      });
    });
  }

  handleRespawn() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    this.buttonsReady = false;
    soundFX.playConfirm();
    musicManager.clearCombatState();

    this.scene.tweens.add({
      targets: this.panelGroup,
      alpha: 0,
      duration: 280,
    });
    this.scene.tweens.add({
      targets: this.backdrop,
      alpha: 1,
      duration: 320,
    });

    this.transitionTimer = this.scene.time.delayedCall(350, () => {
      respawnPlayerSafely(this.scene.scene);
    });
  }

  handleMainMenu() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    this.buttonsReady = false;
    soundFX.playBack();
    musicManager.clearCombatState();

    // Restore in-memory HP cleanly without touching or deleting the player's save file
    gameState.knight.hp = Math.max(1, gameState.knight.maxHp || 100);

    this.scene.tweens.add({
      targets: this.panelGroup,
      alpha: 0,
      duration: 260,
    });
    this.scene.tweens.add({
      targets: this.backdrop,
      alpha: 1,
      duration: 300,
    });

    this.transitionTimer = this.scene.time.delayedCall(320, () => {
      const source = this.sourceSceneKey
        ? this.scene.scene.get(this.sourceSceneKey)
        : null;
      unregisterActiveScene(source);
      if (this.sourceSceneKey) {
        this.scene.scene.stop(this.sourceSceneKey);
      }
      this.scene.scene.stop('UIScene');
      this.scene.scene.start('MainMenuScene');
    });
  }

  update() {
    if (!this.isOpen || !this.buttonsReady || this.isTransitioning || !this.keys) return;

    if (
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.w) ||
      Phaser.Input.Keyboard.JustDown(this.keys.down) ||
      Phaser.Input.Keyboard.JustDown(this.keys.s)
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

  destroy() {
    if (this.openTimer) {
      this.openTimer.remove(false);
      this.openTimer = null;
    }
    if (this.transitionTimer) {
      this.transitionTimer.remove(false);
      this.transitionTimer = null;
    }
    this.isOpen = false;
    this.buttonsReady = false;
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
  }
}
