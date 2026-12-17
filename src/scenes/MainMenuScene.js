import Phaser from 'phaser';
import mainMenuBgUrl from '../assets/main-menu-bg.png';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { gameState } from '../systems/GameState.js';
import {
  hasValidSave,
  getSaveSummary,
  loadGame,
  clearSave,
  saveGame,
  exportSaveToFile,
  importSaveFromFile,
  loadSettings,
  initLifecycleHooks,
  unregisterActiveScene,
  launchSavedGame,
} from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';
import { SettingsModal } from '../ui/SettingsModal.js';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
    this.buttons = [];
    this.selectedIndex = 0;
    this.confirmModalOpen = false;
    this.isImporting = false;
    this.isTransitioning = false;
    this.titleTween = null;
    this.toastTimer = null;
    this.importLaunchTimer = null;
    this.clouds = [];
    this.leaves = [];
    this.fireflies = [];
    this.glowLights = [];
  }

  preload() {
    if (!this.textures.exists('main_menu_bg')) {
      this.load.image('main_menu_bg', mainMenuBgUrl);
    }
  }

  create() {
    generateAllAssets(this);
    initLifecycleHooks();
    unregisterActiveScene();

    this.buttons = [];
    this.clouds = [];
    this.leaves = [];
    this.fireflies = [];
    this.glowLights = [];
    this.confirmModalOpen = false;
    this.isImporting = false;
    this.isTransitioning = false;
    this.titleTween = null;
    this.toastTimer = null;
    this.importLaunchTimer = null;

    const cam = this.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.createBackgroundLayer(w, h);
    this.createAtmosphereEffects(w, h);
    this.createTitleHeader(w, h);
    this.createMenuButtons(w, h);
    this.createSaveSummaryBar(w, h);
    this.createToastBanner(w, h);
    this.createConfirmModal(w, h);

    this.settingsModal = new SettingsModal(this, {
      onSettingsChange: (nextSettings) => {
        this.applyEffectsVisibility(nextSettings.menuEffects);
        musicManager.applySettings(nextSettings);
      },
    });
    this.settingsModal.create();

    this.applyEffectsVisibility(loadSettings().menuEffects);
    musicManager.applySettings(loadSettings());
    musicManager.setMenuMode();
    this.refreshMenuState();
    this.setupKeyboardInput();

    const onResize = (gameSize) => {
      this.layoutBackground(gameSize.width, gameSize.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);

    this.events.once('shutdown', () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      if (this.titleTween) {
        this.titleTween.stop();
        this.titleTween.remove();
        this.titleTween = null;
      }
      if (this.toastTimer) {
        this.toastTimer.remove(false);
        this.toastTimer = null;
      }
      if (this.importLaunchTimer) {
        this.importLaunchTimer.remove(false);
        this.importLaunchTimer = null;
      }
      if (this.settingsModal?.isOpen) {
        this.settingsModal.close();
      }
      this.isTransitioning = false;
      this.isImporting = false;
      this.confirmModalOpen = false;
    });
  }

  createBackgroundLayer(w, h) {
    if (this.textures.exists('main_menu_bg')) {
      this.bgImage = this.add
        .image(w / 2, h / 2, 'main_menu_bg')
        .setDepth(0);
      this.layoutBackground(w, h);
    } else {
      // Procedural fallback if custom illustration texture failed to load
      this.drawProceduralFallback(w, h);
    }

    // Subtle atmospheric contrast strips so center UI stays crisp while preserving artwork
    const topShade = this.add.graphics().setDepth(5);
    topShade.fillGradientStyle(0x0c0910, 0x0c0910, 0x0c0910, 0x0c0910, 0.72, 0.72, 0, 0);
    topShade.fillRect(0, 0, w, 160);

    const bottomShade = this.add.graphics().setDepth(5);
    bottomShade.fillGradientStyle(0x0c0910, 0x0c0910, 0x0c0910, 0x0c0910, 0, 0, 0.78, 0.78);
    bottomShade.fillRect(0, h - 120, w, 120);

    // Soft center radial dark veil behind menu column only
    this.menuBackdropVeil = this.add
      .ellipse(w / 2, h * 0.56, 370, 330, 0x0d0912, 0.42)
      .setDepth(6);
  }

  layoutBackground(w, h) {
    if (!this.bgImage || !this.bgImage.active) return;
    const tex = this.textures.get('main_menu_bg').getSourceImage();
    if (!tex || !tex.width || !tex.height) return;
    const scale = Math.max(w / tex.width, h / tex.height);
    this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
  }

  drawProceduralFallback(w, h) {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x1b2242, 0x1b2242, 0xc97438, 0xc97438, 1, 1, 1, 1);
    g.fillRect(0, 0, w, h * 0.68);
    g.fillStyle(0x28472a, 1);
    g.fillRect(0, h * 0.62, w, h * 0.38);
    if (this.textures.exists('castle')) {
      this.add.image(w * 0.78, h * 0.5, 'castle').setScale(2.8).setDepth(2);
    }
    if (this.textures.exists('knight')) {
      this.add.sprite(w * 0.16, h * 0.72, 'knight', 0).setScale(4.5).setDepth(3);
    }
  }

  createAtmosphereEffects(w, h) {
    this.effectsContainer = this.add.container(0, 0).setDepth(8);

    // 1. Drifting pixel-art clouds in upper sky
    const cloudConfigs = [
      { x: 140, y: 74, scale: 1.0, speed: 6.5, alpha: 0.28 },
      { x: 460, y: 52, scale: 0.85, speed: 4.5, alpha: 0.22 },
      { x: 780, y: 88, scale: 1.1, speed: 5.5, alpha: 0.25 },
    ];
    for (const cfg of cloudConfigs) {
      const cloud = this.add.graphics();
      cloud.fillStyle(0xffe1b8, cfg.alpha);
      cloud.fillRect(-32, -6, 64, 12);
      cloud.fillRect(-20, -12, 40, 8);
      cloud.fillRect(-8, -16, 20, 6);
      cloud.setPosition(cfg.x, cfg.y).setScale(cfg.scale);
      this.effectsContainer.add(cloud);
      this.clouds.push({ node: cloud, speed: cfg.speed });
    }

    // 2. Warm flickering light halos over distant castle & valley lanterns
    const glowSpecs = [
      { x: w * 0.79, y: h * 0.28, scale: 1.8, tint: 0xffb85c, alpha: 0.22 },
      { x: w * 0.63, y: h * 0.81, scale: 1.1, tint: 0xffa84c, alpha: 0.28 },
      { x: w * 0.72, y: h * 0.86, scale: 1.25, tint: 0xffa84c, alpha: 0.30 },
    ];
    for (let i = 0; i < glowSpecs.length; i++) {
      const sp = glowSpecs[i];
      if (!this.textures.exists('soft_glow')) continue;
      const glow = this.add
        .image(sp.x, sp.y, 'soft_glow')
        .setScale(sp.scale)
        .setTint(sp.tint)
        .setAlpha(sp.alpha)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.effectsContainer.add(glow);
      this.glowLights.push({
        sprite: glow,
        baseAlpha: sp.alpha,
        baseScale: sp.scale,
        phase: i * 1.9,
      });
    }

    // 3. Drifting pixel leaves
    const leafColors = [0xd99643, 0x88c967, 0xe8b84b, 0xc95f42];
    for (let i = 0; i < 14; i++) {
      const leaf = this.add.rectangle(
        Phaser.Math.Between(0, w),
        Phaser.Math.Between(0, h),
        3,
        2,
        leafColors[i % leafColors.length],
        0.65
      );
      this.effectsContainer.add(leaf);
      this.leaves.push({
        node: leaf,
        vx: 14 + Math.random() * 18,
        vy: 10 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 4. Golden fireflies in the forest foreground
    for (let i = 0; i < 16; i++) {
      const fx =
        i % 2 === 0
          ? Phaser.Math.Between(30, Math.floor(w * 0.42))
          : Phaser.Math.Between(Math.floor(w * 0.55), w - 30);
      const fy = Phaser.Math.Between(Math.floor(h * 0.56), h - 25);
      const firefly = this.add.rectangle(fx, fy, 2, 2, 0xffe47a, 0.75);
      this.effectsContainer.add(firefly);
      this.fireflies.push({
        node: firefly,
        baseX: fx,
        baseY: fy,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  applyEffectsVisibility(enabled) {
    if (this.effectsContainer) {
      this.effectsContainer.setVisible(Boolean(enabled));
    }
  }

  createTitleHeader(w) {
    this.titleContainer = this.add.container(w / 2, 76).setDepth(20);

    // Outer dark pixel drop-shadow
    const shadowDeep = this.add
      .text(3, 4, "KNIGHT'S TALE", {
        fontFamily: 'monospace',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#140d10',
      })
      .setOrigin(0.5);

    // Warm bronze mid-shadow
    const shadowMid = this.add
      .text(1, 2, "KNIGHT'S TALE", {
        fontFamily: 'monospace',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#7a4419',
      })
      .setOrigin(0.5);

    // Crisp golden foreground title
    const titleMain = this.add
      .text(0, 0, "KNIGHT'S TALE", {
        fontFamily: 'monospace',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#f5d782',
        stroke: '#1e1410',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    // Ornamental divider line
    const divider = this.add.graphics();
    divider.fillStyle(0x1e1410, 0.9);
    divider.fillRect(-170, 32, 340, 4);
    divider.fillStyle(0xd49646, 1);
    divider.fillRect(-168, 33, 336, 2);
    // Center diamond crest
    divider.fillStyle(0xf5d782, 1);
    divider.fillRect(-5, 29, 10, 10);
    divider.lineStyle(2, 0x1e1410, 1);
    divider.strokeRect(-5, 29, 10, 10);

    const subtitle = this.add
      .text(0, 50, "MEŞEKÖY'ÜN ŞÖVALYESİ", {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f2e8cf',
        stroke: '#141013',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.titleContainer.add([shadowDeep, shadowMid, titleMain, divider, subtitle]);

    this.titleTween = this.tweens.add({
      targets: this.titleContainer,
      y: 72,
      duration: 2400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  createMenuButtons(w) {
    const specs = [
      {
        id: 'new_game',
        label: 'YENİ OYUN',
        action: () => this.handleNewGame(),
      },
      {
        id: 'continue',
        label: 'OYUNA DEVAM ET',
        requiresSave: true,
        action: () => this.handleContinue(),
      },
      {
        id: 'import',
        label: 'KAYIT DOSYASI YÜKLE',
        action: () => this.handleImportSave(),
      },
      {
        id: 'export',
        label: 'KAYIT DOSYASINI DIŞA AKTAR',
        requiresSave: true,
        action: () => this.handleExportSave(),
      },
      {
        id: 'settings',
        label: 'AYARLAR',
        action: () => this.handleOpenSettings(),
      },
    ];

    const btnW = 316;
    const btnH = 40;
    const startY = 188;
    const gap = 50;

    specs.forEach((spec, idx) => {
      const bx = w / 2;
      const by = startY + idx * gap;

      const container = this.add.container(bx, by).setDepth(25);
      const bg = this.add.graphics();
      const label = this.add
        .text(0, 0, spec.label, {
          fontFamily: 'monospace',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#f5d782',
        })
        .setOrigin(0.5);

      const hit = this.add
        .rectangle(0, 0, btnW, btnH, 0x000000, 0)
        .setInteractive({ useHandCursor: true });

      const btnEntry = {
        id: spec.id,
        rawLabel: spec.label,
        requiresSave: Boolean(spec.requiresSave),
        enabled: true,
        hovered: false,
        container,
        bg,
        label,
        hit,
        btnW,
        btnH,
        action: spec.action,
      };

      hit.on('pointerover', () => {
        if (!btnEntry.enabled || this.isModalBlocking()) return;
        if (this.selectedIndex !== idx) {
          this.selectedIndex = idx;
          soundFX.playHover();
        }
        btnEntry.hovered = true;
        this.redrawButtons();
      });

      hit.on('pointerout', () => {
        btnEntry.hovered = false;
        this.redrawButtons();
      });

      hit.on('pointerdown', () => {
        if (this.isModalBlocking()) return;
        if (!btnEntry.enabled) {
          soundFX.playError();
          this.showToast(
            'Kayıtlı oyun bulunamadı. Yeni Oyun başlatabilir veya JSON kayıt yükleyebilirsin.',
            false
          );
          return;
        }
        this.selectedIndex = idx;
        this.redrawButtons();
        spec.action();
      });

      container.add([bg, label, hit]);
      this.buttons.push(btnEntry);
    });
  }

  redrawButtons() {
    this.buttons.forEach((btn, idx) => {
      const isSelected = btn.enabled && (btn.hovered || this.selectedIndex === idx);
      const halfW = btn.btnW / 2;
      const halfH = btn.btnH / 2;

      btn.bg.clear();

      if (!btn.enabled) {
        btn.bg.fillStyle(0x1b1619, 0.72);
        btn.bg.fillRect(-halfW, -halfH, btn.btnW, btn.btnH);
        btn.bg.lineStyle(2, 0x453b40, 0.75);
        btn.bg.strokeRect(-halfW, -halfH, btn.btnW, btn.btnH);
        btn.label.setText(btn.rawLabel);
        btn.label.setColor('#7b7075');
        btn.container.setScale(1);
        return;
      }

      // Outer shadow frame
      btn.bg.fillStyle(0x120d10, 0.92);
      btn.bg.fillRect(-halfW - 2, -halfH - 2, btn.btnW + 4, btn.btnH + 4);

      // Button body
      btn.bg.fillStyle(isSelected ? 0x4b3221 : 0x281b15, 0.95);
      btn.bg.fillRect(-halfW, -halfH, btn.btnW, btn.btnH);

      // Top inner highlight bevel
      btn.bg.fillStyle(isSelected ? 0x6e4a30 : 0x3b281e, 0.9);
      btn.bg.fillRect(-halfW + 2, -halfH + 2, btn.btnW - 4, 4);

      // Border
      btn.bg.lineStyle(2, isSelected ? 0xffdf73 : 0x9c6b3d, 1);
      btn.bg.strokeRect(-halfW, -halfH, btn.btnW, btn.btnH);

      btn.label.setText(isSelected ? `► ${btn.rawLabel} ◄` : btn.rawLabel);
      btn.label.setColor(isSelected ? '#fff2b2' : '#f5d782');
      btn.container.setScale(isSelected ? 1.03 : 1);
    });
  }

  createSaveSummaryBar(w, h) {
    const barY = 442;
    this.summaryBg = this.add.graphics().setDepth(20);
    this.summaryBg.fillStyle(0x1a1214, 0.86);
    this.summaryBg.fillRect(w / 2 - 260, barY - 16, 520, 32);
    this.summaryBg.lineStyle(2, 0x6e4d30, 0.9);
    this.summaryBg.strokeRect(w / 2 - 260, barY - 16, 520, 32);

    this.summaryText = this.add
      .text(w / 2, barY, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#e8d7b7',
      })
      .setOrigin(0.5)
      .setDepth(21);

    this.controlsHint = this.add
      .text(
        w / 2,
        h - 16,
        "[W/S / Oklar] Seçim   [ENTER] Onayla   [Fare] Tıkla   v1.0 • Yerel Kayıt Aktif",
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#cbb591',
          stroke: '#141013',
          strokeThickness: 3,
        }
      )
      .setOrigin(0.5)
      .setDepth(21);
  }

  createToastBanner(w) {
    this.toastContainer = this.add
      .container(w / 2, 488)
      .setDepth(50)
      .setVisible(false);

    this.toastBg = this.add.graphics();
    this.toastText = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a8e6cf',
      })
      .setOrigin(0.5);

    this.toastContainer.add([this.toastBg, this.toastText]);
  }

  showToast(message, isSuccess = true) {
    if (!this.toastContainer || !this.toastText) return;
    this.toastText
      .setText(message)
      .setColor(isSuccess ? '#a8e6cf' : '#ffb4b4');

    const boxW = Math.max(280, Math.min(680, this.toastText.width + 36));
    const boxH = 30;
    this.toastBg.clear();
    this.toastBg.fillStyle(isSuccess ? 0x182b20 : 0x38191b, 0.95);
    this.toastBg.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    this.toastBg.lineStyle(2, isSuccess ? 0x5ab87d : 0xd95b5b, 1);
    this.toastBg.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);

    this.toastContainer.setVisible(true);
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastTimer = this.time.delayedCall(3400, () => {
      if (this.toastContainer && this.toastContainer.scene) {
        this.toastContainer.setVisible(false);
      }
    });
  }

  createConfirmModal(w, h) {
    const mw = 480;
    const mh = 210;
    const mx = Math.floor((w - mw) / 2);
    const my = Math.floor((h - mh) / 2);

    this.confirmContainer = this.add
      .container(0, 0)
      .setDepth(900)
      .setVisible(false);

    const backdrop = this.add
      .rectangle(w / 2, h / 2, w, h, 0x09070b, 0.78)
      .setInteractive();

    const bg = this.add.graphics();
    bg.fillStyle(0x241914, 0.98);
    bg.fillRect(mx, my, mw, mh);
    bg.lineStyle(4, 0xc95b5b, 1);
    bg.strokeRect(mx, my, mw, mh);
    bg.lineStyle(2, 0x141013, 1);
    bg.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);

    const header = this.add
      .text(w / 2, my + 30, 'MEVCUT KAYIT UYARISI', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffdf73',
      })
      .setOrigin(0.5);

    const msg = this.add
      .text(
        w / 2,
        my + 86,
        'Yeni oyun başlatırsan mevcut ilerlemen silinecek.\nEmin misin?',
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#f2e8cf',
          align: 'center',
          lineSpacing: 6,
          wordWrap: { width: mw - 48 },
        }
      )
      .setOrigin(0.5);

    const confirmBtn = this.add
      .text(w / 2 - 96, my + mh - 42, 'EVET, YENİ BAŞLAT', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#8f2929',
        padding: { x: 14, y: 9 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        soundFX.playHover();
        confirmBtn.setBackgroundColor('#b83939');
      })
      .on('pointerout', () => {
        confirmBtn.setBackgroundColor('#8f2929');
      })
      .on('pointerdown', () => {
        this.closeConfirmModal();
        this.startBrandNewGame();
      });

    const cancelBtn = this.add
      .text(w / 2 + 102, my + mh - 42, 'VAZGEÇ', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#141013',
        backgroundColor: '#d49646',
        padding: { x: 22, y: 9 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        soundFX.playHover();
        cancelBtn.setBackgroundColor('#f5d782');
      })
      .on('pointerout', () => {
        cancelBtn.setBackgroundColor('#d49646');
      })
      .on('pointerdown', () => {
        soundFX.playBack();
        this.closeConfirmModal();
      });

    this.confirmContainer.add([backdrop, bg, header, msg, confirmBtn, cancelBtn]);
  }

  openConfirmModal() {
    this.confirmModalOpen = true;
    this.confirmContainer.setVisible(true);
  }

  closeConfirmModal() {
    this.confirmModalOpen = false;
    this.confirmContainer.setVisible(false);
  }

  refreshMenuState() {
    const summary = getSaveSummary();
    const saveExists = Boolean(summary);

    for (const btn of this.buttons) {
      btn.enabled = btn.requiresSave ? saveExists : true;
      if (btn.hit.input) {
        btn.hit.input.cursor = btn.enabled ? 'pointer' : 'default';
      }
    }

    if (!this.buttons[this.selectedIndex]?.enabled) {
      this.selectedIndex = 0;
    }

    if (summary) {
      this.summaryText
        .setText(
          `Son Kayıt: Gün ${summary.day} • Svy ${summary.level} • ${summary.gold} Altın • ${summary.locationLabel} (${summary.formattedDate})`
        )
        .setColor('#f5d782');
    } else {
      this.summaryText
        .setText('Henüz kayıtlı bir ilerleme yok — Yeni bir maceraya başla')
        .setColor('#cbb591');
    }

    this.redrawButtons();
  }

  isModalBlocking() {
    return (
      this.confirmModalOpen ||
      Boolean(this.settingsModal?.isOpen) ||
      this.isImporting ||
      this.isTransitioning
    );
  }

  setupKeyboardInput() {
    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.keyUp = this.input.keyboard.addKey(Keys.UP);
    this.keyDown = this.input.keyboard.addKey(Keys.DOWN);
    this.keyW = this.input.keyboard.addKey(Keys.W);
    this.keyS = this.input.keyboard.addKey(Keys.S);
    this.keyEnter = this.input.keyboard.addKey(Keys.ENTER);
    this.keySpace = this.input.keyboard.addKey(Keys.SPACE);
    this.keyEsc = this.input.keyboard.addKey(Keys.ESC);
  }

  moveSelection(dir) {
    const len = this.buttons.length;
    for (let step = 1; step <= len; step++) {
      const next = (this.selectedIndex + dir * step + len) % len;
      if (this.buttons[next].enabled) {
        this.selectedIndex = next;
        soundFX.playHover();
        this.redrawButtons();
        return;
      }
    }
  }

  handleNewGame() {
    if (hasValidSave()) {
      soundFX.playClick();
      this.openConfirmModal();
      return;
    }
    this.startBrandNewGame();
  }

  startBrandNewGame() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    soundFX.playConfirm();
    clearSave();
    gameState.reset();
    if (loadSettings().autoSave) {
      saveGame(null, { force: true, silent: true });
    }
    if (this.scene.isActive('UIScene') || this.scene.isPaused('UIScene')) {
      this.scene.stop('UIScene');
    }
    this.scene.start('VillageScene', {
      spawnPos: { ...gameState.location },
      facing: 'down',
    });
  }

  handleContinue() {
    if (this.isTransitioning) return;
    const res = loadGame();
    if (!res.ok) {
      soundFX.playError();
      this.showToast(res.error || 'Geçerli kayıt bulunamadı.', false);
      this.refreshMenuState();
      return;
    }
    this.isTransitioning = true;
    soundFX.playConfirm();
    const launched = launchSavedGame(this.scene, res.data);
    if (!launched) {
      this.isTransitioning = false;
      soundFX.playError();
      this.showToast('Kayıtlı sahne başlatılamadı.', false);
    }
  }

  async handleImportSave() {
    if (this.isImporting || this.isTransitioning) return;
    soundFX.playClick();
    this.isImporting = true;

    let res;
    try {
      res = await importSaveFromFile();
    } catch {
      res = { ok: false, error: 'Kayıt dosyası okunurken bir hata oluştu.' };
    } finally {
      this.isImporting = false;
    }

    // Scene might have been stopped while waiting
    if (!this.scene.isActive()) return;

    if (res.cancelled) {
      return;
    }

    if (!res.ok) {
      soundFX.playError();
      this.showToast(res.error || 'Kayıt dosyası yüklenemedi.', false);
      return;
    }

    soundFX.playSave();
    this.refreshMenuState();
    this.isTransitioning = true;
    this.showToast(
      `Kayıt yüklendi: Gün ${res.data.world.day}, Svy ${res.data.knight.level}. Oyuna devam ediliyor...`,
      true
    );

    if (this.importLaunchTimer) {
      this.importLaunchTimer.remove(false);
    }
    this.importLaunchTimer = this.time.delayedCall(650, () => {
      if (this.scene.isActive()) {
        const launched = launchSavedGame(this.scene, res.data);
        if (!launched) {
          this.isTransitioning = false;
          soundFX.playError();
          this.showToast('Kayıtlı sahne başlatılamadı.', false);
        }
      }
    });
  }

  handleExportSave() {
    const res = exportSaveToFile(null);
    if (!res.ok) {
      soundFX.playError();
      this.showToast(res.error || 'Dışa aktarılacak kayıt bulunamadı.', false);
      return;
    }
    soundFX.playSave();
    this.showToast(`Kayıt dışa aktarıldı: ${res.filename}`, true);
  }

  handleOpenSettings() {
    soundFX.playClick();
    this.settingsModal.open(() => {
      this.applyEffectsVisibility(loadSettings().menuEffects);
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    const cam = this.cameras.main;
    const w = cam.width;
    const h = cam.height;

    if (this.effectsContainer?.visible) {
      for (const c of this.clouds) {
        c.node.x += c.speed * dt;
        if (c.node.x > w + 70) {
          c.node.x = -70;
        }
      }

      for (const g of this.glowLights) {
        const flicker =
          Math.sin(time * 0.005 + g.phase) * 0.04 +
          Math.sin(time * 0.013 + g.phase) * 0.025;
        g.sprite.setAlpha(Phaser.Math.Clamp(g.baseAlpha + flicker, 0.05, 0.65));
        g.sprite.setScale(g.baseScale + flicker * 0.45);
      }

      for (const leaf of this.leaves) {
        leaf.node.x += leaf.vx * dt + Math.sin(time * 0.002 + leaf.phase) * 10 * dt;
        leaf.node.y += leaf.vy * dt;
        if (leaf.node.y > h + 10) {
          leaf.node.y = -10;
          leaf.node.x = Phaser.Math.Between(-20, w);
        }
        if (leaf.node.x > w + 15) {
          leaf.node.x = -15;
        }
      }

      for (const ff of this.fireflies) {
        ff.node.x = ff.baseX + Math.sin(time * 0.0018 + ff.phase) * 10;
        ff.node.y = ff.baseY + Math.cos(time * 0.0022 + ff.phase) * 7;
        ff.node.setAlpha(0.25 + ((Math.sin(time * 0.004 + ff.phase) + 1) * 0.5) * 0.65);
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      if (this.settingsModal?.isOpen) {
        soundFX.playBack();
        this.settingsModal.close();
      } else if (this.confirmModalOpen) {
        soundFX.playBack();
        this.closeConfirmModal();
      }
      return;
    }

    if (this.isModalBlocking()) return;

    if (
      Phaser.Input.Keyboard.JustDown(this.keyUp) ||
      Phaser.Input.Keyboard.JustDown(this.keyW)
    ) {
      this.moveSelection(-1);
    } else if (
      Phaser.Input.Keyboard.JustDown(this.keyDown) ||
      Phaser.Input.Keyboard.JustDown(this.keyS)
    ) {
      this.moveSelection(1);
    } else if (
      Phaser.Input.Keyboard.JustDown(this.keyEnter) ||
      Phaser.Input.Keyboard.JustDown(this.keySpace)
    ) {
      const btn = this.buttons[this.selectedIndex];
      if (btn && btn.enabled) {
        btn.action();
      }
    }
  }
}
