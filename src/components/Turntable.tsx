import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AccentPalette,
  AnimationPhysicsMode,
  TonearmPauseBehavior,
  Track,
  VinylRpm,
} from '../types/music';
import { BOUNCY_SPRING } from '../data/catalog';
import { angleDeltaToTimeDelta, normalizeAngleDelta } from '../utils/lrcParser';
import { formatTime } from '../utils/musicLogic';
import { CoverArt } from './CoverArt';

interface TurntableProps {
  track: Track;
  palette: AccentPalette;
  isPlaying: boolean;
  playbackRate: number;
  vinylRpm: VinylRpm;
  tonearmPauseBehavior?: TonearmPauseBehavior;
  scratchSensitivity: number;
  physics: AnimationPhysicsMode;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onScrubTime: (seconds: number) => void;
}

/**
 * Mode B: Realistic Brushed Dark Metallic Vinyl Turntable Deck
 * - Brushed metallic chassis with subtle power LED dot and RPM readout (24 / 33⅓ / 45 RPM)
 * - Spinning micro-groove vinyl record displaying album art in the center label
 * - Realistic spin-up and spin-down rotational inertia on play/pause + tactile platter scratching
 * - Articulated tonearm rotating smoothly onto the groove on play and lifting/returning on pause
 */
export function Turntable({
  track,
  palette,
  isPlaying,
  playbackRate,
  vinylRpm,
  tonearmPauseBehavior = 'return',
  scratchSensitivity,
  currentTime,
  duration,
  onTogglePlay,
  onScrubTime,
}: TurntableProps) {
  const discRef = useRef<HTMLDivElement>(null);

  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const isPlayingRef = useRef(isPlaying);
  const rateRef = useRef(playbackRate);
  const rpmRef = useRef(vinylRpm);
  const currentTimeRef = useRef(currentTime);
  const durationRef = useRef(duration);

  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const lastPointerAngleRef = useRef(0);
  const lastDragTsRef = useRef(0);
  const scratchTimeRef = useRef(currentTime);

  const [isScratching, setIsScratching] = useState(false);
  const [scratchPreviewSec, setScratchPreviewSec] = useState<number | null>(null);

  isPlayingRef.current = isPlaying;
  rateRef.current = playbackRate;
  rpmRef.current = vinylRpm;
  currentTimeRef.current = currentTime;
  durationRef.current = Math.max(1, duration);

  // 60fps rotational inertia spin-up / spin-down loop (GPU transform only)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (now - lastTime >= 16) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!isDraggingRef.current) {
          const baseDegPerSec =
            rpmRef.current === 45 ? 108 : rpmRef.current === 24 ? 54 : 78;
          const targetVelocity = isPlayingRef.current
            ? baseDegPerSec * rateRef.current
            : 0;
          // Authentic platter spin-up & coast-down inertia
          const damping = isPlayingRef.current ? 0.065 : 0.045;
          velocityRef.current +=
            (targetVelocity - velocityRef.current) * damping;

          if (Math.abs(velocityRef.current) < 0.08 && !isPlayingRef.current) {
            velocityRef.current = 0;
          }

          angleRef.current = (angleRef.current + velocityRef.current * dt) % 360;
          if (discRef.current) {
            discRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const getPointerAngleDeg = (clientX: number, clientY: number): number => {
    const el = discRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    lastPointerAngleRef.current = getPointerAngleDeg(e.clientX, e.clientY);
    lastDragTsRef.current = performance.now();
    scratchTimeRef.current = currentTimeRef.current;
    setIsScratching(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const nextAngle = getPointerAngleDeg(e.clientX, e.clientY);
    const deltaDeg = normalizeAngleDelta(lastPointerAngleRef.current, nextAngle);
    lastPointerAngleRef.current = nextAngle;

    if (Math.abs(deltaDeg) > 1.2) {
      dragMovedRef.current = true;
    }

    const now = performance.now();
    const dt = Math.max(0.008, (now - lastDragTsRef.current) / 1000);
    lastDragTsRef.current = now;

    angleRef.current = (angleRef.current + deltaDeg) % 360;
    velocityRef.current = Math.max(-540, Math.min(540, deltaDeg / dt));

    if (discRef.current) {
      discRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;
    }

    const timeDelta = angleDeltaToTimeDelta(deltaDeg, scratchSensitivity);
    const nextSec = Math.max(
      0,
      Math.min(durationRef.current, scratchTimeRef.current + timeDelta)
    );
    scratchTimeRef.current = nextSec;
    setScratchPreviewSec(nextSec);
    onScrubTime(nextSec);
  };

  const handlePointerRelease = () => {
    if (!isDraggingRef.current) return;
    const wasDrag = dragMovedRef.current;
    isDraggingRef.current = false;
    setIsScratching(false);
    setScratchPreviewSec(null);

    if (!wasDrag) {
      onTogglePlay();
    }
  };

  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
  const grooveAngle = 19 + progressRatio * 17;
  const tonearmAngle = isPlaying
    ? grooveAngle
    : tonearmPauseBehavior === 'lift'
      ? grooveAngle
      : -4;
  const tonearmLifted = !isPlaying && tonearmPauseBehavior === 'lift';

  const rpmDisplay = vinylRpm === 33 ? '33⅓' : String(vinylRpm);

  return (
    <div
      dir="ltr"
      data-testid="turntable-stage"
      className="relative w-full max-w-[336px] sm:max-w-[366px] aspect-[1.06/1] mx-auto turntable-deck-brushed rounded-[28px] p-4 flex items-center justify-center select-none overflow-hidden"
    >
      {/* Top-Left Subtle Studio Power LED Dot & RPM Readout */}
      <div className="absolute top-3.5 left-4 z-20 flex items-center gap-2">
        <span
          data-testid="turntable-power-led"
          className="w-2 h-2 rounded-full transition-opacity duration-300"
          style={{
            backgroundColor: isPlaying ? palette.accent : '#6B7280',
            boxShadow: isPlaying ? `0 0 6px ${palette.accent}` : 'none',
            opacity: isPlaying ? 1 : 0.55,
          }}
          aria-hidden="true"
        />
        <span className="text-[10px] font-mono tracking-wider text-white/60 tabular-nums">
          {rpmDisplay} RPM
        </span>
      </div>

      {/* Bottom-Left Pitch Trim Accent Marks */}
      <div
        className="absolute bottom-3.5 left-4 z-10 flex items-center gap-1 opacity-45"
        aria-hidden="true"
      >
        <span className="w-5 h-[2px] rounded-full bg-white/40" />
        <span
          className="w-2 h-[2px] rounded-full"
          style={{ backgroundColor: palette.accent }}
        />
      </div>

      {/* Interactive Scratchable Vinyl Platter */}
      <div
        role="button"
        tabIndex={0}
        aria-label={isPlaying ? 'Pause or scratch vinyl platter' : 'Play vinyl platter'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTogglePlay();
          }
        }}
        className="relative -translate-x-3 w-[232px] sm:w-[258px] aspect-square rounded-full p-[6px] cursor-grab active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{
          background:
            'linear-gradient(145deg, #2d313c 0%, #16181f 100%)',
          boxShadow:
            'inset 0 2px 6px rgba(0,0,0,0.7), 0 12px 26px -10px rgba(0,0,0,0.7)',
        }}
      >
        <div
          ref={discRef}
          data-testid="turntable-vinyl-disc"
          className="relative w-full h-full rounded-full vinyl-disc-surface overflow-hidden flex items-center justify-center will-change-transform"
        >
          {/* Specular studio groove sheen */}
          <div
            className="pointer-events-none absolute inset-0 rounded-full vinyl-specular"
            aria-hidden="true"
          />

          {/* Subtle colored edge reflection ring matching cover art */}
          <div
            className="pointer-events-none absolute inset-[6px] rounded-full border"
            style={{ borderColor: `rgba(${palette.rgb.join(',')}, 0.25)` }}
            aria-hidden="true"
          />

          {/* Album Art Center Record Label */}
          <div
            className="relative z-10 w-[44%] h-[44%] rounded-full overflow-hidden p-[3px] shadow-md"
            style={{
              backgroundColor: '#171920',
              border: `1.5px solid rgba(${palette.rgb.join(',')}, 0.55)`,
            }}
          >
            <CoverArt
              src={track.coverUrl}
              alt={track.title}
              fallbackGradient={track.fallbackGradient}
              className="w-full h-full rounded-full"
            />
            {/* Brushed Aluminum Spindle Pin */}
            <span
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border border-white/60 shadow-inner"
              style={{
                background:
                  'radial-gradient(circle at 35% 35%, #e5e7eb, #6b7280)',
              }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Live Scratch Time Readout */}
        {isScratching && scratchPreviewSec !== null && (
          <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-30 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums bg-[#171920]/90 text-white border border-white/15">
            {formatTime(scratchPreviewSec)}
          </div>
        )}
      </div>

      {/* Articulated Metallic Tonearm Assembly (Top-Right Gimbal Pivot) */}
      <div
        className="pointer-events-none absolute top-4 right-4 z-20"
        aria-hidden="true"
      >
        {/* Gimbal Base Housing */}
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at 32% 32%, #484d5b, #1d2028 72%)',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 6px 14px rgba(0,0,0,0.55)',
          }}
        >
          <div className="w-5 h-5 rounded-full bg-[#2a2e38] border border-white/15" />
        </div>

        {/* Articulated Tonearm Tube + Headshell */}
        <motion.div
          data-testid="turntable-tonearm"
          data-tonearm-state={
            isPlaying ? 'playing' : tonearmLifted ? 'lifted' : 'rest'
          }
          animate={{
            rotate: tonearmAngle,
            scale: tonearmLifted ? 1.03 : 1,
          }}
          transition={{
            type: 'spring',
            stiffness: 120,
            damping: 20,
            mass: 0.95,
          }}
          style={{
            transformOrigin: '22px 22px',
          }}
          className="absolute top-0 left-0 w-11 h-[184px] will-change-transform"
        >
          {/* Counterweight */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-6 rounded-sm bg-gradient-to-b from-[#6b7280] to-[#2e323c] border border-white/15" />

          {/* Brushed aluminum S-arm shaft */}
          <svg
            viewBox="0 0 44 184"
            className="w-full h-full overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.55)]"
          >
            <path
              d="M 22 22 L 22 108 Q 22 132 10 156"
              fill="none"
              stroke="url(#tonearmMetal)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="tonearmMetal" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#9CA3AF" />
                <stop offset="50%" stopColor="#E5E7EB" />
                <stop offset="100%" stopColor="#6B7280" />
              </linearGradient>
            </defs>
            {/* Cartridge Headshell */}
            <g transform="translate(8, 152) rotate(24)">
              <rect
                x="-6"
                y="0"
                width="12"
                height="21"
                rx="3"
                fill="#272A34"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1"
              />
              <rect
                x="-3"
                y="14"
                width="6"
                height="5"
                rx="1"
                fill={palette.accent}
              />
            </g>
          </svg>
        </motion.div>
      </div>
    </div>
  );
}
