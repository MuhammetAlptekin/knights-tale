const SETTINGS_KEY = 'knights_tale_settings_v1';

class SoundFXManager {
  constructor() {
    this.ctx = null;
    this.lastHoverAt = 0;
    this.lastTickAt = 0;
    this.creditsMusicTimer = null;
    this.creditsChordIndex = 0;
  }

  getAudioSettings() {
    try {
      if (typeof localStorage === 'undefined') {
        return { masterVolume: 0.85, sfxEnabled: true, sfxVolume: 0.65 };
      }
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { masterVolume: 0.85, sfxEnabled: true, sfxVolume: 0.65 };
      const parsed = JSON.parse(raw);
      return {
        masterVolume:
          typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
            ? Math.max(0, Math.min(1, parsed.masterVolume))
            : 0.85,
        sfxEnabled: parsed.sfxEnabled !== false,
        sfxVolume:
          typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
            ? Math.max(0, Math.min(1, parsed.sfxVolume))
            : 0.65,
      };
    } catch {
      return { masterVolume: 0.85, sfxEnabled: true, sfxVolume: 0.65 };
    }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  playTone(freq, duration = 0.08, type = 'square', gainScale = 0.14, delaySec = 0, endFreq = null) {
    try {
      const { masterVolume, sfxEnabled, sfxVolume } = this.getAudioSettings();
      const effectiveVol = sfxVolume * masterVolume;
      if (!sfxEnabled || effectiveVol <= 0) return;

      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      const peak = Math.max(0.001, gainScale * effectiveVol);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Safe no-op before user gesture or in restricted environments
    }
  }

  playHover() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHoverAt < 45) return;
    this.lastHoverAt = now;
    this.playTone(520, 0.045, 'triangle', 0.08, 0, 620);
  }

  playClick() {
    this.playTone(440, 0.06, 'square', 0.09, 0, 580);
  }

  playConfirm() {
    this.playTone(523.25, 0.07, 'triangle', 0.12, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.12, 0.06);
    this.playTone(783.99, 0.13, 'triangle', 0.13, 0.12);
  }

  playError() {
    this.playTone(220, 0.1, 'sawtooth', 0.1, 0, 175);
    this.playTone(165, 0.14, 'sawtooth', 0.1, 0.09, 130);
  }

  playSave() {
    this.playTone(587.33, 0.07, 'sine', 0.12, 0);
    this.playTone(880, 0.14, 'sine', 0.13, 0.07);
  }

  playBack() {
    this.playTone(420, 0.06, 'triangle', 0.09, 0, 310);
  }

  playDialogueTick(pitch = 320) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTickAt < 55) return;
    this.lastTickAt = now;
    this.playTone(pitch, 0.03, 'triangle', 0.035, 0, pitch * 0.92);
  }

  playPortalRumble() {
    this.playTone(68, 0.48, 'sawtooth', 0.14, 0, 44);
    this.playTone(96, 0.42, 'triangle', 0.11, 0.08, 62);
  }

  playPortalWarp() {
    this.playTone(220, 0.18, 'sine', 0.13, 0, 440);
    this.playTone(330, 0.24, 'triangle', 0.12, 0.08, 660);
    this.playTone(495, 0.3, 'sine', 0.1, 0.16, 880);
  }

  playBarrierBreak() {
    this.playTone(580, 0.1, 'square', 0.12, 0, 290);
    this.playTone(440, 0.16, 'triangle', 0.13, 0.06, 220);
    this.playTone(740, 0.22, 'sine', 0.12, 0.12, 990);
  }

  playBossRoar() {
    this.playTone(110, 0.35, 'sawtooth', 0.15, 0, 62);
    this.playTone(82, 0.45, 'square', 0.11, 0.1, 48);
  }

  playPlayerDeath() {
    this.playTone(220, 0.24, 'triangle', 0.13, 0, 174);
    this.playTone(174.61, 0.32, 'triangle', 0.12, 0.18, 130);
    this.playTone(130.81, 0.48, 'sine', 0.14, 0.38, 82);
  }

  startCreditsMusic() {
    // Background music is handled by MusicManager streaming orchestral tracks
    this.stopCreditsMusic();
  }

  stopCreditsMusic() {
    if (this.creditsMusicTimer) {
      clearInterval(this.creditsMusicTimer);
      this.creditsMusicTimer = null;
    }
  }
}

export const soundFX = new SoundFXManager();
