import { useEffect, useRef, useState } from 'react';

interface MarqueeTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Smooth GPU-accelerated auto-scrolling marquee for long track titles.
 * Remains centered & static when the title fits cleanly; glides smoothly back and forth
 * via CSS translate3d only when text overflows its container.
 */
export function MarqueeText({ text, className = '', style }: MarqueeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const measure = () => {
      const container = containerRef.current;
      const inner = textRef.current;
      if (!container || !inner) return;
      const diff = inner.scrollWidth - container.clientWidth;
      setOverflowPx(diff > 6 ? Math.ceil(diff + 16) : 0);
    };

    measure();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    return () => ro?.disconnect();
  }, [text]);

  const durationSec = Math.max(6, Math.min(16, overflowPx / 24 + 5));
  const isRtl =
    typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  const offsetValue = isRtl ? overflowPx : -overflowPx;

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden whitespace-nowrap ${
        overflowPx > 0 ? 'text-start px-2' : 'text-center'
      }`}
      style={
        overflowPx > 0
          ? {
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
            }
          : undefined
      }
    >
      <span
        ref={textRef}
        className={`inline-block whitespace-nowrap ${
          overflowPx > 0 ? 'sillon-marquee-active' : ''
        } ${className}`}
        style={
          {
            ...style,
            '--marquee-offset': `${offsetValue}px`,
            '--marquee-duration': `${durationSec.toFixed(1)}s`,
          } as React.CSSProperties
        }
      >
        {text}
      </span>
    </div>
  );
}
