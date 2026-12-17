import Phaser from 'phaser';

// Expression frame mappings for pixel-art portrait sprite sheets
export const PORTRAIT_EXPRESSIONS = {
  portrait_king: {
    stern: 0,
    commanding: 1,
    pleased: 2,
    neutral: 0,
  },
  portrait_knight: {
    neutral: 0,
    serious: 1,
    surprised: 2,
  },
};

// Reusable actor presets so any NPC, companion, or boss can use cinematic dialogue
export const CINEMATIC_ACTOR_PRESETS = {
  king: {
    speaker: 'Kral Ahmet Han Hazretleri',
    portrait: 'portrait_king',
    defaultExpression: 'stern',
    nameColor: '#f5d782',
    voicePitch: 250,
    side: 'left',
    focusOffsetY: -6,
    zoom: 3.9,
  },
  knight: {
    speaker: 'Şövalye Kaan',
    portrait: 'portrait_knight',
    defaultExpression: 'neutral',
    nameColor: '#cfe3f5',
    voicePitch: 340,
    side: 'right',
    focusOffsetY: -5,
    zoom: 3.9,
  },
  blacksmith: {
    speaker: 'Demirci',
    portrait: 'portrait_blacksmith',
    defaultExpression: 'neutral',
    nameColor: '#f5b971',
    voicePitch: 240,
    side: 'left',
    focusOffsetY: -5,
    zoom: 3.8,
  },
  villager: {
    speaker: 'Köylü',
    portrait: 'portrait_villager',
    defaultExpression: 'neutral',
    nameColor: '#a8e6cf',
    voicePitch: 360,
    side: 'left',
    focusOffsetY: -5,
    zoom: 3.7,
  },
  guard: {
    speaker: 'Muhafız',
    portrait: 'portrait_guard',
    defaultExpression: 'neutral',
    nameColor: '#9fb3c8',
    voicePitch: 285,
    side: 'left',
    focusOffsetY: -5,
    zoom: 3.8,
  },
  elder: {
    speaker: 'Bilge',
    portrait: 'portrait_elder',
    defaultExpression: 'neutral',
    nameColor: '#d9c2f0',
    voicePitch: 300,
    side: 'left',
    focusOffsetY: -5,
    zoom: 3.8,
  },
  boss: {
    speaker: 'Kadim Muhafız',
    portrait: 'portrait_boss',
    defaultExpression: 'neutral',
    nameColor: '#7ae4ff',
    voicePitch: 195,
    side: 'left',
    focusOffsetY: -8,
    zoom: 3.45,
  },
};

export function resolvePortraitFrame(portraitKey, expression = 'neutral') {
  if (!portraitKey) return 0;
  const map = PORTRAIT_EXPRESSIONS[portraitKey];
  if (!map) return 0;
  if (typeof expression === 'number') return expression;
  return map[expression] ?? map.neutral ?? 0;
}

/**
 * Central Shot-Reverse-Shot Cinematic Dialogue Camera & Flow Manager.
 * Keeps character world positions untouched, smoothly tweens Phaser camera
 * scroll & zoom within scene bounds, and cleanly restores player control
 * and follow camera on completion or scene shutdown.
 */
export class CinematicDialogueManager {
  constructor(scene) {
    this.scene = scene;
    this.state = 'idle'; // 'idle' | 'entering' | 'active' | 'exiting'
    this.activeConfig = null;
    this.steps = [];
    this.stepIndex = 0;
    this.savedCamera = null;
    this.activeTweens = [];
    this.dimmedLabels = [];
    this.isDestroyed = false;

    this.onUiAdvanceDone = () => this.handleAdvanceDone();
    this.onUiChoiceSelected = (idx) => this.handleChoiceSelected(idx);

    this.scene.events.on('cinematic-ui-advance-done', this.onUiAdvanceDone);
    this.scene.events.on('cinematic-ui-choice-selected', this.onUiChoiceSelected);

    this.scene.events.once('shutdown', () => this.destroy());
    this.scene.events.once('destroy', () => this.destroy());
  }

  isRunning() {
    return this.state !== 'idle';
  }

  start(config = {}) {
    if (this.isDestroyed || this.state !== 'idle' || this.scene.dialogueOpen) {
      return false;
    }

    // Optional fallback for standard non-cinematic dialogues
    if (config.cinematic === false) {
      this.scene.dialogueOpen = true;
      this.scene.events.emit('open-dialogue', {
        speaker: config.speaker || '',
        lines: config.lines || [],
        choices: config.choices || null,
      });
      return true;
    }

    const steps = Array.isArray(config.steps) ? config.steps : [];
    if (steps.length === 0) {
      return false;
    }

    this.state = 'entering';
    this.scene.dialogueOpen = true;
    this.activeConfig = config;
    this.steps = steps;
    this.stepIndex = 0;

    if (typeof config.onStart === 'function') {
      config.onStart();
    }

    this.captureCameraState();
    const cam = this.scene.cameras?.main;
    if (cam) {
      cam.stopFollow();
    }

    this.dimWorldLabels(config.worldLabelsToDim || []);

    this.scene.events.emit('cinematic-dialogue-start', {
      letterbox: config.letterbox !== false,
      hideGameplayHud: config.hideGameplayHud !== false,
    });

    this.showStep(0, { isEntrance: true });
    return true;
  }

  branch(nextSteps, extraConfig = {}) {
    if (this.isDestroyed || (this.state !== 'entering' && this.state !== 'active')) {
      return false;
    }

    const steps = Array.isArray(nextSteps) ? nextSteps : [];
    if (steps.length === 0) {
      this.end();
      return false;
    }

    if (extraConfig.actors) {
      this.activeConfig = {
        ...this.activeConfig,
        actors: { ...this.activeConfig.actors, ...extraConfig.actors },
      };
    }
    if (extraConfig.twoShot) {
      this.activeConfig = {
        ...this.activeConfig,
        twoShot: { ...this.activeConfig.twoShot, ...extraConfig.twoShot },
      };
    }

    this.steps = steps;
    this.stepIndex = 0;
    this.state = 'active';
    this.showStep(0, { isEntrance: false });
    return true;
  }

  captureCameraState() {
    const cam = this.scene.cameras?.main;
    if (!cam) {
      this.savedCamera = null;
      return;
    }

    this.savedCamera = {
      zoom: cam.zoom,
      scrollX: cam.scrollX,
      scrollY: cam.scrollY,
      roundPixels: cam.roundPixels,
      followTarget: cam._follow || this.scene.knight || null,
      lerpX: cam.lerp?.x ?? 0.12,
      lerpY: cam.lerp?.y ?? 0.12,
      followOffsetX: cam.followOffset?.x ?? 0,
      followOffsetY: cam.followOffset?.y ?? 0,
    };
  }

  dimWorldLabels(labels) {
    this.dimmedLabels = [];
    if (!Array.isArray(labels) || !this.scene?.tweens) return;

    for (const label of labels) {
      if (!label || !label.active) continue;
      this.dimmedLabels.push({
        target: label,
        originalAlpha: label.alpha ?? 1,
      });
      this.scene.tweens.add({
        targets: label,
        alpha: 0,
        duration: 220,
        ease: 'Sine.easeOut',
      });
    }
  }

  restoreWorldLabels(immediate = false) {
    for (const entry of this.dimmedLabels) {
      const { target, originalAlpha } = entry;
      if (!target || !target.active) continue;
      if (immediate || !this.scene?.tweens) {
        target.setAlpha(originalAlpha);
      } else {
        this.scene.tweens.add({
          targets: target,
          alpha: originalAlpha,
          duration: 300,
          ease: 'Sine.easeOut',
        });
      }
    }
    this.dimmedLabels = [];
  }

  resolveActor(step) {
    const id = step.speakerId || 'npc';
    const configActor = this.activeConfig?.actors?.[id] || {};
    const presetKey = configActor.preset || id;
    const preset = CINEMATIC_ACTOR_PRESETS[presetKey] || {};

    const portrait = step.portrait ?? configActor.portrait ?? preset.portrait ?? null;
    const expression =
      step.expression ??
      configActor.defaultExpression ??
      preset.defaultExpression ??
      'neutral';

    return {
      id,
      target: step.target || configActor.target || null,
      speaker: step.speaker ?? configActor.speaker ?? preset.speaker ?? '',
      portrait,
      portraitFrame: resolvePortraitFrame(portrait, expression),
      nameColor: step.nameColor ?? configActor.nameColor ?? preset.nameColor ?? '#f5d782',
      voicePitch: step.voicePitch ?? configActor.voicePitch ?? preset.voicePitch ?? 320,
      side: step.side ?? configActor.side ?? preset.side ?? 'left',
      focusOffsetY: step.focusOffsetY ?? configActor.focusOffsetY ?? preset.focusOffsetY ?? -6,
      zoom: step.zoom ?? configActor.zoom ?? preset.zoom ?? 3.9,
    };
  }

  clampCameraCenter(centerX, centerY, zoom) {
    const cam = this.scene.cameras?.main;
    if (!cam) return { centerX, centerY };

    if (!cam.useBounds) {
      return { centerX, centerY };
    }

    const bounds = cam.getBounds();
    const halfVisW = (cam.width / zoom) * 0.5;
    const halfVisH = (cam.height / zoom) * 0.5;

    let clampedX = centerX;
    if (bounds.width <= halfVisW * 2) {
      clampedX = bounds.x + bounds.width * 0.5;
    } else {
      clampedX = Phaser.Math.Clamp(centerX, bounds.x + halfVisW, bounds.right - halfVisW);
    }

    let clampedY = centerY;
    if (bounds.height <= halfVisH * 2) {
      clampedY = bounds.y + bounds.height * 0.5;
    } else {
      clampedY = Phaser.Math.Clamp(centerY, bounds.y + halfVisH, bounds.bottom - halfVisH);
    }

    return { centerX: clampedX, centerY: clampedY };
  }

  scrollForFocus(fx, fy, zoom, screenOffsetX = 0, screenOffsetY = 0) {
    const cam = this.scene.cameras?.main;
    if (!cam) return { scrollX: 0, scrollY: 0 };

    const rawCenterX = fx - screenOffsetX / zoom;
    const rawCenterY = fy - screenOffsetY / zoom;
    const { centerX, centerY } = this.clampCameraCenter(rawCenterX, rawCenterY, zoom);

    return {
      scrollX: centerX - cam.width * 0.5,
      scrollY: centerY - cam.height * 0.5,
    };
  }

  computeCameraTarget(step, actor) {
    const cam = this.scene.cameras?.main;
    if (!cam) return null;

    const shot = step.shot || 'speaker';

    // Medium two-shot showing both characters together
    if (shot === 'twoShot') {
      const twoCfg = this.activeConfig?.twoShot || {};
      const actorIds = step.twoShotActors || twoCfg.actors || ['king', 'knight'];
      const targetA = this.activeConfig?.actors?.[actorIds[0]]?.target;
      const targetB = this.activeConfig?.actors?.[actorIds[1]]?.target;

      if (targetA && targetB) {
        const dist = Phaser.Math.Distance.Between(targetA.x, targetA.y, targetB.x, targetB.y);
        const fx = (targetA.x + targetB.x) * 0.5;
        const fy = (targetA.y + targetB.y) * 0.5 + (step.focusOffsetY ?? twoCfg.focusOffsetY ?? -4);
        const adaptiveZoom = Phaser.Math.Clamp(
          step.zoom ?? twoCfg.zoom ?? (3.35 - dist * 0.0055),
          2.75,
          3.25
        );
        const screenOffsetX = 0;
        const screenOffsetY = step.screenOffsetY ?? -66;
        const { scrollX, scrollY } = this.scrollForFocus(
          fx,
          fy,
          adaptiveZoom,
          screenOffsetX,
          screenOffsetY
        );
        return {
          scrollX,
          scrollY,
          zoom: adaptiveZoom,
          emphasisZoom: Math.min(3.55, adaptiveZoom + 0.24),
          fx,
          fy,
          screenOffsetX,
          screenOffsetY,
        };
      }
    }

    // Custom explicit coordinates shot
    if (shot === 'custom' && typeof step.x === 'number' && typeof step.y === 'number') {
      const targetZoom = Phaser.Math.Clamp(step.zoom ?? 3.4, 2.5, 4.2);
      const screenOffsetX = step.screenOffsetX ?? 0;
      const screenOffsetY = step.screenOffsetY ?? -66;
      const { scrollX, scrollY } = this.scrollForFocus(
        step.x,
        step.y,
        targetZoom,
        screenOffsetX,
        screenOffsetY
      );
      return {
        scrollX,
        scrollY,
        zoom: targetZoom,
        emphasisZoom: Math.min(4.35, targetZoom + 0.28),
        fx: step.x,
        fy: step.y,
        screenOffsetX,
        screenOffsetY,
      };
    }

    // Default close-up Shot-Reverse-Shot on current speaker
    const target = actor.target || this.scene.knight;
    if (!target) return null;

    const fx = target.x;
    const fy = target.y + actor.focusOffsetY;
    // Pixel-art safe close-up zoom (keeps pixels sharp without excessive magnification)
    const targetZoom = Phaser.Math.Clamp(actor.zoom ?? 3.9, 3.2, 4.15);
    const screenOffsetX =
      step.screenOffsetX ?? (actor.side === 'left' ? 42 : actor.side === 'right' ? -42 : 0);
    const screenOffsetY = step.screenOffsetY ?? -72;

    const { scrollX, scrollY } = this.scrollForFocus(
      fx,
      fy,
      targetZoom,
      screenOffsetX,
      screenOffsetY
    );

    return {
      scrollX,
      scrollY,
      zoom: targetZoom,
      emphasisZoom: Math.min(4.35, targetZoom + 0.3),
      fx,
      fy,
      screenOffsetX,
      screenOffsetY,
    };
  }

  stopCameraTweens() {
    for (const tw of this.activeTweens) {
      if (tw && typeof tw.stop === 'function') {
        tw.stop();
      }
      if (tw && typeof tw.remove === 'function') {
        tw.remove();
      }
    }
    this.activeTweens = [];
  }

  tweenCameraTo(target, { duration = 500, ease = 'Cubic.easeInOut', emphasis = false, onComplete = null } = {}) {
    const cam = this.scene.cameras?.main;
    if (!cam || !target || !this.scene?.tweens) {
      if (onComplete) onComplete();
      return;
    }

    this.stopCameraTweens();

    const mainTween = this.scene.tweens.add({
      targets: cam,
      scrollX: target.scrollX,
      scrollY: target.scrollY,
      zoom: target.zoom,
      duration,
      ease,
      onComplete: () => {
        if (this.isDestroyed || (this.state !== 'entering' && this.state !== 'active')) {
          return;
        }
        if (onComplete) onComplete();

        // Subtle push-in emphasis on pivotal dialogue lines
        if (emphasis && this.scene?.tweens && target.emphasisZoom > target.zoom) {
          const empPos = this.scrollForFocus(
            target.fx,
            target.fy,
            target.emphasisZoom,
            target.screenOffsetX,
            target.screenOffsetY
          );
          const empTween = this.scene.tweens.add({
            targets: cam,
            scrollX: empPos.scrollX,
            scrollY: empPos.scrollY,
            zoom: target.emphasisZoom,
            duration: 950,
            ease: 'Sine.easeOut',
          });
          this.activeTweens.push(empTween);
        }
      },
    });

    this.activeTweens.push(mainTween);
  }

  showStep(index, { isEntrance = false } = {}) {
    if (this.isDestroyed) return;
    const step = this.steps[index];
    if (!step) {
      this.end();
      return;
    }

    const actor = this.resolveActor(step);
    const camTarget = this.computeCameraTarget(step, actor);

    const shot = step.shot || 'speaker';
    const duration = isEntrance ? 620 : shot === 'twoShot' ? 540 : 500;

    this.tweenCameraTo(camTarget, {
      duration,
      ease: 'Cubic.easeInOut',
      emphasis: Boolean(step.emphasis),
      onComplete: () => {
        if (this.state === 'entering') {
          this.state = 'active';
        }
      },
    });

    const choices = Array.isArray(step.choices)
      ? step.choices.map((c, idx) => ({ label: c.label, index: idx }))
      : null;

    this.scene.events.emit('cinematic-dialogue-step', {
      speaker: actor.speaker,
      portraitKey: actor.portrait,
      portraitFrame: actor.portraitFrame,
      side: actor.side,
      nameColor: actor.nameColor,
      voicePitch: actor.voicePitch,
      text: step.text || '',
      choices,
      hasNext: index < this.steps.length - 1,
      isEntrance,
    });
  }

  advance() {
    if (this.isDestroyed) return false;
    if (this.state !== 'entering' && this.state !== 'active') return false;
    this.scene.events.emit('cinematic-dialogue-advance');
    return true;
  }

  handleAdvanceDone() {
    if (this.isDestroyed) return;
    if (this.state !== 'entering' && this.state !== 'active') return;

    const currentStep = this.steps[this.stepIndex];
    if (currentStep?.choices && currentStep.choices.length > 0) {
      return;
    }

    if (this.stepIndex + 1 < this.steps.length) {
      this.stepIndex += 1;
      this.showStep(this.stepIndex, { isEntrance: false });
    } else {
      this.end();
    }
  }

  handleChoiceSelected(choiceIndex) {
    if (this.isDestroyed) return;
    if (this.state !== 'entering' && this.state !== 'active') return;

    const currentStep = this.steps[this.stepIndex];
    const choice = currentStep?.choices?.[choiceIndex];
    if (!choice) {
      this.end();
      return;
    }

    const prevStepsRef = this.steps;
    if (typeof choice.action === 'function') {
      choice.action();
    }

    // If action() itself called branch() or end(), do not override it
    if (this.isDestroyed || this.state === 'idle' || this.state === 'exiting') {
      return;
    }
    if (this.steps !== prevStepsRef) {
      return;
    }

    if (choice.next) {
      const nextBranch = typeof choice.next === 'function' ? choice.next() : choice.next;
      if (Array.isArray(nextBranch)) {
        this.branch(nextBranch);
        return;
      }
      if (nextBranch && Array.isArray(nextBranch.steps)) {
        this.branch(nextBranch.steps, nextBranch);
        return;
      }
    }

    this.end();
  }

  end() {
    if (this.isDestroyed || this.state === 'idle' || this.state === 'exiting') {
      return;
    }

    this.state = 'exiting';
    this.stopCameraTweens();
    this.restoreWorldLabels(false);

    this.scene.events.emit('cinematic-dialogue-end');

    const cam = this.scene.cameras?.main;
    const saved = this.savedCamera;

    if (!cam || !saved || !this.scene?.tweens) {
      this.finalizeEnd();
      return;
    }

    const target = saved.followTarget;
    let destScrollX = saved.scrollX;
    let destScrollY = saved.scrollY;

    if (target && typeof target.x === 'number' && typeof target.y === 'number') {
      const fx = target.x + (saved.followOffsetX || 0);
      const fy = target.y + (saved.followOffsetY || 0);
      const dest = this.scrollForFocus(fx, fy, saved.zoom, 0, 0);
      destScrollX = dest.scrollX;
      destScrollY = dest.scrollY;
    }

    const exitTween = this.scene.tweens.add({
      targets: cam,
      scrollX: destScrollX,
      scrollY: destScrollY,
      zoom: saved.zoom,
      duration: 500,
      ease: 'Cubic.easeInOut',
      onComplete: () => this.finalizeEnd(),
    });
    this.activeTweens.push(exitTween);
  }

  finalizeEnd() {
    if (this.isDestroyed) return;

    this.stopCameraTweens();
    const cam = this.scene.cameras?.main;
    const saved = this.savedCamera;

    if (cam && saved) {
      cam.setZoom(saved.zoom);
      cam.roundPixels = saved.roundPixels;
      if (saved.followTarget && saved.followTarget.active !== false) {
        cam.startFollow(
          saved.followTarget,
          saved.roundPixels,
          saved.lerpX,
          saved.lerpY
        );
        if (cam.followOffset && typeof cam.followOffset.set === 'function') {
          cam.followOffset.set(saved.followOffsetX || 0, saved.followOffsetY || 0);
        }
      } else {
        cam.setScroll(saved.scrollX, saved.scrollY);
      }
    }

    const onComplete = this.activeConfig?.onComplete;
    this.state = 'idle';
    this.activeConfig = null;
    this.steps = [];
    this.stepIndex = 0;
    this.savedCamera = null;
    this.scene.dialogueOpen = false;

    this.scene.events.emit('dialogue-closed');
    if (typeof onComplete === 'function') {
      onComplete();
    }
  }

  destroy() {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    this.stopCameraTweens();
    this.restoreWorldLabels(true);

    if (this.scene?.events) {
      this.scene.events.off('cinematic-ui-advance-done', this.onUiAdvanceDone);
      this.scene.events.off('cinematic-ui-choice-selected', this.onUiChoiceSelected);
    }

    this.state = 'idle';
    this.activeConfig = null;
    this.steps = [];
    this.savedCamera = null;
    this.dimmedLabels = [];
    this.scene = null;
  }
}
