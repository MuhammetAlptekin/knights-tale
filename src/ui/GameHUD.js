import { gameState } from '../systems/GameState.js';
import { saveGame, loadSettings } from '../systems/SaveManager.js';

// Polished medieval pixel-art HUD, Day/Weather Clock, Hotbar, Dialogue Box, and Chest Storage UI
export class GameHUD {
  constructor(scene) {
    this.scene = scene;
    this.dialogueOpen = false;
    this.chestOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.onInventoryClick = null;
    this.onMenuClick = null;
    this.dialogueLines = [];
    this.dialogueIndex = 0;
    this.dialogueChoices = null;
    this.choicesVisible = false;
    this.selectedChoiceIndex = 0;
    this.choiceRows = [];
    this.onDialogueClose = null;
    this.dialogueSessionId = 0;
    this.toastTimer = null;
    this.saveBadgeTimer = null;
    this.noticeTimer = null;
    this.noticeTween = null;
    this.cinematicMode = false;
    this.hudFadeTween = null;
  }

  create() {
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.screenW = w;
    this.screenH = h;

    this.gameplayHudContainer = this.scene.add.container(0, 0);

    this.createTopLeftStats();
    this.createQuestTracker();
    this.createRestIndicator();
    this.createBossBar(w);
    this.createNoticeBanner(w);
    this.createTopRightClock(w);
    this.createBottomHotbar(w, h);
    this.createDialogueBox(w, h);
    this.createChestModal(w, h);
    this.setupHotbarInput();
  }

  setCinematicHidden(hidden) {
    const hide = Boolean(hidden);
    this.cinematicMode = hide;
    if (!this.gameplayHudContainer || !this.scene?.tweens) return;

    if (this.hudFadeTween) {
      this.hudFadeTween.stop();
      this.hudFadeTween.remove();
      this.hudFadeTween = null;
    }

    if (hide) {
      if (this.menuBtn) this.menuBtn.disableInteractive();
      if (this.invBtn) this.invBtn.disableInteractive();
      this.hudFadeTween = this.scene.tweens.add({
        targets: this.gameplayHudContainer,
        alpha: 0,
        duration: 220,
        ease: 'Sine.easeOut',
        onComplete: () => {
          if (this.gameplayHudContainer && this.gameplayHudContainer.active) {
            this.gameplayHudContainer.setVisible(false);
          }
          this.hudFadeTween = null;
        },
      });
    } else {
      this.gameplayHudContainer.setVisible(true);
      if (this.menuBtn) this.menuBtn.setInteractive({ useHandCursor: true });
      if (this.invBtn) this.invBtn.setInteractive({ useHandCursor: true });
      this.hudFadeTween = this.scene.tweens.add({
        targets: this.gameplayHudContainer,
        alpha: 1,
        duration: 260,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.hudFadeTween = null;
        },
      });
    }
  }

  createTopLeftStats() {
    const g = this.scene.add.graphics();
    g.fillStyle(0x2a1d17, 0.92);
    g.fillRect(14, 14, 224, 98);
    g.lineStyle(3, 0x8c6239, 1);
    g.strokeRect(14, 14, 224, 98);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(12, 12, 228, 102);

    this.levelText = this.scene.add.text(24, 20, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f5d782',
    });

    const canLabel = this.scene.add.text(24, 40, 'CAN', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#f2b8b5',
    });
    g.fillStyle(0x141013, 1);
    g.fillRect(52, 40, 172, 11);
    this.hpBar = this.scene.add.rectangle(54, 42, 168, 7, 0xc93838).setOrigin(0, 0);

    const dpLabel = this.scene.add.text(24, 57, 'DP', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#a8e6cf',
    });
    g.fillStyle(0x141013, 1);
    g.fillRect(52, 57, 172, 9);
    this.xpBar = this.scene.add.rectangle(54, 59, 168, 5, 0x4ca66b).setOrigin(0, 0);

    this.goldText = this.scene.add.text(24, 73, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#ffdf73',
    });

    this.combatStatsText = this.scene.add.text(24, 91, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#cfe3f5',
    });

    this.poisonBadge = this.scene.add
      .text(226, 20, 'ZEHİRLİ', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#b8ff9e',
        backgroundColor: '#1b3d20e6',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(1, 0)
      .setVisible(false);

    this.immortalBadge = this.scene.add
      .text(226, 20, 'ÖLÜMSÜZ', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#3a2b14e6',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(1, 0)
      .setVisible(false);

    this.gameplayHudContainer.add([
      g,
      this.levelText,
      canLabel,
      this.hpBar,
      dpLabel,
      this.xpBar,
      this.goldText,
      this.combatStatsText,
      this.poisonBadge,
      this.immortalBadge,
    ]);
  }

  createQuestTracker() {
    const x = 14;
    const y = 122;
    const w = 244;
    const h = 92;

    this.questContainer = this.scene.add.container(0, 0).setVisible(false);

    const g = this.scene.add.graphics();
    g.fillStyle(0x2a1d17, 0.92);
    g.fillRect(x, y, w, h);
    g.lineStyle(3, 0x8c6239, 1);
    g.strokeRect(x, y, w, h);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(x - 2, y - 2, w + 4, h + 4);

    const header = this.scene.add.text(x + 10, y + 7, 'KRALİYET GÖREVİ', {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#cfa26d',
    });

    this.questTitleText = this.scene.add.text(x + 10, y + 21, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#f5d782',
    });

    this.questDescText = this.scene.add.text(x + 10, y + 37, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#f2e8cf',
      wordWrap: { width: w - 20 },
    });

    this.questProgressText = this.scene.add.text(x + 10, y + 71, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffdf73',
    });

    this.questContainer.add([
      g,
      header,
      this.questTitleText,
      this.questDescText,
      this.questProgressText,
    ]);
    this.gameplayHudContainer.add(this.questContainer);
  }

  createRestIndicator() {
    const x = 14;
    const y = 122;
    const w = 244;
    const h = 76;

    this.restIndicatorContainer = this.scene.add.container(0, 0).setVisible(false);

    const g = this.scene.add.graphics();
    g.fillStyle(0x211b2a, 0.93);
    g.fillRect(x, y, w, h);
    g.lineStyle(3, 0xc7923e, 1);
    g.strokeRect(x, y, w, h);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(x - 2, y - 2, w + 4, h + 4);

    const header = this.scene.add.text(x + 10, y + 7, 'DİNLENME AŞAMASI', {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#cfa8ff',
    });

    const title = this.scene.add.text(x + 10, y + 22, 'Dinlenmen gerekiyor', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffdf73',
    });

    const desc = this.scene.add.text(
      x + 10,
      y + 39,
      "Han veya Şövalye Evi'ndeki yatakta dinlen ve uyu.",
      {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f2e8cf',
        wordWrap: { width: w - 20 },
      }
    );

    this.restIndicatorContainer.add([g, header, title, desc]);
    this.gameplayHudContainer.add(this.restIndicatorContainer);
  }

  createNoticeBanner(w) {
    const bw = Math.min(460, w - 40);
    const bh = 54;
    const bx = Math.floor((w - bw) / 2);
    const by = 74;

    this.noticeBannerW = bw;
    this.noticeBannerH = bh;
    this.noticeBannerX = bx;
    this.noticeBannerY = by;

    this.noticeContainer = this.scene.add
      .container(0, 0)
      .setDepth(10050)
      .setAlpha(0)
      .setVisible(false);

    this.noticeBg = this.scene.add.graphics();
    this.noticeTitleText = this.scene.add
      .text(w / 2, by + 16, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffdf73',
      })
      .setOrigin(0.5);

    this.noticeSubText = this.scene.add
      .text(w / 2, by + 35, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#f2e8cf',
        wordWrap: { width: bw - 28 },
        align: 'center',
      })
      .setOrigin(0.5);

    this.noticeContainer.add([this.noticeBg, this.noticeTitleText, this.noticeSubText]);
  }

  showNotice({ message, subtitle = '', tone = 'info', duration = 3200 } = {}) {
    if (!this.noticeContainer || !this.scene?.tweens || !message) return;

    if (this.noticeTimer) {
      this.noticeTimer.remove(false);
      this.noticeTimer = null;
    }
    if (this.noticeTween) {
      this.noticeTween.stop();
      this.noticeTween.remove();
      this.noticeTween = null;
    }

    const palette = {
      warning: { border: 0xe0a43b, fill: 0x261c16, title: '#ffdf73' },
      success: { border: 0x5ab882, fill: 0x16261d, title: '#a8e6cf' },
      info: { border: 0x8c6239, fill: 0x241914, title: '#f5d782' },
    };
    const style = palette[tone] || palette.info;

    const hasSub = Boolean(subtitle && subtitle.trim().length > 0);
    const bh = hasSub ? 56 : 38;
    this.noticeBg.clear();
    this.noticeBg.fillStyle(style.fill, 0.96);
    this.noticeBg.fillRect(this.noticeBannerX, this.noticeBannerY, this.noticeBannerW, bh);
    this.noticeBg.lineStyle(3, style.border, 1);
    this.noticeBg.strokeRect(this.noticeBannerX, this.noticeBannerY, this.noticeBannerW, bh);
    this.noticeBg.lineStyle(1, 0x141013, 1);
    this.noticeBg.strokeRect(
      this.noticeBannerX - 2,
      this.noticeBannerY - 2,
      this.noticeBannerW + 4,
      bh + 4
    );

    this.noticeTitleText
      .setText(message)
      .setColor(style.title)
      .setY(this.noticeBannerY + (hasSub ? 17 : 19));
    this.noticeSubText
      .setText(hasSub ? subtitle : '')
      .setVisible(hasSub)
      .setY(this.noticeBannerY + 37);

    this.noticeContainer.setVisible(true).setAlpha(0);
    this.noticeTween = this.scene.tweens.add({
      targets: this.noticeContainer,
      alpha: 1,
      duration: 220,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.noticeTween = null;
      },
    });

    this.noticeTimer = this.scene.time.delayedCall(duration, () => {
      if (!this.noticeContainer || !this.noticeContainer.active || !this.scene?.tweens) {
        return;
      }
      this.noticeTween = this.scene.tweens.add({
        targets: this.noticeContainer,
        alpha: 0,
        duration: 380,
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (this.noticeContainer && this.noticeContainer.active) {
            this.noticeContainer.setVisible(false);
          }
          this.noticeTween = null;
        },
      });
    });
  }

  createBossBar(w) {
    const bw = 380;
    const bh = 52;
    const bx = Math.floor((w - bw) / 2);
    const by = 14;

    this.bossBarContainer = this.scene.add.container(0, 0).setVisible(false);

    const g = this.scene.add.graphics();
    g.fillStyle(0x201518, 0.94);
    g.fillRect(bx, by, bw, bh);
    g.lineStyle(3, 0xa16843, 1);
    g.strokeRect(bx, by, bw, bh);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);
    g.fillStyle(0x120d10, 1);
    g.fillRect(bx + 14, by + 28, bw - 28, 12);

    this.bossNameText = this.scene.add.text(bx + 14, by + 8, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffdf73',
    });

    this.bossPhaseText = this.scene.add
      .text(bx + bw - 14, by + 8, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#a8e6cf',
      })
      .setOrigin(1, 0);

    this.bossHpFill = this.scene.add
      .rectangle(bx + 16, by + 30, bw - 32, 8, 0x54c8e8)
      .setOrigin(0, 0);

    this.bossHpMaxWidth = bw - 32;

    this.bossHpText = this.scene.add
      .text(w / 2, by + 34, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.bossBarContainer.add([
      g,
      this.bossNameText,
      this.bossPhaseText,
      this.bossHpFill,
      this.bossHpText,
    ]);
    this.gameplayHudContainer.add(this.bossBarContainer);
  }

  createTopRightClock(w) {
    const boxW = 216;
    const x = w - boxW - 14;
    const g = this.scene.add.graphics();
    g.fillStyle(0x2a1d17, 0.92);
    g.fillRect(x, 14, boxW, 56);
    g.lineStyle(3, 0x8c6239, 1);
    g.strokeRect(x, 14, boxW, 56);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(x - 2, 12, boxW + 4, 60);

    this.timeText = this.scene.add.text(x + 12, 22, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f5d782',
    });

    this.weatherText = this.scene.add.text(x + 12, 42, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#cfe3f5',
    });

    const menuBtn = this.scene.add
      .text(w - 14, 78, '[ESC] Menü', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#2a1d17',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => menuBtn.setBackgroundColor('#453023'))
      .on('pointerout', () => menuBtn.setBackgroundColor('#2a1d17'))
      .on('pointerdown', () => {
        if (this.onMenuClick) this.onMenuClick();
      });

    const menuBorder = this.scene.add.graphics();
    menuBorder.lineStyle(2, 0x8c6239, 1);
    menuBorder.strokeRect(
      menuBtn.x - menuBtn.width,
      menuBtn.y,
      menuBtn.width,
      menuBtn.height
    );

    this.saveBadgeText = this.scene.add
      .text(menuBtn.x - menuBtn.width - 10, 84, 'Kaydedildi', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#a8e6cf',
        backgroundColor: '#1a2e22e6',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(1, 0)
      .setVisible(false);

    this.menuBtn = menuBtn;
    this.gameplayHudContainer.add([
      g,
      this.timeText,
      this.weatherText,
      menuBtn,
      menuBorder,
      this.saveBadgeText,
    ]);
  }

  showSaveBadge() {
    if (!this.saveBadgeText) return;
    this.saveBadgeText.setVisible(true);
    if (this.saveBadgeTimer) this.saveBadgeTimer.remove(false);
    this.saveBadgeTimer = this.scene.time.delayedCall(1600, () => {
      if (this.saveBadgeText && this.saveBadgeText.scene) {
        this.saveBadgeText.setVisible(false);
      }
    });
  }

  createBottomHotbar(w, h) {
    const slots = 6;
    const slotSize = 44;
    const gap = 8;
    const totalW = slots * slotSize + (slots - 1) * gap;
    const startX = (w - totalW) / 2 - 42;
    const y = h - slotSize - 22;

    const g = this.scene.add.graphics();
    g.fillStyle(0x2a1d17, 0.92);
    g.fillRect(startX - 8, y - 8, totalW + 16, slotSize + 16);
    g.lineStyle(3, 0x8c6239, 1);
    g.strokeRect(startX - 8, y - 8, totalW + 16, slotSize + 16);

    const hotbarItems = [g];

    for (let i = 0; i < slots; i++) {
      const sx = startX + i * (slotSize + gap);
      g.fillStyle(0x1a1210, 1);
      g.fillRect(sx, y, slotSize, slotSize);
      g.lineStyle(2, i === 0 ? 0xf0b429 : 0x5c4028, 1);
      g.strokeRect(sx, y, slotSize, slotSize);

      const numText = this.scene.add.text(sx + 4, y + 3, `${i + 1}`, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#a68e6a',
      });
      hotbarItems.push(numText);
    }

    const slotCenterX = (idx) => startX + idx * (slotSize + gap) + slotSize / 2;

    // Slot 1: Dynamic equipped sword
    this.weaponSlotIcon = this.scene.add
      .image(slotCenterX(0), y + slotSize / 2, 'icon_sword')
      .setScale(2.1);

    // Slot 2: Potion
    const s2x = slotCenterX(1);
    const potionImg = this.scene.add.image(s2x, y + slotSize / 2, 'icon_potion').setScale(2.1);
    this.potionCountText = this.scene.add.text(s2x + 8, y + slotSize - 14, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    });

    // Slot 3: Large Potion
    const s3x = slotCenterX(2);
    const largePotionImg = this.scene.add
      .image(s3x, y + slotSize / 2, 'icon_large_potion')
      .setScale(2.1);
    this.largePotionCountText = this.scene.add.text(s3x + 8, y + slotSize - 14, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    });

    // Slot 4: Bread
    const s4x = slotCenterX(3);
    const breadImg = this.scene.add.image(s4x, y + slotSize / 2, 'icon_bread').setScale(2.1);
    this.breadCountText = this.scene.add.text(s4x + 8, y + slotSize - 14, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    });

    // Slot 5: Apple
    const s5x = slotCenterX(4);
    const appleImg = this.scene.add.image(s5x, y + slotSize / 2, 'icon_apple').setScale(2.1);
    this.appleCountText = this.scene.add.text(s5x + 8, y + slotSize - 14, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    });

    // Slot 6: Herbs
    const s6x = slotCenterX(5);
    const herbImg = this.scene.add.image(s6x, y + slotSize / 2, 'icon_herb').setScale(2.1);
    this.herbCountText = this.scene.add.text(s6x + 8, y + slotSize - 14, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
    });

    // Inventory button beside hotbar
    const invBtnX = startX + totalW + 18;
    const invBtn = this.scene.add
      .text(invBtnX, y + slotSize / 2, '[I] Çanta', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#2a1d17',
        padding: { x: 10, y: 12 },
      })
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.onInventoryClick) this.onInventoryClick();
      });
    this.invBtn = invBtn;

    const invBorder = this.scene.add.graphics();
    invBorder.lineStyle(2, 0x8c6239, 1);
    invBorder.strokeRect(invBtn.x, invBtn.y - invBtn.height / 2, invBtn.width, invBtn.height);

    this.hotbarToast = this.scene.add
      .text(w / 2, y - 22, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#a8e6cf',
        backgroundColor: '#1e1822e6',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    const controlsHint = this.scene.add
      .text(
        w / 2,
        h - 9,
        '[WASD] Yürü  [SHIFT] Koş  [SPACE] Kılıç  [E] Etkileşim  [I] Çanta  [2-6] İyileş',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#cbb591',
        }
      )
      .setOrigin(0.5);

    this.gameplayHudContainer.add([
      ...hotbarItems,
      this.weaponSlotIcon,
      potionImg,
      this.potionCountText,
      largePotionImg,
      this.largePotionCountText,
      breadImg,
      this.breadCountText,
      appleImg,
      this.appleCountText,
      herbImg,
      this.herbCountText,
      invBtn,
      invBorder,
      this.hotbarToast,
      controlsHint,
    ]);
  }

  showHotbarToast(message, isSuccess = true) {
    if (!this.hotbarToast) return;
    this.hotbarToast
      .setText(message)
      .setColor(isSuccess ? '#a8e6cf' : '#ffdf73')
      .setVisible(true);
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastTimer = this.scene.time.delayedCall(1500, () => {
      if (this.hotbarToast && this.hotbarToast.scene) {
        this.hotbarToast.setVisible(false);
      }
    });
  }

  setupHotbarInput() {
    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.key1 = this.scene.input.keyboard.addKey(Keys.ONE);
    this.key2 = this.scene.input.keyboard.addKey(Keys.TWO);
    this.key3 = this.scene.input.keyboard.addKey(Keys.THREE);
    this.key4 = this.scene.input.keyboard.addKey(Keys.FOUR);
    this.key5 = this.scene.input.keyboard.addKey(Keys.FIVE);
    this.key6 = this.scene.input.keyboard.addKey(Keys.SIX);
    this.keyUp = this.scene.input.keyboard.addKey(Keys.UP);
    this.keyDown = this.scene.input.keyboard.addKey(Keys.DOWN);
    this.keyW = this.scene.input.keyboard.addKey(Keys.W);
    this.keyS = this.scene.input.keyboard.addKey(Keys.S);
    this.keyEnter = this.scene.input.keyboard.addKey(Keys.ENTER);
  }

  createDialogueBox(w, h) {
    this.dialogueBoxW = Math.min(640, w - 60);
    this.dialogueContainer = this.scene.add.container(0, 0).setVisible(false);

    this.dialogueBg = this.scene.add.graphics();

    this.speakerText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f5d782',
    });

    this.bodyText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f2e8cf',
      wordWrap: { width: this.dialogueBoxW - 36 },
      lineSpacing: 4,
    });

    this.continueText = this.scene.add
      .text(0, 0, '[E] Devam Et', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#cfa26d',
      })
      .setOrigin(1, 0.5);

    this.dialogueContainer.add([
      this.dialogueBg,
      this.speakerText,
      this.bodyText,
      this.continueText,
    ]);

    this.layoutDialogueBox(122);
  }

  layoutDialogueBox(boxH) {
    const boxW = this.dialogueBoxW;
    const bx = (this.screenW - boxW) / 2;
    const by = this.screenH - boxH - 86;

    this.dialogueBoxX = bx;
    this.dialogueBoxY = by;
    this.dialogueBoxH = boxH;

    this.dialogueBg.clear();
    this.dialogueBg.fillStyle(0x241914, 0.96);
    this.dialogueBg.fillRect(bx, by, boxW, boxH);
    this.dialogueBg.lineStyle(4, 0xa16843, 1);
    this.dialogueBg.strokeRect(bx, by, boxW, boxH);
    this.dialogueBg.lineStyle(2, 0x141013, 1);
    this.dialogueBg.strokeRect(bx - 2, by - 2, boxW + 4, boxH + 4);

    this.speakerText.setPosition(bx + 18, by + 13);
    this.bodyText.setPosition(bx + 18, by + 38);
    this.continueText.setPosition(bx + boxW - 18, by + boxH - 15);
  }

  createChestModal(w, h) {
    const mw = 440;
    const mh = 316;
    const mx = (w - mw) / 2;
    const my = (h - mh) / 2 - 16;

    this.chestContainer = this.scene.add.container(0, 0).setVisible(false);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x241914, 0.97);
    bg.fillRect(mx, my, mw, mh);
    bg.lineStyle(4, 0xa16843, 1);
    bg.strokeRect(mx, my, mw, mh);

    const title = this.scene.add
      .text(w / 2, my + 20, 'ŞÖVALYE SANDIĞI (Eşya Saklama)', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f5d782',
      })
      .setOrigin(0.5);

    this.chestContainer.add([bg, title]);

    const items = [
      { key: 'potion', label: 'Can İksiri' },
      { key: 'bread', label: 'Köy Ekmeği' },
      { key: 'iron', label: 'Demir Cevheri' },
      { key: 'herb', label: 'Şifalı Ot' },
      { key: 'steel_ore', label: 'Çelik Cevheri' },
      { key: 'rare_crystal', label: 'Nadir Kristal' },
    ];

    this.chestRows = [];
    items.forEach((item, idx) => {
      const ry = my + 52 + idx * 36;
      const rowText = this.scene.add.text(mx + 22, ry, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f2e8cf',
      });

      const storeBtn = this.scene.add
        .text(mx + mw - 145, ry, '[+ Koy]', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#a8e6cf',
          backgroundColor: '#1a1210',
          padding: { x: 5, y: 2 },
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if (gameState.getItemCount(item.key) > 0) {
            gameState.removeItem(item.key, 1);
            gameState.chest[item.key] = (gameState.chest[item.key] || 0) + 1;
            this.refreshChestRows();
            saveGame();
          }
        });

      const takeBtn = this.scene.add
        .text(mx + mw - 75, ry, '[- Al]', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#ffdf73',
          backgroundColor: '#1a1210',
          padding: { x: 5, y: 2 },
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          if ((gameState.chest[item.key] || 0) > 0) {
            gameState.chest[item.key] -= 1;
            gameState.addItem(item.key, 1);
            this.refreshChestRows();
            saveGame();
          }
        });

      this.chestRows.push({ item, rowText });
      this.chestContainer.add([rowText, storeBtn, takeBtn]);
    });

    const closeHint = this.scene.add
      .text(w / 2, my + mh - 20, '[E] Kapat', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#cfa26d',
      })
      .setOrigin(0.5);
    this.chestContainer.add(closeHint);
  }

  refreshChestRows() {
    for (const r of this.chestRows) {
      const inv = gameState.getItemCount(r.item.key);
      const ch = gameState.chest[r.item.key] || 0;
      r.rowText.setText(`${r.item.label}: Çanta ${inv} | Sandık ${ch}`);
    }
  }

  openChest() {
    this.chestOpen = true;
    this.refreshChestRows();
    this.chestContainer.setVisible(true);
  }

  closeChest() {
    this.chestOpen = false;
    this.chestContainer.setVisible(false);
  }

  clearChoices() {
    for (const row of this.choiceRows) {
      if (row && row.active) row.destroy();
    }
    this.choiceRows = [];
  }

  renderChoices() {
    this.clearChoices();
    if (!this.dialogueChoices || this.dialogueChoices.length === 0) return;

    const startY = this.dialogueBoxY + Math.max(82, 46 + this.bodyText.height + 8);
    const neededH = Math.max(172, startY - this.dialogueBoxY + this.dialogueChoices.length * 22 + 28);
    if (neededH !== this.dialogueBoxH) {
      this.layoutDialogueBox(neededH);
    }

    const rowStartY = this.dialogueBoxY + Math.max(82, 46 + this.bodyText.height + 8);

    this.dialogueChoices.forEach((choice, idx) => {
      const row = this.scene.add
        .text(this.dialogueBoxX + 20, rowStartY + idx * 22, choice.label, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#e8d7b7',
          backgroundColor: '#1a1210',
          padding: { x: 6, y: 2 },
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          this.selectedChoiceIndex = idx;
          this.refreshChoiceHighlight();
        })
        .on('pointerdown', () => {
          this.selectedChoiceIndex = idx;
          this.confirmSelectedChoice();
        });

      this.dialogueContainer.add(row);
      this.choiceRows.push(row);
    });

    this.continueText.setText('[W/S] Seç  [E] Onayla');
    this.refreshChoiceHighlight();
  }

  refreshChoiceHighlight() {
    this.choiceRows.forEach((row, idx) => {
      const choice = this.dialogueChoices[idx];
      const selected = idx === this.selectedChoiceIndex;
      row.setText(`${selected ? '>' : ' '} ${idx + 1}. ${choice.label}`);
      row.setColor(selected ? '#ffdf73' : '#e8d7b7');
      row.setBackgroundColor(selected ? '#4a3122' : '#1a1210');
    });
  }

  confirmSelectedChoice() {
    if (!this.choicesVisible || !this.dialogueChoices?.length) return;
    const choice = this.dialogueChoices[this.selectedChoiceIndex];
    const token = ++this.dialogueSessionId;

    if (choice?.action) {
      choice.action();
    }

    if (this.dialogueSessionId === token) {
      this.closeDialogue();
    }
  }

  closeDialogue() {
    this.dialogueOpen = false;
    this.choicesVisible = false;
    this.dialogueChoices = null;
    this.clearChoices();
    this.dialogueContainer.setVisible(false);

    const cb = this.onDialogueClose;
    this.onDialogueClose = null;
    if (cb) cb();
  }

  openDialogue(speaker, lines, choices = null, onClose = null) {
    this.dialogueSessionId += 1;
    this.dialogueOpen = true;
    this.dialogueLines = lines;
    this.dialogueIndex = 0;
    this.dialogueChoices = choices && choices.length > 0 ? choices : null;
    this.selectedChoiceIndex = 0;
    this.onDialogueClose = onClose;
    this.clearChoices();

    this.speakerText.setText(speaker);
    this.bodyText.setText(this.dialogueLines[0] || '');

    const showImmediately = Boolean(this.dialogueChoices && this.dialogueLines.length <= 1);
    this.choicesVisible = showImmediately;
    this.layoutDialogueBox(showImmediately ? 172 : 122);
    this.continueText.setText(showImmediately ? '[W/S] Seç  [E] Onayla' : '[E] Devam Et');

    if (showImmediately) {
      this.renderChoices();
    }

    this.dialogueContainer.setVisible(true);
  }

  advanceDialogue() {
    if (!this.dialogueOpen) return false;

    if (this.choicesVisible) {
      this.confirmSelectedChoice();
      return this.dialogueOpen;
    }

    this.dialogueIndex++;
    if (this.dialogueIndex >= this.dialogueLines.length) {
      this.closeDialogue();
      return false;
    }

    this.bodyText.setText(this.dialogueLines[this.dialogueIndex]);
    if (this.dialogueChoices && this.dialogueIndex === this.dialogueLines.length - 1) {
      this.choicesVisible = true;
      this.layoutDialogueBox(172);
      this.renderChoices();
    }
    return true;
  }

  update() {
    const k = gameState.knight;
    this.levelText.setText(`SVY ${k.level}  ŞÖVALYE KAAN`);
    this.hpBar.width = Math.max(0, (k.hp / k.maxHp) * 168);
    this.xpBar.width = Math.max(0, (k.xp / k.maxXp) * 168);
    this.goldText.setText(`Altın: ${k.gold}  |  Can: ${k.hp}/${k.maxHp}`);
    this.combatStatsText.setText(
      `SLD: ${gameState.getTotalAttack()}  |  SVN: ${gameState.getTotalDefense()}`
    );

    const equippedWeapon = gameState.getEquippedItem('weapon');
    if (this.weaponSlotIcon) {
      this.weaponSlotIcon.setTexture(equippedWeapon ? equippedWeapon.icon : 'icon_sword');
    }

    const sourceScene = this.scene.sourceSceneKey
      ? this.scene.scene.get(this.scene.sourceSceneKey)
      : null;

    const isPoisoned = Boolean(sourceScene?.knight?.isPoisoned?.());
    if (this.poisonBadge) {
      this.poisonBadge.setVisible(isPoisoned);
    }
    if (this.immortalBadge) {
      this.immortalBadge.setVisible(Boolean(loadSettings().immortalMode) && !isPoisoned);
    }

    const activeQuest = gameState.getActiveRoyalQuest();
    if (activeQuest) {
      this.questContainer.setVisible(true);
      this.questTitleText.setText(activeQuest.title);

      if (activeQuest.id === 'purple_crystals') {
        this.questDescText.setText('Mağaradaki mor kristal damarlarını topla.');
        if (activeQuest.status === 'completed') {
          this.questProgressText
            .setText(`Mor Kristal: ${activeQuest.progress}/${activeQuest.target} — Krala Dön`)
            .setColor('#a8e6cf');
        } else {
          this.questProgressText
            .setText(`Mor Kristal: ${activeQuest.progress}/${activeQuest.target}`)
            .setColor('#e5b8ff');
        }
      } else if (activeQuest.id === 'cave_threat') {
        const m = activeQuest.objectives?.crystal_mage?.current || 0;
        const mT = activeQuest.objectives?.crystal_mage?.target || 3;
        const v = activeQuest.objectives?.venom_spitter?.current || 0;
        const vT = activeQuest.objectives?.venom_spitter?.target || 3;
        this.questDescText.setText(
          `Kristal Büyücüsü: ${m}/${mT}\nZehir Yaratığı: ${v}/${vT}`
        );
        if (activeQuest.status === 'completed') {
          this.questProgressText
            .setText(`Toplam: ${activeQuest.progress}/${activeQuest.target} — Krala Dön`)
            .setColor('#a8e6cf');
        } else {
          this.questProgressText
            .setText(`Toplam: ${activeQuest.progress}/${activeQuest.target}`)
            .setColor('#ffdf73');
        }
      } else if (activeQuest.id === 'ancient_power') {
        this.questDescText.setText("Kadim Mağara Muhafızı'nı yen.");
        if (activeQuest.status === 'completed') {
          this.questProgressText
            .setText(`Kadim Muhafız: ${activeQuest.progress}/${activeQuest.target} — Krala Dön`)
            .setColor('#a8e6cf');
        } else {
          this.questProgressText
            .setText(`Kadim Muhafız: ${activeQuest.progress}/${activeQuest.target}`)
            .setColor('#ffdf73');
        }
      } else if (activeQuest.id === 'beyond_the_portal') {
        if (activeQuest.status === 'completed') {
          this.questDescText.setText(
            gameState.finalQuest?.portalClosed
              ? 'Portal kapandı! Final ödülü için Krala dön.'
              : 'Karanlığın Hükümdarı yenildi! Portaldan çık.'
          );
          this.questProgressText
            .setText(`Aşama: ${activeQuest.progress}/${activeQuest.target} — Krala Dön`)
            .setColor('#a8e6cf');
        } else {
          const inPortal = this.scene.sourceSceneKey === 'PortalRealmScene';
          this.questDescText.setText(
            inPortal
              ? "Düşman dalgalarını temizle ve Karanlığın Hükümdarı'nı yen!"
              : "Muhafızlarla Fısıldayan Orman'daki portala gir."
          );
          this.questProgressText
            .setText(`İlerleme: ${activeQuest.progress}/${activeQuest.target}`)
            .setColor('#e9d5ff');
        }
      } else {
        this.questDescText.setText(
          activeQuest.id === 'village_raid'
            ? 'Köye saldıran baskıncıları püskürt!'
            : "Fısıldayan Orman'da 3 canavarı etkisiz hâle getir."
        );
        if (activeQuest.status === 'completed') {
          this.questProgressText
            .setText(
              `İlerleme: ${activeQuest.progress}/${activeQuest.target} — Tamamlandı! Krala Dön`
            )
            .setColor('#a8e6cf');
        } else {
          this.questProgressText
            .setText(`İlerleme: ${activeQuest.progress}/${activeQuest.target}`)
            .setColor('#ffdf73');
        }
      }
    } else {
      this.questContainer.setVisible(false);
    }

    if (this.restIndicatorContainer) {
      this.restIndicatorContainer.setVisible(!activeQuest && gameState.isRestRequired());
    }

    this.timeText.setText(`Gün ${gameState.day} • ${gameState.getTimeString()}`);
    this.weatherText.setText(`${gameState.getPhaseLabel()} • ${gameState.getWeatherLabel()}`);

    // Update Ancient Cave Guardian Boss Health Bar when active in CaveScene
    if (this.bossBarContainer) {
      const sourceScene = this.scene.sourceSceneKey
        ? this.scene.scene.get(this.scene.sourceSceneKey)
        : null;
      const boss = sourceScene?.boss;
      const knight = sourceScene?.knight;
      const showBoss =
        boss &&
        boss.active &&
        !boss.isDead &&
        !boss.isSleepingBoss &&
        boss.hasAwakenedInScene &&
        knight &&
        (boss.hp < boss.maxHp ||
          Math.hypot(knight.x - boss.x, knight.y - boss.y) < 230);

      if (showBoss) {
        this.bossBarContainer.setVisible(true);
        this.bossNameText.setText(boss.enemyName.toUpperCase());
        const phaseLabel = boss.getPhaseLabel ? boss.getPhaseLabel() : '';
        this.bossPhaseText.setText(phaseLabel);
        if (boss.isFinalBoss) {
          this.bossPhaseText.setColor(
            boss.phase === 3 ? '#ff80a8' : boss.phase === 2 ? '#e9d5ff' : '#c084fc'
          );
          const ratio = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
          this.bossHpFill.width = this.bossHpMaxWidth * ratio;
          this.bossHpFill.setFillStyle(
            boss.phase === 3 ? 0xe11d48 : boss.phase === 2 ? 0xa855f7 : 0x7c3aed
          );
        } else {
          this.bossPhaseText.setColor(
            boss.phase === 3 ? '#ff8080' : boss.phase === 2 ? '#ffcf70' : '#7ae4ff'
          );
          const ratio = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));
          this.bossHpFill.width = this.bossHpMaxWidth * ratio;
          this.bossHpFill.setFillStyle(
            boss.phase === 3 ? 0xd93838 : boss.phase === 2 ? 0xe88b2e : 0x3da8cc
          );
        }
        this.bossHpText.setText(`${Math.max(0, Math.round(boss.hp))} / ${boss.maxHp}`);
      } else {
        this.bossBarContainer.setVisible(false);
      }
    }

    this.potionCountText.setText(`${gameState.getItemCount('potion')}`);
    this.largePotionCountText.setText(`${gameState.getItemCount('large_potion')}`);
    this.breadCountText.setText(`${gameState.getItemCount('bread')}`);
    this.appleCountText.setText(`${gameState.getItemCount('apple')}`);
    this.herbCountText.setText(`${gameState.getItemCount('herb')}`);

    if (this.dialogueOpen && this.choicesVisible && this.dialogueChoices?.length) {
      const len = this.dialogueChoices.length;
      if (
        Phaser.Input.Keyboard.JustDown(this.keyUp) ||
        Phaser.Input.Keyboard.JustDown(this.keyW)
      ) {
        this.selectedChoiceIndex = (this.selectedChoiceIndex - 1 + len) % len;
        this.refreshChoiceHighlight();
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keyDown) ||
        Phaser.Input.Keyboard.JustDown(this.keyS)
      ) {
        this.selectedChoiceIndex = (this.selectedChoiceIndex + 1) % len;
        this.refreshChoiceHighlight();
      } else if (Phaser.Input.Keyboard.JustDown(this.keyEnter)) {
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.key1) && len >= 1) {
        this.selectedChoiceIndex = 0;
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.key2) && len >= 2) {
        this.selectedChoiceIndex = 1;
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.key3) && len >= 3) {
        this.selectedChoiceIndex = 2;
        this.confirmSelectedChoice();
      }
      return;
    }

    const sourceSceneForInput = this.scene.sourceSceneKey
      ? this.scene.scene.get(this.scene.sourceSceneKey)
      : null;
    const isResting = Boolean(
      sourceSceneForInput?.isResting ||
      sourceSceneForInput?.isCutscenePlaying ||
      sourceSceneForInput?.knight?.isSleeping
    );

    if (
      !isResting &&
      !this.dialogueOpen &&
      !this.cinematicMode &&
      !this.chestOpen &&
      !this.shopOpen &&
      !this.inventoryOpen &&
      !this.scene.pauseMenu?.isOpen &&
      !this.scene.settingsModal?.isOpen
    ) {
      const hotbarConsumables = [
        { key: this.key2, itemId: 'potion' },
        { key: this.key3, itemId: 'large_potion' },
        { key: this.key4, itemId: 'bread' },
        { key: this.key5, itemId: 'apple' },
        { key: this.key6, itemId: 'herb' },
      ];

      for (const slot of hotbarConsumables) {
        if (Phaser.Input.Keyboard.JustDown(slot.key) && gameState.getItemCount(slot.itemId) > 0) {
          const res = gameState.useItem(slot.itemId);
          this.showHotbarToast(res.message, res.ok);
          if (res.ok) saveGame();
        }
      }
    }
  }

  destroy() {
    if (this.hudFadeTween) {
      this.hudFadeTween.stop();
      this.hudFadeTween.remove();
      this.hudFadeTween = null;
    }
    if (this.toastTimer) {
      this.toastTimer.remove(false);
      this.toastTimer = null;
    }
    if (this.saveBadgeTimer) {
      this.saveBadgeTimer.remove(false);
      this.saveBadgeTimer = null;
    }
    if (this.noticeTimer) {
      this.noticeTimer.remove(false);
      this.noticeTimer = null;
    }
    if (this.noticeTween) {
      this.noticeTween.stop();
      this.noticeTween.remove();
      this.noticeTween = null;
    }
  }
}
