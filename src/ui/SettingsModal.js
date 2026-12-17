import { loadSettings, saveSettings } from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';

export class SettingsModal {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.onSettingsChange = options.onSettingsChange || null;
    this.isOpen = false;
    this.onClose = null;
    this.container = null;
    this.valueNodes = {};
  }

  create() {
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    const mw = Math.min(540, w - 40);
    const mh = Math.min(524, h - 28);
    const mx = Math.floor((w - mw) / 2);
    const my = Math.floor((h - mh) / 2);

    this.container = this.scene.add
      .container(0, 0)
      .setDepth(920)
      .setVisible(false);

    const backdrop = this.scene.add
      .rectangle(w / 2, h / 2, w, h, 0x09070b, 0.78)
      .setInteractive();

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x241914, 0.98);
    bg.fillRect(mx, my, mw, mh);
    bg.lineStyle(4, 0xa16843, 1);
    bg.strokeRect(mx, my, mw, mh);
    bg.lineStyle(2, 0x141013, 1);
    bg.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);

    // Inner decorative border
    bg.lineStyle(1, 0x5c4028, 1);
    bg.strokeRect(mx + 10, my + 10, mw - 20, mh - 20);

    const title = this.scene.add
      .text(w / 2, my + 24, 'AYARLAR', {
        fontFamily: 'monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f5d782',
      })
      .setOrigin(0.5);

    const subtitle = this.scene.add
      .text(w / 2, my + 43, 'Oyun modu, genel ses, müzik, efekt, kayıt ve görüntü ayarları', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#cbb591',
      })
      .setOrigin(0.5);

    this.container.add([backdrop, bg, title, subtitle]);

    const rowX = mx + 32;
    const ctrlX = mx + mw - 32;
    const startY = my + 74;
    const rowStep = 41;

    const notifyChange = (next) => {
      musicManager.applySettings(next);
      this.refresh();
      soundFX.playClick();
      if (this.onSettingsChange) this.onSettingsChange(next);
    };

    // 0. Immortality Mode Toggle
    this.createToggleRow(
      rowX,
      ctrlX,
      startY,
      'Ölümsüzlük Modu',
      'immortalMode',
      () => {
        const cur = loadSettings();
        notifyChange(saveSettings({ immortalMode: !cur.immortalMode }));
      }
    );

    // 1. Master Volume
    this.createVolumeRow(rowX, ctrlX, startY + rowStep, 'Genel Ses Seviyesi', 'masterVolume');

    // 2. Music Toggle
    this.createToggleRow(
      rowX,
      ctrlX,
      startY + rowStep * 2,
      'Müzik',
      'musicEnabled',
      () => {
        const cur = loadSettings();
        notifyChange(saveSettings({ musicEnabled: !cur.musicEnabled }));
      }
    );

    // 3. Music Volume
    this.createVolumeRow(rowX, ctrlX, startY + rowStep * 3, 'Müzik Seviyesi', 'musicVolume');

    // 4. SFX Toggle
    this.createToggleRow(
      rowX,
      ctrlX,
      startY + rowStep * 4,
      'Ses Efektleri',
      'sfxEnabled',
      () => {
        const cur = loadSettings();
        notifyChange(saveSettings({ sfxEnabled: !cur.sfxEnabled }));
      }
    );

    // 5. SFX Volume
    this.createVolumeRow(rowX, ctrlX, startY + rowStep * 5, 'Efekt Ses Seviyesi', 'sfxVolume');

    // 6. Auto-save toggle
    this.createToggleRow(
      rowX,
      ctrlX,
      startY + rowStep * 6,
      'Otomatik Kayıt',
      'autoSave',
      () => {
        const cur = loadSettings();
        notifyChange(saveSettings({ autoSave: !cur.autoSave }));
      }
    );

    // 7. Menu & atmosphere effects
    this.createToggleRow(
      rowX,
      ctrlX,
      startY + rowStep * 7,
      'Menü & Atmosfer Efektleri',
      'menuEffects',
      () => {
        const cur = loadSettings();
        notifyChange(saveSettings({ menuEffects: !cur.menuEffects }));
      }
    );

    // 8. Fullscreen toggle
    const fsY = startY + rowStep * 8;
    const fsLabel = this.scene.add
      .text(rowX, fsY, 'Tam Ekran Modu', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f2e8cf',
      })
      .setOrigin(0, 0.5);

    this.fsBtn = this.scene.add
      .text(ctrlX, fsY, 'AÇ / KAPAT', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#3a281d',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        soundFX.playHover();
        this.fsBtn.setBackgroundColor('#523929');
      })
      .on('pointerout', () => {
        this.fsBtn.setBackgroundColor('#3a281d');
      })
      .on('pointerdown', () => {
        soundFX.playClick();
        if (this.scene.scale.isFullscreen) {
          this.scene.scale.stopFullscreen();
        } else {
          this.scene.scale.startFullscreen();
        }
        this.scene.time.delayedCall(100, () => this.refresh());
      });

    this.container.add([fsLabel, this.fsBtn]);

    // Close button
    const closeBtn = this.scene.add
      .text(w / 2, my + mh - 32, 'KAPAT [ESC]', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#141013',
        backgroundColor: '#d49646',
        padding: { x: 20, y: 8 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        soundFX.playHover();
        closeBtn.setBackgroundColor('#f5d782');
      })
      .on('pointerout', () => {
        closeBtn.setBackgroundColor('#d49646');
      })
      .on('pointerdown', () => {
        soundFX.playBack();
        this.close();
      });

    this.container.add(closeBtn);
    this.refresh();
  }

  createToggleRow(rowX, ctrlX, y, labelText, settingKey, onToggle) {
    const label = this.scene.add
      .text(rowX, y, labelText, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f2e8cf',
      })
      .setOrigin(0, 0.5);

    const btn = this.scene.add
      .text(ctrlX, y, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a8e6cf',
        backgroundColor: '#1a1210',
        padding: { x: 14, y: 6 },
      })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        soundFX.playHover();
        btn.setAlpha(0.88);
      })
      .on('pointerout', () => {
        btn.setAlpha(1);
      })
      .on('pointerdown', onToggle);

    this.valueNodes[settingKey] = btn;
    this.container.add([label, btn]);
  }

  createVolumeRow(rowX, ctrlX, y, labelText, settingKey) {
    const label = this.scene.add
      .text(rowX, y, labelText, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f2e8cf',
      })
      .setOrigin(0, 0.5);

    const plusBtn = this.scene.add
      .text(ctrlX, y, '[ + ]', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#3a281d',
        padding: { x: 8, y: 5 },
      })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => plusBtn.setBackgroundColor('#523929'))
      .on('pointerout', () => plusBtn.setBackgroundColor('#3a281d'))
      .on('pointerdown', () => {
        const cur = loadSettings();
        const next = saveSettings({
          [settingKey]: Math.min(1, cur[settingKey] + 0.1),
        });
        musicManager.applySettings(next);
        this.refresh();
        soundFX.playClick();
        if (this.onSettingsChange) this.onSettingsChange(next);
      });

    const valueText = this.scene.add
      .text(ctrlX - 58, y, '60%', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f5d782',
      })
      .setOrigin(1, 0.5);

    const minusBtn = this.scene.add
      .text(ctrlX - 102, y, '[ - ]', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#3a281d',
        padding: { x: 8, y: 5 },
      })
      .setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => minusBtn.setBackgroundColor('#523929'))
      .on('pointerout', () => minusBtn.setBackgroundColor('#3a281d'))
      .on('pointerdown', () => {
        const cur = loadSettings();
        const next = saveSettings({
          [settingKey]: Math.max(0, cur[settingKey] - 0.1),
        });
        musicManager.applySettings(next);
        this.refresh();
        soundFX.playClick();
        if (this.onSettingsChange) this.onSettingsChange(next);
      });

    this.valueNodes[settingKey] = valueText;
    this.container.add([label, minusBtn, valueText, plusBtn]);
  }

  refresh() {
    if (!this.container) return;
    const s = loadSettings();

    const updateBoolBtn = (key, value) => {
      const btn = this.valueNodes[key];
      if (!btn) return;
      btn.setText(value ? 'AÇIK' : 'KAPALI');
      btn.setColor(value ? '#a8e6cf' : '#f2b8b5');
      btn.setBackgroundColor(value ? '#223b2c' : '#3a1f1f');
    };

    const updatePctText = (key, value) => {
      const txt = this.valueNodes[key];
      if (!txt) return;
      txt.setText(`${Math.round((value ?? 0) * 100)}%`);
    };

    updateBoolBtn('immortalMode', s.immortalMode);
    updateBoolBtn('musicEnabled', s.musicEnabled);
    updateBoolBtn('autoSave', s.autoSave);
    updateBoolBtn('sfxEnabled', s.sfxEnabled);
    updateBoolBtn('menuEffects', s.menuEffects);

    updatePctText('masterVolume', s.masterVolume);
    updatePctText('musicVolume', s.musicVolume);
    updatePctText('sfxVolume', s.sfxVolume);

    if (this.fsBtn) {
      const isFs = Boolean(this.scene.scale?.isFullscreen);
      this.fsBtn.setText(isFs ? 'TAM EKRAN: AÇIK' : 'TAM EKRAN: KAPALI');
    }
  }

  open(onClose = null) {
    if (!this.container) {
      this.create();
    }
    this.onClose = onClose;
    this.isOpen = true;
    this.refresh();
    this.container.setVisible(true);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (this.container) {
      this.container.setVisible(false);
    }
    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }
}
