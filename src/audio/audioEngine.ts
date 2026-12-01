import { EqBands, SpatialSoundPreset, Track } from '../types/music';
import { SPATIAL_PRESET_EQ } from '../data/catalog';

export interface PlaybackCallbacks {
  onEnded?: () => void;
  onDurationChange?: (durationSeconds: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onError?: () => void;
}

/**
 * Audio-Safe Web Audio Engine for local, Google Drive, & Capacitor/Android audio files:
 * - Wraps Web Audio API AnalyserNode & EQ safely so CORS or audio-context errors
 *   on local Android/Capacitor file URIs NEVER mute or crash audio playback.
 * - Attaches native HTMLAudioElement lifecycle events so lock-screen & background
 *   playback (including MediaSession state and queue auto-advance) stay reliable
 *   even when browser timers are throttled while the screen is locked.
 * - Falls back seamlessly to smooth rhythm-reactive visualizer waveforms whenever
 *   AnalyserNode data is unavailable or zeroed.
 * - Supports 3D Spatial Sound presets, 5-band EQ, and smooth volume fade on pause/sleep.
 */
export class VinylAudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private stereoPanner: StereoPannerNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private timeData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(256));

  private webAudioBypassed = false;
  private currentTrack: Track | null = null;
  private isPlaying = false;
  private playbackRate = 1;
  private crossfadeSeconds = 2;
  private smoothVolumeFade = true;
  private spatialEnabled = true;
  private spatialPreset: SpatialSoundPreset = 'studio-warmth';
  private eqEnabled = true;
  private bassBoost = 25;
  private virtualizer = 30;
  private eqBands: EqBands = { sub: 0, bass: 0, mid: 0, presence: 0, air: 0 };

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private fadeTimerId: number | null = null;
  private loadedAudioUrl = '';
  private callbacks: PlaybackCallbacks = {};

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.webAudioBypassed) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.88;

        const freqs = [60, 230, 910, 3600, 14000];
        const types: BiquadFilterType[] = [
          'lowshelf',
          'peaking',
          'peaking',
          'peaking',
          'highshelf',
        ];

        this.eqFilters = freqs.map((freq, idx) => {
          const filter = this.ctx!.createBiquadFilter();
          filter.type = types[idx];
          filter.frequency.value = freq;
          filter.Q.value = 1.0;
          return filter;
        });

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.82;
        this.freqData = new Uint8Array(
          new ArrayBuffer(this.analyser.frequencyBinCount)
        );
        this.timeData = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));

        if (typeof this.ctx.createStereoPanner === 'function') {
          this.stereoPanner = this.ctx.createStereoPanner();
          this.stereoPanner.pan.value = 0;
        }

        let node: AudioNode = this.masterGain;
        for (const filter of this.eqFilters) {
          node.connect(filter);
          node = filter;
        }
        if (this.stereoPanner) {
          node.connect(this.stereoPanner);
          node = this.stereoPanner;
        }
        node.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
        this.applyEqToFilters();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      // Audio safety fallback: keep HTMLAudioElement playing cleanly directly
      this.webAudioBypassed = true;
      return null;
    }
  }

  private applyEqToFilters(): void {
    if (this.eqFilters.length !== 5) return;
    if (!this.eqEnabled && !this.spatialEnabled) {
      this.eqFilters.forEach((f) => {
        try {
          f.gain.value = 0;
        } catch {
          // Ignore transient Web Audio errors
        }
      });
      return;
    }

    const spatialOffset = this.spatialEnabled
      ? SPATIAL_PRESET_EQ[this.spatialPreset]
      : SPATIAL_PRESET_EQ.off;

    const eqMult = this.eqEnabled ? 1 : 0;
    const bassRatio = this.eqEnabled ? this.bassBoost / 100 : 0;
    const virtRatio = this.eqEnabled ? this.virtualizer / 100 : 0;

    const values = [
      this.eqBands.sub * eqMult + spatialOffset.sub * 0.45 + bassRatio * 5.0,
      this.eqBands.bass * eqMult + spatialOffset.bass * 0.45 + bassRatio * 2.5,
      this.eqBands.mid * eqMult + spatialOffset.mid * 0.45 - virtRatio * 0.8,
      this.eqBands.presence * eqMult +
        spatialOffset.presence * 0.45 +
        virtRatio * 2.4,
      this.eqBands.air * eqMult + spatialOffset.air * 0.45 + virtRatio * 3.0,
    ];
    values.forEach((db, i) => {
      try {
        this.eqFilters[i].gain.value = Math.max(-12, Math.min(12, db));
      } catch {
        // Ignore transient Web Audio errors
      }
    });
  }

  public setPlaybackCallbacks(callbacks: PlaybackCallbacks): void {
    this.callbacks = callbacks;
  }

  public getLoadedAudioUrl(): string {
    return this.loadedAudioUrl;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');

      // Native audio events keep background & lock-screen MediaSession synced even
      // when requestAnimationFrame / setInterval are throttled by the OS.
      el.addEventListener('ended', () => {
        this.callbacks.onEnded?.();
      });
      el.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          this.callbacks.onDurationChange?.(el.duration);
        }
      });
      el.addEventListener('durationchange', () => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          this.callbacks.onDurationChange?.(el.duration);
        }
      });
      el.addEventListener('play', () => {
        this.callbacks.onPlayStateChange?.(true);
      });
      el.addEventListener('pause', () => {
        if (!el.ended) {
          this.callbacks.onPlayStateChange?.(false);
        }
      });
      el.addEventListener('error', () => {
        if (el.getAttribute('src')) {
          this.callbacks.onError?.();
        }
      });

      this.audioEl = el;
    }
    return this.audioEl;
  }

  private canSafelyUseWebAudio(url: string): boolean {
    if (this.webAudioBypassed) return false;
    // Capacitor / Android local file URIs can throw CORS taint errors when routed through createMediaElementSource
    if (
      url.startsWith('file://') ||
      url.startsWith('content://') ||
      url.startsWith('capacitor://')
    ) {
      return false;
    }
    return true;
  }

  private connectMediaElement(url: string): void {
    if (!this.canSafelyUseWebAudio(url)) return;
    const ctx = this.ensureContext();
    const el = this.ensureAudioElement();
    if (!ctx || !el || !this.masterGain || this.mediaSource) return;
    try {
      this.mediaSource = ctx.createMediaElementSource(el);
      this.mediaSource.connect(this.masterGain);
    } catch {
      // Never block playback if createMediaElementSource rejects
      this.webAudioBypassed = true;
    }
  }

  private clearFadeTimer(): void {
    if (this.fadeTimerId !== null) {
      window.clearTimeout(this.fadeTimerId);
      this.fadeTimerId = null;
    }
  }

  public setCrossfadeSeconds(seconds: number): void {
    this.crossfadeSeconds = Math.max(0, Math.min(12, seconds));
  }

  public setSmoothVolumeFade(enabled: boolean): void {
    this.smoothVolumeFade = enabled;
  }

  public setSpatialSound(enabled: boolean, preset: SpatialSoundPreset): void {
    this.spatialEnabled = enabled;
    this.spatialPreset = preset;
    this.applyEqToFilters();
  }

  public setEqEnabled(enabled: boolean): void {
    this.eqEnabled = enabled;
    this.applyEqToFilters();
  }

  public setBassAndVirtualizer(bassBoost: number, virtualizer: number): void {
    this.bassBoost = Math.max(0, Math.min(100, bassBoost));
    this.virtualizer = Math.max(0, Math.min(100, virtualizer));
    this.applyEqToFilters();
  }

  public loadTrack(track: Track, autoPlay = false): void {
    this.clearFadeTimer();
    this.currentTrack = track;
    const el = this.ensureAudioElement();
    if (!el) return;

    el.pause();
    el.volume = 1;

    // Wait cleanly if a Google Drive track's authenticated blob URL is still resolving
    if (!track.audioUrl) {
      this.loadedAudioUrl = '';
      el.removeAttribute('src');
      this.isPlaying = false;
      return;
    }

    // Only set crossOrigin for http/https streams; blob & local file URIs stay untainted
    if (track.audioUrl.startsWith('http://') || track.audioUrl.startsWith('https://')) {
      el.crossOrigin = 'anonymous';
    } else {
      el.removeAttribute('crossorigin');
    }
    this.loadedAudioUrl = track.audioUrl;
    el.src = track.audioUrl;
    el.playbackRate = this.playbackRate;
    el.currentTime = 0;

    if (autoPlay) {
      this.play();
    } else {
      this.isPlaying = false;
    }
  }

  public play(): void {
    if (!this.currentTrack || !this.currentTrack.audioUrl) return;
    this.clearFadeTimer();
    this.isPlaying = true;
    this.connectMediaElement(this.currentTrack.audioUrl);

    if (this.ctx && this.masterGain && !this.webAudioBypassed) {
      try {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const now = this.ctx.currentTime;
        const fadeIn = this.smoothVolumeFade
          ? Math.min(0.65, Math.max(0.08, this.crossfadeSeconds * 0.2))
          : 0.03;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(
          Math.max(0.04, this.masterGain.gain.value),
          now
        );
        this.masterGain.gain.linearRampToValueAtTime(0.88, now + fadeIn);
      } catch {
        // Keep playing directly
      }
    }

    if (this.audioEl) {
      this.audioEl.volume = 1;
      this.audioEl.playbackRate = this.playbackRate;
      this.audioEl.play().catch(() => {});
    }
  }

  public pause(): void {
    this.clearFadeTimer();
    this.isPlaying = false;
    const el = this.audioEl;
    if (!el) return;

    if (this.smoothVolumeFade && this.ctx && this.masterGain && !this.webAudioBypassed) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.001, now + 0.2);
        this.fadeTimerId = window.setTimeout(() => {
          if (!this.isPlaying && this.audioEl) {
            this.audioEl.pause();
          }
          this.fadeTimerId = null;
        }, 210);
        return;
      } catch {
        // Fall through to immediate pause
      }
    }

    el.pause();
  }

  public stop(): void {
    this.clearFadeTimer();
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
      try {
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore seek before metadata ready
      }
    }
  }

  public reset(): void {
    this.clearFadeTimer();
    this.isPlaying = false;
    this.currentTrack = null;
    this.loadedAudioUrl = '';
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
    }
  }

  public seek(seconds: number): void {
    const dur = this.getDuration();
    const clamped = Math.max(0, Math.min(dur || seconds, seconds));
    if (this.audioEl && Number.isFinite(clamped)) {
      try {
        this.audioEl.currentTime = clamped;
      } catch {
        // Ignore seek before metadata ready
      }
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = Math.max(0.5, Math.min(2, rate));
    if (this.audioEl) {
      this.audioEl.playbackRate = this.playbackRate;
    }
  }

  public setEqBands(bands: EqBands): void {
    this.eqBands = { ...bands };
    this.applyEqToFilters();
  }

  public getCurrentTime(): number {
    if (this.audioEl && Number.isFinite(this.audioEl.currentTime)) {
      return this.audioEl.currentTime;
    }
    return 0;
  }

  public getDuration(): number {
    if (
      this.audioEl &&
      Number.isFinite(this.audioEl.duration) &&
      this.audioEl.duration > 0
    ) {
      return this.audioEl.duration;
    }
    return this.currentTrack?.duration || 0;
  }

  public getFrequencyBars(count: number, forceDemo = false): number[] {
    const bars = new Array<number>(count).fill(0.14);
    const now = performance.now() / 1000;

    if (this.analyser && this.isPlaying && !this.webAudioBypassed && !forceDemo) {
      try {
        this.analyser.getByteFrequencyData(this.freqData);
        let maxVal = 0;
        for (let i = 0; i < this.freqData.length; i++) {
          if (this.freqData[i] > maxVal) maxVal = this.freqData[i];
        }

        if (maxVal > 6) {
          const usableBins = Math.floor(this.freqData.length * 0.72);
          for (let i = 0; i < count; i++) {
            const bin = Math.min(
              usableBins - 1,
              Math.floor((i / count) * usableBins)
            );
            const v = this.freqData[bin] / 255;
            bars[i] = Math.max(0.12, Math.min(1, v * 1.15));
          }
          return bars;
        }
      } catch {
        // Fall through cleanly to rhythm-reactive fallback
      }
    }

    const active = this.isPlaying || forceDemo;
    for (let i = 0; i < count; i++) {
      const ratio = i / Math.max(1, count - 1);
      const envelope = 0.58 + 0.42 * Math.sin(ratio * Math.PI);
      const wave =
        0.28 +
        0.24 * Math.sin(i * 0.45 + now * (active ? 3.8 : 0.75)) +
        0.16 * Math.cos(i * 0.27 - now * (active ? 2.4 : 0.45)) +
        0.1 * Math.sin(i * 0.8 + now * (active ? 5.6 : 1.1));
      bars[i] = active
        ? Math.max(0.14, Math.min(0.95, wave * envelope + 0.14))
        : Math.max(0.1, Math.min(0.28, wave * 0.45));
    }
    return bars;
  }

  public getWaveformSamples(count: number, forceDemo = false): number[] {
    const samples = new Array<number>(count).fill(0);
    const now = performance.now() / 1000;

    if (this.analyser && this.isPlaying && !this.webAudioBypassed && !forceDemo) {
      try {
        this.analyser.getByteTimeDomainData(this.timeData);
        let peak = 0;
        for (let i = 0; i < this.timeData.length; i++) {
          peak = Math.max(peak, Math.abs(this.timeData[i] - 128));
        }
        if (peak > 4) {
          for (let i = 0; i < count; i++) {
            const idx = Math.floor((i / count) * this.timeData.length);
            samples[i] = (this.timeData[idx] - 128) / 128;
          }
          return samples;
        }
      } catch {
        // Fall back smoothly
      }
    }

    const active = this.isPlaying || forceDemo;
    const amp = active ? 0.58 : 0.12;
    for (let i = 0; i < count; i++) {
      const x = (i / Math.max(1, count - 1)) * Math.PI * 4;
      const env = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
      samples[i] =
        (Math.sin(x + now * (active ? 4.8 : 1.1)) * 0.62 +
          Math.sin(x * 2.1 - now * (active ? 3.1 : 0.7)) * 0.38) *
        amp *
        (0.35 + 0.65 * env);
    }
    return samples;
  }

  public getBassEnergy(): number {
    if (!this.isPlaying) return 0;
    if (this.analyser && !this.webAudioBypassed) {
      try {
        this.analyser.getByteFrequencyData(this.freqData);
        let sum = 0;
        const bins = Math.min(10, this.freqData.length);
        for (let i = 0; i < bins; i++) {
          sum += this.freqData[i];
        }
        const normalized = sum / (bins * 255);
        if (normalized > 0.03) {
          return Math.min(1, normalized * 1.45);
        }
      } catch {
        // Fall through cleanly
      }
    }
    const t = performance.now() / 1000;
    return 0.24 + 0.2 * ((Math.sin(t * 2.6) + 1) * 0.5);
  }

  public dispose(): void {
    this.reset();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const vinylAudioEngine = new VinylAudioEngine();
