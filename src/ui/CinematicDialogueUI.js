import Phaser from 'phaser';
import { soundFX } from '../systems/SoundFX.js';

/**
 * Sleek bottom-anchored cinematic dialogue UI with optional letterbox bars,
 * left/right expression portrait slot, typewriter text animation, and choice menu.
 */
export class CinematicDialogueUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.letterboxEnabled = true;

    this.callbacks = {
      onAdvanceDone: null,
      onChoiceSelected: null,
    };

    this.currentStep = null;
    this.fullText = '';
    this.revealedCount = 0;
    this.isTyping = false;
    this.typeAccumulator = 0;
    this.nextCharDelay = 22;
    this.voicePitch = 320;
    this.soundCharCounter = 0;

    this.choices = null;
    this.choicesVisible = false;
    this.selectedChoiceIndex = 0;
    this.choiceRows = [];

    this.inputLockUntil = 0;
    this.lastPortraitKey = null;
    this.lastPortraitFrame = null;
    this.lastSide = null;

    this.activeTweens = [];
    this.speakBounceTimer = 0;
    this.promptPulsePhase = 0;
  }

  create() {
    const cam = this.scene.cameras.main;
    const w = cam.width;
    const h = cam.height;

    this.screenW = w;
    this.screenH = h;
    this.boxW = Math.min(760, w - 48);
    this.bottomAnchorY = h - 36; // Cleanly above the 28px bottom letterbox bar

    this.createLetterbox(w, h);
    this.createDialoguePanel(w, h);
    this.setupKeyboard();
  }

  createLetterbox(w, h) {
    this.topBarH = 34;
    this.bottomBarH = 28;

    this.topBar = this.scene.add.container(0, -this.topBarH).setDepth(5000).setVisible(false);
    const topFill = this.scene.add.rectangle(0, 0, w, this.topBarH, 0x0d090c, 0.94).setOrigin(0, 0);
    const topEdge = this.scene.add
      .rectangle(0, this.topBarH - 1, w, 1, 0x8c6239, 0.7)
      .setOrigin(0, 0);
    this.topBar.add([topFill, topEdge]);

    this.bottomBar = this.scene.add.container(0, h).setDepth(5000).setVisible(false);
    const botFill = this.scene.add
      .rectangle(0, 0, w, this.bottomBarH, 0x0d090c, 0.94)
      .setOrigin(0, 0);
    const botEdge = this.scene.add.rectangle(0, 0, w, 1, 0x8c6239, 0.7).setOrigin(0, 0);
    this.bottomBar.add([botFill, botEdge]);
  }

  createDialoguePanel() {
    this.panelContainer = this.scene.add.container(0, 0).setDepth(5010).setVisible(false);

    this.boxBg = this.scene.add.graphics();
    this.clickZone = this.scene.add
      .zone(0, 0, this.boxW, 138)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (!this.isOpen || this.choicesVisible) return;
        this.handleAdvanceInput();
      });

    // Portrait frame + sprite (48x48 scaled 2x -> 96x96 crisp pixel art)
    this.portraitContainer = this.scene.add.container(0, 0);
    this.portraitFrameBg = this.scene.add.graphics();
    this.portraitSprite = this.scene.add
      .sprite(52, 52, 'portrait_king', 0)
      .setOrigin(0.5)
      .setScale(2);
    this.portraitContainer.add([this.portraitFrameBg, this.portraitSprite]);

    this.speakerText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f5d782',
      resolution: 2,
    });

    this.nameDivider = this.scene.add.graphics();

    this.bodyText = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f2e8cf',
      wordWrap: { width: this.boxW - 156 },
      lineSpacing: 5,
      resolution: 2,
    });

    this.continueText = this.scene.add
      .text(0, 0, '[E] Devam Et ▸', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#cfa26d',
        resolution: 2,
      })
      .setOrigin(1, 0.5);

    this.panelContainer.add([
      this.boxBg,
      this.clickZone,
      this.portraitContainer,
      this.speakerText,
      this.nameDivider,
      this.bodyText,
      this.continueText,
    ]);
  }

  setupKeyboard() {
    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: this.scene.input.keyboard.addKey(Keys.UP),
      down: this.scene.input.keyboard.addKey(Keys.DOWN),
      w: this.scene.input.keyboard.addKey(Keys.W),
      s: this.scene.input.keyboard.addKey(Keys.S),
      enter: this.scene.input.keyboard.addKey(Keys.ENTER),
      space: this.scene.input.keyboard.addKey(Keys.SPACE),
      one: this.scene.input.keyboard.addKey(Keys.ONE),
      two: this.scene.input.keyboard.addKey(Keys.TWO),
      three: this.scene.input.keyboard.addKey(Keys.THREE),
      four: this.scene.input.keyboard.addKey(Keys.FOUR),
    };
  }

  stopTweens() {
    for (const tw of this.activeTweens) {
      if (tw && typeof tw.stop === 'function') tw.stop();
      if (tw && typeof tw.remove === 'function') tw.remove();
    }
    this.activeTweens = [];
  }

  open(options = {}, callbacks = {}) {
    this.stopTweens();
    this.isOpen = true;
    this.letterboxEnabled = options.letterbox !== false;
    this.callbacks = {
      onAdvanceDone: callbacks.onAdvanceDone || null,
      onChoiceSelected: callbacks.onChoiceSelected || null,
    };
    this.lastPortraitKey = null;
    this.lastPortraitFrame = null;
    this.lastSide = null;
    this.inputLockUntil = this.scene.time.now + 140;

    if (this.letterboxEnabled) {
      this.topBar.setVisible(true).setY(-this.topBarH);
      this.bottomBar.setVisible(true).setY(this.screenH);

      this.activeTweens.push(
        this.scene.tweens.add({
          targets: this.topBar,
          y: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
        }),
        this.scene.tweens.add({
          targets: this.bottomBar,
          y: this.screenH - this.bottomBarH,
          duration: 320,
          ease: 'Cubic.easeOut',
        })
      );
    } else {
      this.topBar.setVisible(false);
      this.bottomBar.setVisible(false);
    }

    this.panelContainer.setVisible(true).setAlpha(0);
    this.activeTweens.push(
      this.scene.tweens.add({
        targets: this.panelContainer,
        alpha: 1,
        duration: 240,
        ease: 'Sine.easeOut',
      })
    );
  }

  clearChoices() {
    for (const row of this.choiceRows) {
      if (row && row.active) row.destroy();
    }
    this.choiceRows = [];
  }

  drawPortraitFrame(accentColor) {
    const g = this.portraitFrameBg;
    g.clear();
    g.fillStyle(0x120c0e, 1);
    g.fillRect(0, 0, 104, 104);
    g.lineStyle(2, accentColor, 1);
    g.strokeRect(1, 1, 102, 102);
    g.lineStyle(1, 0x141013, 1);
    g.strokeRect(3, 3, 98, 98);
  }

  layoutPanel(step) {
    const hasPortrait = Boolean(step.portraitKey && this.scene.textures.exists(step.portraitKey));
    const side = step.side === 'right' ? 'right' : 'left';
    const boxW = this.boxW;
    const bx = Math.floor((this.screenW - boxW) / 2);

    const textWrapW = hasPortrait ? boxW - 156 : boxW - 44;
    this.bodyText.setWordWrapWidth(textWrapW, false);

    // Measure full text height up front so the box never shifts size while typing
    this.bodyText.setText(step.text || '');
    const measuredBodyH = Math.max(44, this.bodyText.height);

    const choices = Array.isArray(step.choices) && step.choices.length > 0 ? step.choices : null;
    const choiceBlockH = choices ? choices.length * 25 + 14 : 0;
    const minContentH = hasPortrait ? 138 : 122;
    const boxH = Math.max(minContentH, 50 + measuredBodyH + choiceBlockH + 28);
    const by = this.bottomAnchorY - boxH;

    this.boxX = bx;
    this.boxY = by;
    this.boxH = boxH;

    // Draw medieval double-bordered panel
    this.boxBg.clear();
    this.boxBg.fillStyle(0x1d1410, 0.96);
    this.boxBg.fillRect(bx, by, boxW, boxH);
    this.boxBg.lineStyle(3, 0xa6743c, 1);
    this.boxBg.strokeRect(bx, by, boxW, boxH);
    this.boxBg.lineStyle(2, 0x0c080a, 1);
    this.boxBg.strokeRect(bx - 2, by - 2, boxW + 4, boxH + 4);
    this.boxBg.lineStyle(1, 0x5c3e24, 0.9);
    this.boxBg.strokeRect(bx + 4, by + 4, boxW - 8, boxH - 8);

    // Gold corner rivets
    this.boxBg.fillStyle(0xf0b429, 1);
    this.boxBg.fillRect(bx + 3, by + 3, 4, 4);
    this.boxBg.fillRect(bx + boxW - 7, by + 3, 4, 4);
    this.boxBg.fillRect(bx + 3, by + boxH - 7, 4, 4);
    this.boxBg.fillRect(bx + boxW - 7, by + boxH - 7, 4, 4);

    this.clickZone.setPosition(bx, by).setSize(boxW, boxH);

    // Position portrait slot on left or right
    let textX = bx + 22;
    if (hasPortrait) {
      const pxPos = side === 'right' ? bx + boxW - 120 : bx + 16;
      const pyPos = by + Math.floor((boxH - 104) / 2);
      textX = side === 'right' ? bx + 20 : bx + 134;

      const accentHex = step.nameColor
        ? Phaser.Display.Color.HexStringToColor(step.nameColor).color
        : 0xf0b429;
      this.drawPortraitFrame(accentHex);

      this.portraitSprite.setTexture(step.portraitKey, step.portraitFrame || 0);
      this.portraitContainer.setVisible(true);

      const speakerChanged =
        this.lastPortraitKey !== step.portraitKey ||
        this.lastSide !== side ||
        this.lastPortraitFrame !== (step.portraitFrame || 0);

      if (speakerChanged) {
        const slideOffset = side === 'right' ? 12 : -12;
        this.portraitContainer.setPosition(pxPos + slideOffset, pyPos).setAlpha(0.25);
        this.scene.tweens.add({
          targets: this.portraitContainer,
          x: pxPos,
          alpha: 1,
          duration: 180,
          ease: 'Cubic.easeOut',
        });
      } else {
        this.portraitContainer.setPosition(pxPos, pyPos).setAlpha(1);
      }

      this.lastPortraitKey = step.portraitKey;
      this.lastPortraitFrame = step.portraitFrame || 0;
      this.lastSide = side;
    } else {
      this.portraitContainer.setVisible(false);
      this.lastPortraitKey = null;
      this.lastPortraitFrame = null;
      this.lastSide = null;
    }

    this.textAreaX = textX;
    this.speakerText
      .setText(step.speaker || '')
      .setColor(step.nameColor || '#f5d782')
      .setPosition(textX, by + 14);

    this.nameDivider.clear();
    this.nameDivider.fillStyle(0x8c6239, 0.75);
    this.nameDivider.fillRect(textX, by + 35, Math.min(textWrapW, 320), 1);

    this.bodyText.setPosition(textX, by + 42);
    this.choicesStartY = by + 48 + measuredBodyH + 4;
    this.continueText.setPosition(bx + boxW - 18, by + boxH - 15);
  }

  showStep(step) {
    if (!this.isOpen) return;

    this.currentStep = step;
    this.clearChoices();
    this.choicesVisible = false;
    this.selectedChoiceIndex = 0;
    this.choices = Array.isArray(step.choices) && step.choices.length > 0 ? step.choices : null;

    this.layoutPanel(step);

    this.fullText = step.text || '';
    this.revealedCount = 0;
    this.isTyping = this.fullText.length > 0;
    this.typeAccumulator = 0;
    this.nextCharDelay = 20;
    this.soundCharCounter = 0;
    this.voicePitch = step.voicePitch || 320;
    this.inputLockUntil = this.scene.time.now + 130;

    this.bodyText.setText('');
    this.continueText.setText(this.isTyping ? '[E] Hızlandır' : '[E] Devam Et ▸');
    this.continueText.setAlpha(this.isTyping ? 0.65 : 1);

    if (!this.isTyping) {
      this.finishTyping();
    }
  }

  getCharDelay(ch) {
    if (ch === '.' || ch === '!' || ch === '?') return 68;
    if (ch === ',' || ch === ';' || ch === ':') return 40;
    if (ch === ' ') return 12;
    return 20;
  }

  finishTyping() {
    this.isTyping = false;
    this.revealedCount = this.fullText.length;
    this.bodyText.setText(this.fullText);
    this.portraitSprite.setY(52);

    if (this.choices && this.choices.length > 0) {
      this.renderChoices();
    } else {
      this.continueText.setText(this.currentStep?.hasNext ? '[E] Devam Et ▸' : '[E] Bitir');
    }
  }

  renderChoices() {
    this.clearChoices();
    if (!this.choices || this.choices.length === 0) return;

    this.choicesVisible = true;
    const textWrapW = this.portraitContainer.visible ? this.boxW - 156 : this.boxW - 44;

    this.choices.forEach((choice, idx) => {
      const row = this.scene.add
        .text(this.textAreaX, this.choicesStartY + idx * 25, choice.label, {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#e8d7b7',
          backgroundColor: '#140e0c',
          padding: { x: 8, y: 3 },
          wordWrap: { width: textWrapW - 16 },
          resolution: 2,
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          if (this.selectedChoiceIndex !== idx) {
            this.selectedChoiceIndex = idx;
            this.refreshChoiceHighlight();
            soundFX.playHover();
          }
        })
        .on('pointerdown', () => {
          this.selectedChoiceIndex = idx;
          this.confirmSelectedChoice();
        });

      this.panelContainer.add(row);
      this.choiceRows.push(row);
    });

    this.continueText.setText('[W/S] Seç  [E] Onayla').setAlpha(1);
    this.refreshChoiceHighlight();
  }

  refreshChoiceHighlight() {
    this.choiceRows.forEach((row, idx) => {
      const choice = this.choices?.[idx];
      if (!choice) return;
      const selected = idx === this.selectedChoiceIndex;
      row.setText(`${selected ? '▸' : ' '} ${idx + 1}. ${choice.label}`);
      row.setColor(selected ? '#ffdf73' : '#e8d7b7');
      row.setBackgroundColor(selected ? '#4a3122' : '#140e0c');
    });
  }

  confirmSelectedChoice() {
    if (!this.isOpen || !this.choicesVisible || !this.choices?.length) return;
    if (this.scene.time.now < this.inputLockUntil) return;

    this.inputLockUntil = this.scene.time.now + 130;
    soundFX.playConfirm();

    const idx = this.selectedChoiceIndex;
    if (typeof this.callbacks.onChoiceSelected === 'function') {
      this.callbacks.onChoiceSelected(idx);
    }
  }

  handleAdvanceInput() {
    if (!this.isOpen) return;
    if (this.scene.time.now < this.inputLockUntil) return;

    if (this.isTyping) {
      this.finishTyping();
      this.inputLockUntil = this.scene.time.now + 90;
      return;
    }

    if (this.choicesVisible) {
      this.confirmSelectedChoice();
      return;
    }

    soundFX.playClick();
    if (typeof this.callbacks.onAdvanceDone === 'function') {
      this.callbacks.onAdvanceDone();
    }
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.isTyping = false;
    this.choicesVisible = false;
    this.choices = null;
    this.clearChoices();
    this.stopTweens();

    this.activeTweens.push(
      this.scene.tweens.add({
        targets: this.panelContainer,
        alpha: 0,
        duration: 200,
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (this.panelContainer && this.panelContainer.active) {
            this.panelContainer.setVisible(false);
          }
        },
      })
    );

    if (this.letterboxEnabled) {
      this.activeTweens.push(
        this.scene.tweens.add({
          targets: this.topBar,
          y: -this.topBarH,
          duration: 280,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (this.topBar && this.topBar.active) this.topBar.setVisible(false);
          },
        }),
        this.scene.tweens.add({
          targets: this.bottomBar,
          y: this.screenH,
          duration: 280,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (this.bottomBar && this.bottomBar.active) this.bottomBar.setVisible(false);
          },
        })
      );
    }
  }

  update(delta = 16) {
    if (!this.isOpen) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    // Typewriter progression
    if (this.isTyping) {
      this.typeAccumulator += dt;
      while (this.isTyping && this.typeAccumulator >= this.nextCharDelay) {
        this.typeAccumulator -= this.nextCharDelay;
        this.revealedCount += 1;
        const ch = this.fullText[this.revealedCount - 1] || '';
        this.nextCharDelay = this.getCharDelay(ch);

        if (ch && ch !== ' ' && ch !== '\n') {
          this.soundCharCounter += 1;
          if (this.soundCharCounter % 3 === 1) {
            soundFX.playDialogueTick(this.voicePitch);
          }
        }

        if (this.revealedCount >= this.fullText.length) {
          this.finishTyping();
          break;
        }
      }

      if (this.isTyping) {
        this.bodyText.setText(this.fullText.slice(0, this.revealedCount));
        // Subtle speaking portrait micro-motion
        if (this.portraitContainer.visible) {
          this.speakBounceTimer += dt;
          this.portraitSprite.setY(
            Math.floor(this.speakBounceTimer / 140) % 2 === 0 ? 52 : 51
          );
        }
      }
    } else if (!this.choicesVisible) {
      // Gentle prompt pulse when waiting for player advance
      this.promptPulsePhase += dt * 0.006;
      this.continueText.setAlpha(0.68 + Math.sin(this.promptPulsePhase) * 0.32);
    }

    // Choice & advance keyboard controls
    if (this.choicesVisible && this.choices?.length) {
      const len = this.choices.length;
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.up) ||
        Phaser.Input.Keyboard.JustDown(this.keys.w)
      ) {
        this.selectedChoiceIndex = (this.selectedChoiceIndex - 1 + len) % len;
        this.refreshChoiceHighlight();
        soundFX.playHover();
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.down) ||
        Phaser.Input.Keyboard.JustDown(this.keys.s)
      ) {
        this.selectedChoiceIndex = (this.selectedChoiceIndex + 1) % len;
        this.refreshChoiceHighlight();
        soundFX.playHover();
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)
      ) {
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.one) && len >= 1) {
        this.selectedChoiceIndex = 0;
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.two) && len >= 2) {
        this.selectedChoiceIndex = 1;
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.three) && len >= 3) {
        this.selectedChoiceIndex = 2;
        this.confirmSelectedChoice();
      } else if (Phaser.Input.Keyboard.JustDown(this.keys.four) && len >= 4) {
        this.selectedChoiceIndex = 3;
        this.confirmSelectedChoice();
      }
    } else if (
      Phaser.Input.Keyboard.JustDown(this.keys.enter) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space)
    ) {
      this.handleAdvanceInput();
    }
  }

  destroy() {
    this.stopTweens();
    this.clearChoices();
    this.callbacks = { onAdvanceDone: null, onChoiceSelected: null };
    if (this.topBar && this.topBar.active) this.topBar.destroy();
    if (this.bottomBar && this.bottomBar.active) this.bottomBar.destroy();
    if (this.panelContainer && this.panelContainer.active) this.panelContainer.destroy();
    this.isOpen = false;
  }
}
