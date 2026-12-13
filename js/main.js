/**
 * Main Entry Point
 * Initializes Preloader, Starfield, Background Music Controller,
 * Scene Manager, and Hidden Easter Egg Modal.
 */

import { StarfieldEngine } from "./animations.js";
import { SceneManager } from "./scenes.js";

/**
 * Optional Background Music Controller
 * - Never autoplays with sound
 * - Supports Play/Pause and Mute/Unmute
 * - Gracefully falls back to gentle Web Audio ambient pads if audio file fails
 */
class MusicController {
  constructor() {
    this.controlsEl = document.getElementById("music-controls");
    this.audioEl = document.getElementById("bg-music");
    this.toggleBtn = document.getElementById("music-toggle-btn");
    this.toggleLabel = document.getElementById("music-toggle-label");
    this.hintPlayBtn = document.getElementById("hint-play-music");
    this.muteBtn = document.getElementById("music-mute-btn");
    this.statusEl = document.getElementById("music-status");

    this.isPlaying = false;
    this.isMuted = false;
    this.useSynthFallback = false;
    this.audioCtx = null;
    this.synthGain = null;
    this.synthTimer = null;
  }

  init() {
    if (!this.audioEl || !this.toggleBtn || !this.muteBtn) return;

    this.audioEl.volume = 0.42;

    this.audioEl.addEventListener("error", () => {
      this.useSynthFallback = true;
    });

    this.toggleBtn.addEventListener("click", () => this.togglePlay());
    this.hintPlayBtn?.addEventListener("click", () => this.togglePlay());
    this.muteBtn.addEventListener("click", () => this.toggleMute());
  }

  async togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
  }

  async play() {
    if (this.useSynthFallback) {
      this.startSynthFallback();
      this.setPlayingState(true);
      return;
    }

    try {
      await this.audioEl.play();
      this.setPlayingState(true);
    } catch {
      // If browser rejects file playback or source is unavailable, use gentle synth pad
      this.useSynthFallback = true;
      this.startSynthFallback();
      this.setPlayingState(true);
    }
  }

  pause() {
    if (!this.useSynthFallback && this.audioEl) {
      this.audioEl.pause();
    }
    this.stopSynthFallback();
    this.setPlayingState(false);
  }

  toggleMute() {
    this.isMuted = !this.isMuted;

    if (this.audioEl) {
      this.audioEl.muted = this.isMuted;
    }
    if (this.synthGain && this.audioCtx) {
      this.synthGain.gain.setTargetAtTime(
        this.isMuted ? 0 : 0.08,
        this.audioCtx.currentTime,
        0.08
      );
    }

    this.controlsEl.classList.toggle("is-muted", this.isMuted);
    this.muteBtn.setAttribute("aria-pressed", String(this.isMuted));
    this.muteBtn.setAttribute("aria-label", this.isMuted ? "Unmute audio" : "Mute audio");
    this.statusEl.textContent = this.isMuted ? "Audio muted" : "Audio unmuted";
  }

  setPlayingState(playing) {
    this.isPlaying = playing;
    this.controlsEl.classList.toggle("is-playing", playing);
    this.toggleBtn.setAttribute("aria-pressed", String(playing));
    this.toggleBtn.setAttribute(
      "aria-label",
      playing ? "Pause background music" : "Play background music"
    );
    this.toggleLabel.textContent = playing ? "Pause music" : "Play music";
    this.statusEl.textContent = playing ? "Music playing" : "Music paused";
    if (this.hintPlayBtn) {
      this.hintPlayBtn.classList.toggle("is-active", playing);
      this.hintPlayBtn.textContent = playing
        ? "🎵 Soft music is playing"
        : "🎵 Tap here to turn on soft music for the full feel";
    }
  }

  startSynthFallback() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
      this.synthGain = this.audioCtx.createGain();
      this.synthGain.gain.value = this.isMuted ? 0 : 0.08;
      this.synthGain.connect(this.audioCtx.destination);
    }

    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }

    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 261.63, 329.63],
    ];
    let step = 0;

    const triggerChord = () => {
      if (!this.audioCtx || !this.synthGain) return;
      const now = this.audioCtx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq) => {
        const osc = this.audioCtx.createOscillator();
        const noteGain = this.audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(0.22, now + 0.8);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(noteGain);
        noteGain.connect(this.synthGain);
        osc.start(now);
        osc.stop(now + 4.0);
      });
    };

    triggerChord();
    this.stopSynthFallback(false);
    this.synthTimer = window.setInterval(triggerChord, 3800);
  }

  stopSynthFallback(suspend = true) {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (suspend && this.audioCtx && this.audioCtx.state === "running") {
      this.audioCtx.suspend();
    }
  }
}

/**
 * Hidden Easter Egg Modal Controller
 */
class EasterEggController {
  constructor() {
    this.triggerBtn = document.getElementById("easter-egg-trigger");
    this.modalEl = document.getElementById("easter-egg-modal");
    this.closeBtn = document.getElementById("easter-egg-close");
  }

  init() {
    if (!this.triggerBtn || !this.modalEl) return;

    this.triggerBtn.addEventListener("click", () => this.open());
    this.closeBtn?.addEventListener("click", () => this.close());

    this.modalEl.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => this.close());
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !this.modalEl.hidden) {
        this.close();
      }
    });
  }

  open() {
    this.modalEl.hidden = false;
    this.closeBtn?.focus();
  }

  close() {
    this.modalEl.hidden = true;
    this.triggerBtn?.focus();
  }
}

/**
 * Bootstrap Application
 */
document.addEventListener("DOMContentLoaded", () => {
  const starfield = new StarfieldEngine(document.getElementById("starfield-canvas"));
  starfield.init();

  const music = new MusicController();
  music.init();

  const scenes = new SceneManager({ starfield });
  scenes.init();

  const easterEgg = new EasterEggController();
  easterEgg.init();

  const preloader = document.getElementById("preloader");
  window.setTimeout(() => {
    preloader?.classList.add("is-done");
    document.body.classList.remove("is-loading");
  }, 550);
});
