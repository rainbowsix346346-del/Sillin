import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { triggerHaptic } from '../data/catalog';

interface BubbleBackButtonProps {
  onClick: () => void;
  ariaLabel?: string;
  size?: 'sm' | 'md';
  hapticEnabled?: boolean;
  testId?: string;
  className?: string;
}

/**
 * Universal Circular Bubble Back Button:
 * - Crisp white ring/border (1.5px solid rgba(255,255,255,0.45) in dark, bright ring in light)
 *   with a soft outer white halo and gentle glass/surface fill.
 * - Tactile bubble tap animation: scale(0.88) -> scale(1.04) -> scale(1).
 * - Automatically mirrors arrow direction for Persian RTL (`rtl:rotate-180`).
 */
export function BubbleBackButton({
  onClick,
  ariaLabel = 'Back',
  size = 'md',
  hapticEnabled = true,
  testId = 'bubble-back-button',
  className = '',
}: BubbleBackButtonProps) {
  const [popping, setPopping] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePress = () => {
    triggerHaptic(hapticEnabled, 8);
    setPopping(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setPopping(false);
      timerRef.current = null;
    }, 300);
    onClick();
  };

  const sizeClass =
    size === 'sm' ? 'w-9 h-9 min-w-[36px]' : 'w-11 h-11 min-w-[44px]';
  const iconClass = size === 'sm' ? 'w-4 h-4' : 'w-[19px] h-[19px]';

  return (
    <motion.button
      type="button"
      onClick={handlePress}
      aria-label={ariaLabel}
      data-testid={testId}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.88 }}
      animate={popping ? { scale: [0.88, 1.04, 1] } : { scale: 1 }}
      transition={
        popping
          ? {
              type: 'tween',
              duration: 0.28,
              times: [0, 0.55, 1],
              ease: 'easeOut',
            }
          : {
              type: 'spring',
              stiffness: 520,
              damping: 22,
              mass: 0.65,
            }
      }
      className={`bubble-back-btn inline-flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${sizeClass} ${className}`}
      style={{ color: 'var(--ink)' }}
    >
      <ArrowLeft
        className={`${iconClass} rtl:rotate-180 transition-transform`}
        strokeWidth={2.2}
      />
    </motion.button>
  );
}
