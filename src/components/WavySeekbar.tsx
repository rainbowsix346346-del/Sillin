import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AccentPalette,
  PerformanceProfile,
  SeekbarStyle,
} from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { formatTime } from '../utils/musicLogic';

interface WavySeekbarProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  palette: AccentPalette;
  qualityLabel: string;
  performance: PerformanceProfile;
  seekbarStyle?: SeekbarStyle;
  onSeek: (seconds: number) => void;
}

/**
 * 8-Style Animated Studio Playback Seekbar (Strict dir="ltr"):
 * 1. wavy-sine       — Flowing sine wave on played portion, gentle muted wave on unplayed
 * 2. equalizer-bars  — Vertical micro-bars across the timeline with gentle rhythmic motion
 * 3. dotted-pulse    — Pulsing circular dots along the bar
 * 4. segmented-pills — Crisp horizontal rounded capsule blocks
 * 5. double-helix    — Intertwined dual counter-phase DNA sine waves
 * 6. liquid-sheen    — Smooth rounded capsule bar with a traveling soft studio sheen
 * 7. heartbeat-ecg   — Crisp rhythmic ECG pulse trace on the played segment
 * 8. classic-line    — Minimal studio precision progress line
 */
export function WavySeekbar({
  currentTime,
  duration,
  isPlaying,
  palette,
  qualityLabel,
  performance: perfProfile,
  seekbarStyle = 'wavy-sine',
  onSeek,
}: WavySeekbarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [draggingRatio, setDraggingRatio] = useState<number | null>(null);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);

  const safeDuration = Math.max(1, duration);
  const liveRatio = Math.max(0, Math.min(1, currentTime / safeDuration));
  const effectiveRatio = draggingRatio !== null ? draggingRatio : liveRatio;
  const isDragging = draggingRatio !== null;

  const ratioRef = useRef(effectiveRatio);
  const isPlayingRef = useRef(isPlaying);
  const paletteRef = useRef(palette);
  const perfRef = useRef(perfProfile);
  const isDraggingRef = useRef(isDragging);
  const styleRef = useRef<SeekbarStyle>(seekbarStyle);

  ratioRef.current = effectiveRatio;
  isPlayingRef.current = isPlaying;
  paletteRef.current = palette;
  perfRef.current = perfProfile;
  isDraggingRef.current = isDragging;
  styleRef.current = seekbarStyle;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let phase = 0;
    let currentAmp = isPlayingRef.current ? 3.8 : 0.9;

    const tick = (now: number) => {
      const interval = perfRef.current.frameIntervalMs;
      if (now - lastDraw >= interval) {
        const dt = Math.min(0.05, (now - lastDraw) / 1000 || 0.016);
        lastDraw = now;

        const playing = isPlayingRef.current;
        const dragging = isDraggingRef.current;
        const targetAmp = playing ? (dragging ? 4.8 : 3.8) : 0.85;
        currentAmp += (targetAmp - currentAmp) * 0.12;
        phase += dt * (playing ? 4.4 : 0.65);

        const rect = canvas.getBoundingClientRect();
        const cssW = Math.max(120, Math.round(rect.width));
        const cssH = Math.max(26, Math.round(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, perfRef.current.maxDpr);
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);

        const pal = paletteRef.current;
        const mode = styleRef.current;
        const padX = 8;
        const usableW = Math.max(10, cssW - padX * 2);
        const splitX = padX + usableW * ratioRef.current;
        const midY = cssH / 2;
        const mutedStroke = pal.isDark
          ? 'rgba(255, 255, 255, 0.18)'
          : 'rgba(29, 34, 56, 0.17)';
        const activeGrad = ctx.createLinearGradient(padX, 0, Math.max(padX + 20, splitX), 0);
        activeGrad.addColorStop(0, pal.accentSecondary);
        activeGrad.addColorStop(1, pal.accent);

        if (mode === 'wavy-sine') {
          const wavelength = 24;
          const unplayedStart = Math.max(padX, splitX + 7);
          if (unplayedStart < cssW - padX) {
            ctx.beginPath();
            for (let x = unplayedStart; x <= cssW - padX; x += 2) {
              const y = midY + Math.sin((x / wavelength) * Math.PI * 2) * 1.15;
              if (x === unplayedStart) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = mutedStroke;
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          const playedEnd = Math.min(cssW - padX, Math.max(padX, splitX - 7));
          if (playedEnd > padX + 1) {
            ctx.beginPath();
            for (let x = padX; x <= playedEnd; x += 1.5) {
              const edgeFade = Math.min(1, (playedEnd - x) / 14);
              const y =
                midY +
                Math.sin((x / wavelength) * Math.PI * 2 - phase) *
                  currentAmp *
                  (0.45 + 0.55 * edgeFade);
              if (x === padX) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = activeGrad;
            ctx.lineWidth = dragging ? 3.2 : 2.6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        } else if (mode === 'equalizer-bars') {
          const barCount = Math.max(26, Math.floor(usableW / 7));
          const step = usableW / barCount;
          const barW = Math.max(2.5, step * 0.54);
          for (let i = 0; i < barCount; i++) {
            const x = padX + i * step + (step - barW) / 2;
            const isPlayed = x + barW / 2 <= splitX;
            const baseSeed =
              0.35 +
              0.42 * Math.abs(Math.sin(i * 0.72 + 0.4)) +
              0.23 * Math.abs(Math.cos(i * 1.31));
            const livePulse =
              isPlayed && playing
                ? 0.76 + 0.28 * Math.sin(phase * 1.35 + i * 0.55)
                : 1;
            const h = Math.max(4, Math.min(cssH - 6, baseSeed * (cssH - 8) * livePulse));
            ctx.fillStyle = isPlayed ? activeGrad : mutedStroke;
            ctx.beginPath();
            ctx.roundRect(x, midY - h / 2, barW, h, barW / 2);
            ctx.fill();
          }
        } else if (mode === 'dotted-pulse') {
          const dotCount = Math.max(24, Math.floor(usableW / 10));
          const step = usableW / (dotCount - 1);
          for (let i = 0; i < dotCount; i++) {
            const cx = padX + i * step;
            const isPlayed = cx <= splitX;
            const pulse =
              isPlayed && playing
                ? 1 + 0.38 * Math.sin(phase * 1.6 - i * 0.48)
                : 1;
            const r = (isPlayed ? 2.6 : 1.9) * pulse;
            ctx.fillStyle = isPlayed ? pal.accent : mutedStroke;
            ctx.beginPath();
            ctx.arc(cx, midY, r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (mode === 'segmented-pills') {
          const segCount = 16;
          const gap = 4.5;
          const segW = (usableW - gap * (segCount - 1)) / segCount;
          const segH = dragging ? 7 : 5.5;
          for (let i = 0; i < segCount; i++) {
            const x = padX + i * (segW + gap);
            const segEnd = x + segW;
            const segStartRatio = i / segCount;
            const isActiveSeg =
              ratioRef.current >= segStartRatio &&
              ratioRef.current <= (i + 1) / segCount;
            const activeH = isActiveSeg && playing ? segH + 2 : segH;
            ctx.fillStyle = mutedStroke;
            ctx.beginPath();
            ctx.roundRect(x, midY - activeH / 2, segW, activeH, activeH / 2);
            ctx.fill();

            if (splitX > x) {
              const fillW = Math.min(segW, splitX - x);
              ctx.fillStyle = segEnd <= splitX ? activeGrad : pal.accent;
              ctx.beginPath();
              ctx.roundRect(x, midY - activeH / 2, fillW, activeH, activeH / 2);
              ctx.fill();
            }
          }
        } else if (mode === 'double-helix') {
          const wavelength = 30;
          const unplayedStart = Math.max(padX, splitX + 7);
          if (unplayedStart < cssW - padX) {
            ctx.beginPath();
            ctx.moveTo(unplayedStart, midY);
            ctx.lineTo(cssW - padX, midY);
            ctx.strokeStyle = mutedStroke;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          const playedEnd = Math.min(cssW - padX, Math.max(padX, splitX - 7));
          if (playedEnd > padX + 2) {
            // Strand A (primary accent)
            ctx.beginPath();
            for (let x = padX; x <= playedEnd; x += 1.5) {
              const y =
                midY + Math.sin((x / wavelength) * Math.PI * 2 - phase) * (currentAmp + 0.6);
              if (x === padX) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = pal.accent;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.stroke();

            // Strand B (counter-phase secondary accent)
            ctx.beginPath();
            for (let x = padX; x <= playedEnd; x += 1.5) {
              const y =
                midY +
                Math.sin((x / wavelength) * Math.PI * 2 - phase + Math.PI) *
                  (currentAmp + 0.6);
              if (x === padX) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = pal.accentSecondary;
            ctx.globalAlpha = 0.78;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        } else if (mode === 'liquid-sheen') {
          const barH = dragging ? 8.5 : 6.5;
          ctx.fillStyle = mutedStroke;
          ctx.beginPath();
          ctx.roundRect(padX, midY - barH / 2, usableW, barH, barH / 2);
          ctx.fill();

          const fillW = Math.max(0, splitX - padX);
          if (fillW > 2) {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(padX, midY - barH / 2, fillW, barH, barH / 2);
            ctx.clip();

            ctx.fillStyle = activeGrad;
            ctx.fillRect(padX, midY - barH / 2, fillW, barH);

            // Soft traveling studio highlight sheen (non-neon)
            const sheenPos = padX + (((phase * 32) % (usableW + 70)) - 35);
            const sheen = ctx.createLinearGradient(sheenPos - 26, 0, sheenPos + 26, 0);
            sheen.addColorStop(0, 'rgba(255,255,255,0)');
            sheen.addColorStop(0.5, playing ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.18)');
            sheen.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = sheen;
            ctx.fillRect(padX, midY - barH / 2, fillW, barH);
            ctx.restore();
          }
        } else if (mode === 'heartbeat-ecg') {
          const unplayedStart = Math.max(padX, splitX + 7);
          if (unplayedStart < cssW - padX) {
            ctx.beginPath();
            ctx.moveTo(unplayedStart, midY);
            ctx.lineTo(cssW - padX, midY);
            ctx.strokeStyle = mutedStroke;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          const playedEnd = Math.min(cssW - padX, Math.max(padX, splitX - 7));
          if (playedEnd > padX + 2) {
            const period = 36;
            const scale = playing ? 1 : 0.35;
            ctx.beginPath();
            for (let x = padX; x <= playedEnd; x += 1.5) {
              const t = (((x - phase * 10) % period) + period) % period;
              let dy = 0;
              if (t > 10 && t < 13) dy = -2.2;
              else if (t >= 13 && t < 16) dy = 3.2;
              else if (t >= 16 && t < 19.5) dy = -7.8;
              else if (t >= 19.5 && t < 22.5) dy = 5.4;
              else if (t >= 22.5 && t < 26) dy = -1.8;
              const y = midY + dy * scale;
              if (x === padX) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = activeGrad;
            ctx.lineWidth = 2.3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        } else {
          // 8. classic-line — Clean precision studio hairline
          const lineH = dragging ? 4.5 : 3.2;
          ctx.fillStyle = mutedStroke;
          ctx.beginPath();
          ctx.roundRect(padX, midY - lineH / 2, usableW, lineH, lineH / 2);
          ctx.fill();

          const fillW = Math.max(0, splitX - padX);
          if (fillW > 1) {
            ctx.fillStyle = activeGrad;
            ctx.beginPath();
            ctx.roundRect(padX, midY - lineH / 2, fillW, lineH, lineH / 2);
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const getRatioFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = getRatioFromClientX(e.clientX);
    setDraggingRatio(ratio);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ratio = getRatioFromClientX(e.clientX);
    if (draggingRatio !== null) {
      setDraggingRatio(ratio);
    } else {
      setHoverRatio(ratio);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRatio !== null) {
      const ratio = getRatioFromClientX(e.clientX);
      onSeek(ratio * safeDuration);
      setDraggingRatio(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSeek(Math.min(safeDuration, currentTime + 5));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSeek(Math.max(0, currentTime - 5));
    }
  };

  const tooltipRatio = isDragging ? draggingRatio : hoverRatio;
  const elapsedSeconds = effectiveRatio * safeDuration;
  const remainingSeconds = Math.max(0, safeDuration - elapsedSeconds);
  const thumbLeftPercent = Math.max(2, Math.min(98, effectiveRatio * 100));

  return (
    <div dir="ltr" className="w-full space-y-1.5 pt-2 select-none">
      {/* Interactive 8-Style Seekbar Track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Track playback position"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(elapsedSeconds)}
        aria-valuetext={`${formatTime(elapsedSeconds)} of ${formatTime(safeDuration)}`}
        data-testid="spectrum-scrubber"
        data-seekbar-style={seekbarStyle}
        data-dragging={isDragging ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDraggingRatio(null)}
        onPointerLeave={() => {
          setHoverRatio(null);
          if (draggingRatio !== null) {
            onSeek(draggingRatio * safeDuration);
            setDraggingRatio(null);
          }
        }}
        onKeyDown={handleKeyDown}
        className="relative w-full h-9 flex items-center cursor-pointer touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-full"
      >
        {/* Floating Time Tooltip while scrubbing */}
        <AnimatePresence>
          {tooltipRatio !== null && (
            <motion.div
              key="wavy-time-pill"
              data-testid="scrubber-time-pill"
              initial={{ opacity: 0, y: 5, scale: 0.8 }}
              animate={{ opacity: 1, y: -2, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.85 }}
              transition={BOUNCY_SPRING}
              className="pointer-events-none absolute -top-6 z-30 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shadow-md will-change-transform"
              style={{
                left: `${Math.max(10, Math.min(90, tooltipRatio * 100))}%`,
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--accent)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {formatTime(tooltipRatio * safeDuration)}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live 60fps Animated Seekbar Canvas */}
        <canvas
          ref={canvasRef}
          data-testid="wavy-seekbar-canvas"
          className="w-full h-7 block pointer-events-none"
          aria-hidden="true"
        />

        {/* Clean Hollow Colored Ring Thumb */}
        <motion.div
          data-testid="scrubber-thumb"
          animate={{ scale: isDragging ? 1.24 : hoverRatio !== null ? 1.1 : 1 }}
          transition={BOUNCY_SPRING}
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 w-4 h-4 rounded-full border-[2.5px] will-change-transform"
          style={{
            left: `${thumbLeftPercent}%`,
            borderColor: 'var(--accent)',
            backgroundColor: 'var(--canvas)',
            boxShadow: `0 2px 8px rgba(${palette.rgb.join(',')}, 0.32)`,
          }}
        />
      </div>

      {/* Elapsed Time (Left) · Quality Text (Center) · Remaining Time (Right) */}
      <div
        dir="ltr"
        className="flex items-center justify-between text-[11.5px] font-medium tabular-nums px-0.5"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <span data-testid="scrubber-elapsed-time">
          {formatTime(elapsedSeconds)}
        </span>

        <span
          data-testid="track-quality-badge"
          className="text-[10.5px] font-semibold tracking-wide"
          style={{ color: 'var(--accent)' }}
        >
          {qualityLabel}
        </span>

        <span
          data-testid="scrubber-remaining-time"
          style={{ direction: 'ltr', unicodeBidi: 'isolate' }}
        >
          {`-${formatTime(remainingSeconds)}`}
        </span>
      </div>
    </div>
  );
}
