
import Phaser from 'phaser';
import { gameState } from './GameState.js';
import { loadSettings } from './SaveManager.js';

// World atmosphere:
// Day/night cycle, outdoor tint, warm lights and weather particles.
export class WorldAtmosphere {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.isInterior = Boolean(options.isInterior);
    this.isCave = Boolean(options.isCave);
    this.isVoidRealm = Boolean(options.isVoidRealm);

    this.lights = [];
    this.weatherParticles = [];
    this.voidMotes = [];
    this.lastWeather = null;

    this.overlay = null;
    this.winterVignette = null;
    this.resizeHandler = null;
  }

  create() {
    const cam = this.scene.cameras.main;

    // Screen covering atmosphere overlay.
    // Depth 9000: above the world.
    this.overlay = this.scene.add
      .rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width + 2,
        cam.height + 2,
        0x0b1026,
        0
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(9000);

    if (!this.isInterior && !this.isCave && !this.isVoidRealm) {
      this.winterVignette = this.scene.add
        .graphics()
        .setScrollFactor(0)
        .setDepth(9005)
        .setVisible(gameState.isWinterSeason());
      this.drawWinterVignette(cam.width, cam.height);
    }

    // Keep the overlay covering the screen after resizing.
    this.resizeHandler = (gameSize) => {
      if (this.overlay && this.overlay.active) {
        this.overlay
          .setPosition(gameSize.width / 2, gameSize.height / 2)
          .setSize(gameSize.width + 2, gameSize.height + 2);
      }
      if (this.winterVignette && this.winterVignette.active) {
        this.drawWinterVignette(gameSize.width, gameSize.height);
      }
    };

    this.scene.scale.on(
      Phaser.Scale.Events.RESIZE,
      this.resizeHandler
    );

    // Interior, cave & void realm atmosphere.
    if (this.isVoidRealm) {
      this.overlay.setFillStyle(0x0c0618, 0.36);
      this.setupVoidMotes();
    } else if (this.isCave) {
      this.overlay.setFillStyle(0x070814, 0.62);
    } else if (this.isInterior) {
      this.overlay.setFillStyle(0x2b160c, 0.16);
    } else {
      this.setupWeather(gameState.weather);
    }

    // Clean up listeners and particles when the scene closes.
    this.scene.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scene.scale.off(
          Phaser.Scale.Events.RESIZE,
          this.resizeHandler
        );
      }

      this.clearWeather();
      this.clearVoidMotes();
      if (this.winterVignette && this.winterVignette.active) {
        this.winterVignette.destroy();
        this.winterVignette = null;
      }
    });
  }

  drawWinterVignette(w, h) {
    if (!this.winterVignette || !this.winterVignette.active) return;
    const g = this.winterVignette;
    g.clear();
    const bands = 4;
    for (let i = 0; i < bands; i++) {
      const pad = i * 16;
      const alpha = 0.08 - i * 0.018;
      g.lineStyle(18, 0x0b1833, alpha);
      g.strokeRect(pad, pad, Math.max(20, w - pad * 2), Math.max(20, h - pad * 2));
    }
  }

  setupVoidMotes() {
    this.clearVoidMotes();
    const cam = this.scene.cameras.main;
    const colors = [0xb359ff, 0xe5b8ff, 0x6c2bd9, 0xdceeff];
    for (let i = 0; i < 45; i++) {
      const px = Phaser.Math.Between(0, cam.width);
      const py = Phaser.Math.Between(0, cam.height);
      const size = i % 3 === 0 ? 3 : 2;
      const mote = this.scene.add
        .rectangle(px, py, size, size, colors[i % colors.length], 0.45 + Math.random() * 0.35)
        .setScrollFactor(0)
        .setDepth(9050);
      this.voidMotes.push({
        sprite: mote,
        vy: -(10 + Math.random() * 18),
        vx: (Math.random() - 0.5) * 10,
        sway: Math.random() * Math.PI * 2,
      });
    }
  }

  clearVoidMotes() {
    for (const m of this.voidMotes) {
      if (m.sprite && m.sprite.active) {
        m.sprite.destroy();
      }
    }
    this.voidMotes = [];
  }

  // Add a warm light source to the world.
  addLightSource(x, y, options = {}) {
    const scale = options.scale ?? 1.2;
    const tint = options.tint ?? 0xffb85c;
    const baseAlpha = options.alpha ?? 0.42;
    const alwaysOn = options.alwaysOn ?? (this.isInterior || this.isCave);

    const glow = this.scene.add
      .image(x, y, 'soft_glow')
      .setScale(scale)
      .setTint(tint)
      .setAlpha(alwaysOn ? baseAlpha : 0)
      .setBlendMode(Phaser.BlendModes.ADD)

      // Important: lights must appear above the darkness overlay.
      .setDepth(9010);

    this.lights.push({
      sprite: glow,
      baseScale: scale,
      baseAlpha,
      alwaysOn,
      phase: Math.random() * Math.PI * 2,
    });

    return glow;
  }

  // Weather particle setup (pre-allocated pool to avoid per-frame allocations).
  setupWeather(weather) {
    this.clearWeather();
    this.lastWeather = weather;

    const allowEffects = loadSettings().menuEffects;
    if (weather === 'sunny') return;

    const cam = this.scene.cameras.main;

    if (weather === 'snow' || weather === 'breeze') {
      const poolSize = weather === 'breeze' ? 42 : allowEffects ? 135 : 65;
      const windX = weather === 'breeze' ? -22 : -10;
      for (let i = 0; i < poolSize; i++) {
        const px = Phaser.Math.Between(-80, cam.width + 80);
        const py = Phaser.Math.Between(-40, cam.height + 40);
        const size = i % 3 === 0 ? 3 : 2;
        const flake = this.scene.add
          .rectangle(
            px,
            py,
            size,
            size,
            i % 2 === 0 ? 0xf2f8ff : 0xcce4ff,
            weather === 'breeze' ? 0.52 + Math.random() * 0.22 : 0.65 + Math.random() * 0.28
          )
          .setScrollFactor(0)
          .setDepth(9100);

        this.weatherParticles.push({
          sprite: flake,
          vx: windX - Math.random() * 14,
          vy: (weather === 'breeze' ? 38 : 54) + Math.random() * 44,
          sway: Math.random() * Math.PI * 2,
          isSnow: true,
        });
      }
      return;
    }

    if (!allowEffects) return;

    const count = weather === 'rain' ? 55 : 22;

    for (let i = 0; i < count; i++) {
      const px = Phaser.Math.Between(-100, cam.width + 100);
      const py = Phaser.Math.Between(-50, cam.height + 50);

      if (weather === 'rain') {
        const drop = this.scene.add
          .rectangle(px, py, 1, 7, 0x9ec9eb, 0.48)
          .setScrollFactor(0)
          .setDepth(9100)
          .setRotation(0.2);

        this.weatherParticles.push({
          sprite: drop,
          vx: -55,
          vy: 230 + Math.random() * 60,
        });
      }
    }
  }

  // Remove old weather particles.
  clearWeather() {
    for (const p of this.weatherParticles) {
      if (p.sprite && p.sprite.active) {
        p.sprite.destroy();
      }
    }

    this.weatherParticles = [];
  }

  // Main update loop.
  update(time, delta) {
    const dt = delta / 1000;

    if (this.isVoidRealm) {
      const cam = this.scene.cameras.main;
      for (const m of this.voidMotes) {
        if (!m.sprite || !m.sprite.active) continue;
        m.sprite.y += m.vy * dt;
        m.sprite.x += (m.vx + Math.sin(time * 0.002 + m.sway) * 8) * dt;
        if (m.sprite.y < -10) {
          m.sprite.y = cam.height + 10;
          m.sprite.x = Phaser.Math.Between(0, cam.width);
        }
      }
    } else if (!this.isInterior && !this.isCave) {
      // Advance game clock.
      gameState.advanceTime(dt);

      // Update weather if it changes.
      if (gameState.weather !== this.lastWeather) {
        this.setupWeather(gameState.weather);
      }

      this.updateOutdoorTint();
      this.updateWeatherParticles(dt, time);
    }

    // Update warm light sources.
    const nightStrength =
      this.isInterior || this.isCave || this.isVoidRealm ? 1 : this.getLightIntensityFactor();

    for (const light of this.lights) {
      if (!light.sprite || !light.sprite.active) continue;

      const targetAlpha = light.alwaysOn
        ? light.baseAlpha
        : light.baseAlpha * nightStrength;

      if (targetAlpha <= 0.01) {
        light.sprite.setAlpha(0);
        continue;
      }

      // Natural flickering.
      const flicker =
        Math.sin(time * 0.008 + light.phase) * 0.035 +
        Math.sin(time * 0.019 + light.phase) * 0.025;

      const alpha = Phaser.Math.Clamp(
        targetAlpha + flicker,
        0,
        0.85
      );

      light.sprite.setAlpha(alpha);

      // Slight scale variation creates a living flame effect.
      light.sprite.setScale(
        light.baseScale + flicker * 0.3
      );
    }
  }

  // Smooth transition helper.
  smoothStep(value) {
    const t = Phaser.Math.Clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  }

  // Calculate outdoor light intensity based on game time.
  getLightIntensityFactor() {
    const h = (gameState.timeMinutes % 1440) / 60;

    // Night.
    if (h >= 19.5 || h < 5.5) {
      return 1;
    }

    // Sunset: lights gradually turn on.
    if (h >= 17.5 && h < 19.5) {
      const t = (h - 17.5) / 2;
      return this.smoothStep(t);
    }

    // Sunrise: lights gradually turn off.
    if (h >= 5.5 && h < 7.5) {
      const t = (h - 5.5) / 2;
      return 1 - this.smoothStep(t);
    }

    // Daytime.
    return 0;
  }

  // Outdoor color grading (cold winter blue/slate palette preserving day/night cycle).
  updateOutdoorTint() {
    const h = (gameState.timeMinutes % 1440) / 60;
    const isSnow = gameState.weather === 'snow';
    const isWinter = gameState.isWinterSeason();

    if (this.winterVignette && this.winterVignette.active) {
      this.winterVignette.setVisible(isWinter);
    }

    const snowBoost = isSnow ? 0.04 : 0;
    if (h >= 5.5 && h < 8) {
      const t = (h - 5.5) / 2.5;
      this.overlay.setFillStyle(0x6e88b5, (1 - this.smoothStep(t)) * 0.16 + 0.06 + snowBoost);
    } else if (h >= 8 && h < 17.5) {
      this.overlay.setFillStyle(0x284772, 0.06 + snowBoost * 1.5);
    } else if (h >= 17.5 && h < 20.5) {
      const t = (h - 17.5) / 3;
      this.overlay.setFillStyle(0x1b2b54, 0.16 + this.smoothStep(t) * 0.22 + snowBoost);
    } else {
      this.overlay.setFillStyle(0x0b1633, 0.36 + snowBoost);
    }
  }

  // Animate weather particles (regional winter intensity without allocations).
  updateWeatherParticles(dt, time) {
    const cam = this.scene.cameras.main;
    const knightX = this.scene.knight?.x;
    const inDenseWinterZone =
      gameState.isFinalPortalActive() ||
      (typeof knightX === 'number' && (knightX >= 1100 || knightX < 340));
    const total = this.weatherParticles.length;
    const activeLimit =
      this.lastWeather === 'snow' && !inDenseWinterZone ? Math.min(total, 85) : total;

    for (let i = 0; i < total; i++) {
      const p = this.weatherParticles[i];
      if (!p.sprite || !p.sprite.active) continue;

      const visible = i < activeLimit;
      p.sprite.setVisible(visible);
      if (!visible) continue;

      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;

      if (p.sway !== undefined) {
        p.sprite.x +=
          Math.sin(time * 0.003 + p.sway) *
          12 *
          dt;
      }

      // Recycle particles when they leave the screen.
      if (p.sprite.y > cam.height + 20) {
        p.sprite.y = -15;

        p.sprite.x = Phaser.Math.Between(
          -40,
          cam.width + 40
        );
      }

      if (p.sprite.x < -50) {
        p.sprite.x = cam.width + 30;
      }

      if (p.sprite.x > cam.width + 50) {
        p.sprite.x = -30;
      }
    }
  }
}
