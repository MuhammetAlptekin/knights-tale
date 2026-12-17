import {
  saveGame,
  exportSaveToFile,
  loadSettings,
  unregisterActiveScene,
} from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';

export class PauseMenuUI {
  constructor(scene, settingsModal) {
    this.scene = scene;
    this.settingsModal = settingsModal;
    this.isOpen = false;
    this.isTransitioning = false;
    this.onClose = null;
    this.container = null;
    this.toastText = null;
    this.toastTimer = null;
  }

  create() {
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    const mw = 390;
    const mh = 368;
    const mx = Math.floor((w - mw) / 2);
    const my = Math.floor((h - mh) / 2);

    this.container = this.scene.add
      .container(0, 0)
      .setDepth(800)
      .setVisible(false);

    const backdrop = this.scene.add
      .rectangle(w / 2, h / 2, w, h, 0x09070b, 0.72)
      .setInteractive();

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x241914, 0.98);
    bg.fillRect(mx, my, mw, mh);
    bg.lineStyle(4, 0xa16843, 1);
    bg.strokeRect(mx, my, mw, mh);
    bg.lineStyle(2, 0x141013, 1);
    bg.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);
    bg.lineStyle(1, 0x5c4028, 1);
    bg.strokeRect(mx + 10, my + 10, mw - 20, mh - 20);

    const title = this.scene.add
      .text(w / 2, my + 32, 'OYUN MENÜSÜ', {
        fontFamily: 'monospace',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#f5d782',
      })
      .setOrigin(0.5);

    this.container.add([backdrop, bg, title]);

    const actions = [
      {
        label: 'OYUNA DEVAM ET',
        primary: true,
        onClick: () => {
          soundFX.playBack();
          this.close();
        },
      },
      {
        label: 'OYUNU KAYDET',
        onClick: () => {
          const source = this.getSourceScene();
          const res = saveGame(source, { force: true });
          if (res.ok) {
            soundFX.playSave();
            this.showToast('Oyun başarıyla kaydedildi!', true);
          } else {
            soundFX.playError();
            this.showToast(res.error || 'Kayıt başarısız.', false);
          }
        },
      },
      {
        label: 'KAYDI DIŞA AKTAR (JSON)',
        onClick: () => {
          const source = this.getSourceScene();
          const res = exportSaveToFile(source);
          if (res.ok) {
            soundFX.playSave();
            this.showToast(`Dışa aktarıldı: ${res.filename}`, true);
          } else {
            soundFX.playError();
            this.showToast(res.error || 'Dışa aktarma başarısız.', false);
          }
        },
      },
      {
        label: 'AYARLAR',
        onClick: () => {
          soundFX.playClick();
          this.settingsModal.open();
        },
      },
      {
        label: 'ANA MENÜYE DÖN',
        danger: true,
        onClick: () => {
          if (this.isTransitioning) return;
          this.isTransitioning = true;
          soundFX.playConfirm();
          const source = this.getSourceScene();
          if (source && loadSettings().autoSave) {
            saveGame(source, { force: false, silent: true });
          }
          this.isOpen = false;
          this.container.setVisible(false);
          unregisterActiveScene(source);
          if (source) {
            this.scene.scene.stop(source.scene.key);
          }
          this.scene.scene.start('MainMenuScene');
        },
      },
    ];

    const btnW = mw - 64;
    const btnH = 40;
    const startY = my + 78;
    const gap = 48;

    actions.forEach((act, idx) => {
      const by = startY + idx * gap;
      const fillNormal = act.primary
        ? 0x3b2c1a
        : act.danger
        ? 0x381d1d
        : 0x2c1e16;
      const fillHover = act.primary
        ? 0x574023
        : act.danger
        ? 0x572929
        : 0x453023;
      const strokeColor = act.primary
        ? 0xf0b429
        : act.danger
        ? 0xc95b5b
        : 0x8c6239;

      const btnBg = this.scene.add.graphics();
      const drawBtn = (hovered) => {
        btnBg.clear();
        btnBg.fillStyle(hovered ? fillHover : fillNormal, 1);
        btnBg.fillRect(w / 2 - btnW / 2, by - btnH / 2, btnW, btnH);
        btnBg.lineStyle(2, hovered ? 0xffdf73 : strokeColor, 1);
        btnBg.strokeRect(w / 2 - btnW / 2, by - btnH / 2, btnW, btnH);
      };
      drawBtn(false);

      const btnText = this.scene.add
        .text(w / 2, by, act.label, {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: act.danger ? '#f2b8b5' : '#f5d782',
        })
        .setOrigin(0.5);

      const hit = this.scene.add
        .rectangle(w / 2, by, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          soundFX.playHover();
          drawBtn(true);
          btnText.setColor('#ffffff');
        })
        .on('pointerout', () => {
          drawBtn(false);
          btnText.setColor(act.danger ? '#f2b8b5' : '#f5d782');
        })
        .on('pointerdown', act.onClick);

      this.container.add([btnBg, btnText, hit]);
    });

    this.toastText = this.scene.add
      .text(w / 2, my + mh - 24, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a8e6cf',
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.container.add(this.toastText);
  }

  getSourceScene() {
    if (!this.scene.sourceSceneKey) return null;
    return this.scene.scene.get(this.scene.sourceSceneKey) || null;
  }

  showToast(message, isSuccess = true) {
    if (!this.toastText) return;
    this.toastText
      .setText(message)
      .setColor(isSuccess ? '#a8e6cf' : '#f2b8b5')
      .setVisible(true);
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastTimer = this.scene.time.delayedCall(2200, () => {
      if (this.toastText && this.toastText.scene) {
        this.toastText.setVisible(false);
      }
    });
  }

  open(onClose = null) {
    if (!this.container) {
      this.create();
    }
    this.onClose = onClose;
    this.isOpen = true;
    this.isTransitioning = false;
    if (this.toastText) this.toastText.setVisible(false);
    this.container.setVisible(true);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.isTransitioning = false;
    if (this.container) {
      this.container.setVisible(false);
    }
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
