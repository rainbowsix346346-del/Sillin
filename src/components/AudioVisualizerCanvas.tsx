import { useEffect, useRef } from 'react';
import {
  AccentPalette,
  PerformanceProfile,
  VisualizerStyle,
} from '../types/music';
import { vinylAudioEngine } from '../audio/audioEngine';

interface AudioVisualizerCanvasProps {
  style: VisualizerStyle;
  palette: AccentPalette;
  isPlaying: boolean;
  progressRatio?: number;
  performance: PerformanceProfile;
  previewDemo?: boolean;
  height?: number;
  className?: string;
}

/**
 * 5 Studio-Grade Canvas Audio Visualizers (60fps Max / 30fps Lite):
 * 1. spectrum-bars     — 32-band studio gradient bars
 * 2. classic-waveform  — Smooth oscilloscope waveform trace
 * 3. mirrored-spectrum — Symmetrical upper/lower bars splitting played vs remaining
 * 4. silk-wave         — Layered semi-transparent organic sine curves
 * 5. led-matrix        — Hi-Fi analog segmented LED columns with Peak-Hold dots
 */
export function AudioVisualizerCanvas({
  style,
  palette,
  isPlaying,
  progressRatio = 0.45,
  performance: perfProfile,
  previewDemo = false,
  height = 84,
  className = '',
}: AudioVisualizerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const styleRef = useRef(style);
  const paletteRef = useRef(palette);
  const isPlayingRef = useRef(isPlaying);
  const progressRef = useRef(progressRatio);
  const perfRef = useRef(perfProfile);
  const previewDemoRef = useRef(previewDemo);

  styleRef.current = style;
  paletteRef.current = palette;
  isPlayingRef.current = isPlaying;
  progressRef.current = progressRatio;
  perfRef.current = perfProfile;
  previewDemoRef.current = previewDemo;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let phase = 0;
    const smoothBars = new Float32Array(32).fill(0.16);
    const peakHold = new Float32Array(24).fill(0.2);

    const draw = (now: number) => {
      const interval = perfRef.current.frameIntervalMs;
      if (now - lastDraw >= interval) {
        const dt = Math.min(0.05, (now - lastDraw) / 1000 || 0.016);
        lastDraw = now;

        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(120, Math.round(rect.width));
        const cssH = Math.max(40, Math.round(rect.height));
        const dpr = Math.min(
          window.devicePixelRatio || 1,
          perfRef.current.maxDpr
        );
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);

        const active = isPlayingRef.current || previewDemoRef.current;
        const pal = paletteRef.current;
        const viz = styleRef.current;
        const [r, g, b] = pal.rgb;
        phase += dt * (active ? 3.2 : 0.9);

        if (viz === 'spectrum-bars') {
          const count = 32;
          const raw = vinylAudioEngine.getFrequencyBars(count, previewDemoRef.current);
          const gap = 3;
          const barW = Math.max(2, (cssW - gap * (count - 1)) / count);
          const grad = ctx.createLinearGradient(0, cssH, 0, 4);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.55)`);
          grad.addColorStop(0.55, pal.accent);
          grad.addColorStop(1, pal.accentSecondary);
          ctx.fillStyle = grad;

          for (let i = 0; i < count; i++) {
            smoothBars[i] += (raw[i] - smoothBars[i]) * 0.24;
            const h = Math.max(4, smoothBars[i] * (cssH - 10));
            const x = i * (barW + gap);
            const y = cssH - h;
            const radius = Math.min(barW / 2, 3);
            ctx.beginPath();
            ctx.roundRect(x, y, barW, h, [radius, radius, 1, 1]);
            ctx.fill();
          }
        } else if (viz === 'classic-waveform') {
          const count = 72;
          const samples = vinylAudioEngine.getWaveformSamples(
            count,
            previewDemoRef.current
          );
          const midY = cssH / 2;

          // Subtle center baseline
          ctx.strokeStyle = pal.isDark
            ? 'rgba(255,255,255,0.08)'
            : 'rgba(29,34,56,0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, midY);
          ctx.lineTo(cssW, midY);
          ctx.stroke();

          // Soft fill under curve
          const fillGrad = ctx.createLinearGradient(0, 0, cssW, 0);
          fillGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.14)`);
          fillGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.22)`);
          fillGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.1)`);

          ctx.beginPath();
          ctx.moveTo(0, midY);
          for (let i = 0; i < count; i++) {
            const x = (i / (count - 1)) * cssW;
            const y = midY + samples[i] * (cssH * 0.42);
            if (i === 0) ctx.lineTo(x, y);
            else {
              const prevX = ((i - 1) / (count - 1)) * cssW;
              const prevY = midY + samples[i - 1] * (cssH * 0.42);
              ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
            }
          }
          ctx.lineTo(cssW, midY);
          ctx.closePath();
          ctx.fillStyle = fillGrad;
          ctx.fill();

          // Crisp primary waveform stroke
          ctx.beginPath();
          for (let i = 0; i < count; i++) {
            const x = (i / (count - 1)) * cssW;
            const y = midY + samples[i] * (cssH * 0.42);
            if (i === 0) ctx.moveTo(x, y);
            else {
              const prevX = ((i - 1) / (count - 1)) * cssW;
              const prevY = midY + samples[i - 1] * (cssH * 0.42);
              ctx.quadraticCurveTo(prevX, prevY, (prevX + x) / 2, (prevY + y) / 2);
            }
          }
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else if (viz === 'mirrored-spectrum') {
          const count = 32;
          const raw = vinylAudioEngine.getFrequencyBars(count, previewDemoRef.current);
          const gap = 3;
          const barW = Math.max(2, (cssW - gap * (count - 1)) / count);
          const midY = cssH / 2;
          const splitIndex = Math.round(
            Math.max(0.08, Math.min(0.95, progressRef.current)) * count
          );

          for (let i = 0; i < count; i++) {
            smoothBars[i] += (raw[i] - smoothBars[i]) * 0.24;
            const halfH = Math.max(3, smoothBars[i] * (cssH * 0.43));
            const x = i * (barW + gap);
            const played = i <= splitIndex;

            ctx.fillStyle = played
              ? pal.accent
              : pal.isDark
                ? 'rgba(255,255,255,0.18)'
                : 'rgba(29,34,56,0.18)';
            ctx.beginPath();
            ctx.roundRect(x, midY - halfH, barW, halfH - 0.5, 2);
            ctx.fill();

            ctx.fillStyle = played
              ? `rgba(${r}, ${g}, ${b}, 0.46)`
              : pal.isDark
                ? 'rgba(255,255,255,0.09)'
                : 'rgba(29,34,56,0.09)';
            ctx.beginPath();
            ctx.roundRect(x, midY + 1, barW, halfH * 0.72, 2);
            ctx.fill();
          }
        } else if (viz === 'silk-wave') {
          const bars = vinylAudioEngine.getFrequencyBars(12, previewDemoRef.current);
          const bass = (bars[0] + bars[1] + bars[2]) / 3;
          const mids = (bars[4] + bars[5] + bars[6]) / 3;
          const midY = cssH * 0.54;

          const layers = [
            { color: pal.accentWarm, alpha: 0.24, amp: 14 + bass * 18, freq: 2.1, speed: 1.0 },
            { color: pal.accentSecondary, alpha: 0.34, amp: 11 + mids * 16, freq: 2.8, speed: -0.78 },
            { color: pal.accent, alpha: 0.78, amp: 8 + bass * 13, freq: 3.4, speed: 1.25 },
          ];

          for (let l = 0; l < layers.length; l++) {
            const layer = layers[l];
            ctx.beginPath();
            const steps = 48;
            for (let i = 0; i <= steps; i++) {
              const t = i / steps;
              const x = t * cssW;
              const env = Math.sin(t * Math.PI);
              const y =
                midY +
                Math.sin(t * Math.PI * layer.freq + phase * layer.speed + l * 1.2) *
                  layer.amp *
                  env;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = layer.color;
            ctx.globalAlpha = layer.alpha;
            ctx.lineWidth = l === 2 ? 2.2 : 1.6;
            ctx.stroke();

            if (l < 2) {
              ctx.lineTo(cssW, cssH);
              ctx.lineTo(0, cssH);
              ctx.closePath();
              ctx.fillStyle = layer.color;
              ctx.globalAlpha = layer.alpha * 0.32;
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
        } else {
          // Classic LED Matrix with Peak-Hold dots (Hi-Fi analog style)
          const cols = 20;
          const rows = 8;
          const raw = vinylAudioEngine.getFrequencyBars(cols, previewDemoRef.current);
          const colGap = 4;
          const rowGap = 3;
          const cellW = Math.max(4, (cssW - colGap * (cols - 1)) / cols);
          const cellH = Math.max(3, (cssH - 8 - rowGap * (rows - 1)) / rows);

          for (let c = 0; c < cols; c++) {
            smoothBars[c] += (raw[c] - smoothBars[c]) * 0.28;
            const level = smoothBars[c];
            if (level >= peakHold[c]) {
              peakHold[c] = level;
            } else {
              peakHold[c] = Math.max(level, peakHold[c] - dt * 0.42);
            }

            const litRows = Math.max(1, Math.round(level * rows));
            const peakRow = Math.min(rows - 1, Math.floor(peakHold[c] * rows));
            const x = c * (cellW + colGap);

            for (let row = 0; row < rows; row++) {
              const y = cssH - 4 - (row + 1) * cellH - row * rowGap;
              const isLit = row < litRows;
              const isPeak = row === peakRow;

              if (isPeak) {
                ctx.fillStyle = pal.accentWarm;
              } else if (isLit) {
                ctx.fillStyle =
                  row >= rows - 2
                    ? pal.accentSecondary
                    : pal.accent;
              } else {
                ctx.fillStyle = pal.isDark
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(29,34,56,0.07)';
              }

              ctx.beginPath();
              ctx.roundRect(x, y, cellW, cellH, 1.5);
              ctx.fill();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="audio-visualizer-canvas"
      data-visualizer-style={style}
      className={`block w-full ${className}`}
      style={{ height: `${height}px` }}
      aria-hidden="true"
    />
  );
}
