import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const DECODE_CHARS = '0123456789ABCDEF#/+>—';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Custom pointer reticle for fine-pointer devices
export const PrecisionCursor: React.FC = () => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;
    const isFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;
    if (!isFinePointer) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const labelEl = labelRef.current;
    if (!ring || !dot || !labelEl) return;

    const moveRingX = gsap.quickTo(ring, 'x', {
      duration: 0.38,
      ease: 'expo.out',
    });
    const moveRingY = gsap.quickTo(ring, 'y', {
      duration: 0.38,
      ease: 'expo.out',
    });
    const moveDotX = gsap.quickTo(dot, 'x', {
      duration: 0.12,
      ease: 'expo.out',
    });
    const moveDotY = gsap.quickTo(dot, 'y', {
      duration: 0.12,
      ease: 'expo.out',
    });

    let visible = false;
    let locked = false;

    const onPointerMove = (e: PointerEvent) => {
      if (!visible) {
        visible = true;
        gsap.to([ring, dot], { opacity: 1, duration: 0.25, ease: 'expo.out' });
      }
      moveRingX(e.clientX);
      moveRingY(e.clientY);
      moveDotX(e.clientX);
      moveDotY(e.clientY);

      const target = (e.target as HTMLElement | null)?.closest(
        'button, a, input, textarea, [data-cursor-label]'
      ) as HTMLElement | null;

      const customLabel = target?.getAttribute('data-cursor-label') ?? '';
      const shouldLock = Boolean(target);

      if (shouldLock !== locked || labelEl.textContent !== customLabel) {
        locked = shouldLock;
        labelEl.textContent = customLabel;
        gsap.to(ring, {
          scale: shouldLock ? (customLabel ? 1.85 : 1.45) : 1,
          borderColor: shouldLock
            ? 'rgba(126, 178, 216, 0.95)'
            : 'rgba(126, 178, 216, 0.55)',
          backgroundColor: shouldLock
            ? 'rgba(15, 36, 56, 0.16)'
            : 'rgba(15, 36, 56, 0)',
          duration: 0.34,
          ease: 'expo.out',
          overwrite: 'auto',
        });
        gsap.to(dot, {
          scale: shouldLock ? 0.5 : 1,
          duration: 0.25,
          ease: 'expo.out',
          overwrite: 'auto',
        });
      }
    };

    const onPointerDown = () => {
      gsap.to(ring, { scale: 0.85, duration: 0.15, ease: 'expo.out' });
    };

    const onPointerUp = () => {
      gsap.to(ring, {
        scale: locked ? 1.45 : 1,
        duration: 0.32,
        ease: 'expo.out',
      });
    };

    const onPointerLeave = () => {
      visible = false;
      gsap.to([ring, dot], { opacity: 0, duration: 0.25 });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        data-precision-cursor="ring"
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 pointer-events-none opacity-0 -ml-[18px] -mt-[18px] w-9 h-9 rounded-full border border-[#7EB2D8]/60 will-change-transform mix-blend-difference"
      >
        <span
          ref={labelRef}
          className="absolute left-full top-full ml-1 -mt-1 font-mono text-[7px] font-semibold tracking-wider text-[#F2ECDD] uppercase whitespace-nowrap"
        />
      </div>
      <div
        ref={dotRef}
        data-precision-cursor="dot"
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 pointer-events-none opacity-0 -ml-[3px] -mt-[3px] w-1.5 h-1.5 rounded-full bg-[#7EB2D8] will-change-transform mix-blend-difference"
      />
    </>
  );
};

// Monospace character decode effect on mount, trigger change, or hover
interface ScrambleTextProps {
  text: string;
  triggerKey?: string | number;
  className?: string;
  durationMs?: number;
  scrambleOnHover?: boolean;
}

export const ScrambleText: React.FC<ScrambleTextProps> = ({
  text,
  triggerKey,
  className = '',
  durationMs = 680,
  scrambleOnHover = true,
}) => {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number>(0);

  const runDecode = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (prefersReducedMotion()) {
      setDisplay(text);
      return;
    }

    const start = performance.now();
    const len = text.length;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const revealedCount = Math.floor(eased * len);

      let next = '';
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        if (i < revealedCount || ch === ' ' || ch === '.' || ch === '·') {
          next += ch;
        } else {
          const idx = Math.floor((now * 0.055 + i * 7) % DECODE_CHARS.length);
          next += DECODE_CHARS[idx];
        }
      }

      setDisplay(next);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [text, durationMs]);

  useEffect(() => {
    runDecode();
    return () => cancelAnimationFrame(rafRef.current);
  }, [runDecode, triggerKey]);

  return (
    <span
      onMouseEnter={scrambleOnHover ? runDecode : undefined}
      className={className}
      aria-label={text}
    >
      {display}
    </span>
  );
};

// Word-by-word masked headline reveal
interface MaskedHeadlineProps {
  text: string;
  triggerKey?: string | number;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export const MaskedHeadline: React.FC<MaskedHeadlineProps> = ({
  text,
  triggerKey,
  as: Tag = 'h1',
  className = '',
}) => {
  const rootRef = useRef<HTMLHeadingElement | null>(null);
  const words = text.split(' ');

  useEffect(() => {
    const el = rootRef.current;
    if (!el || prefersReducedMotion()) return;

    const wordNodes = el.querySelectorAll('[data-mask-word]');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        wordNodes,
        { yPercent: 118, rotateZ: 2.5, opacity: 0 },
        {
          yPercent: 0,
          rotateZ: 0,
          opacity: 1,
          duration: 0.86,
          stagger: 0.048,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );
    }, el);

    return () => ctx.revert();
  }, [text, triggerKey]);

  return (
    <Tag ref={rootRef} className={className} aria-label={text}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-top mr-[0.26em] pb-[0.06em]"
        >
          <span
            data-mask-word
            className="inline-block will-change-transform origin-bottom-left"
          >
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
};

// Animated numeric counter for ledger metrics
interface OdometerNumberProps {
  value: number;
  triggerKey?: string | number;
  className?: string;
}

export const OdometerNumber: React.FC<OdometerNumberProps> = ({
  value,
  triggerKey,
  className = '',
}) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = String(value);
      prevValueRef.current = value;
      return;
    }

    const fromVal = prevValueRef.current === value ? 0 : prevValueRef.current;
    const obj = { val: fromVal };
    const tween = gsap.to(obj, {
      val: value,
      duration: 0.9,
      ease: 'expo.out',
      onUpdate: () => {
        if (el) el.textContent = String(Math.round(obj.val));
      },
      onComplete: () => {
        prevValueRef.current = value;
      },
    });

    gsap.fromTo(
      el,
      { y: 10, opacity: 0.45 },
      { y: 0, opacity: 1, duration: 0.55, ease: 'expo.out', clearProps: 'transform,opacity' }
    );

    return () => {
      tween.kill();
    };
  }, [value, triggerKey]);

  return (
    <span ref={spanRef} className={`inline-block tabular-nums ${className}`}>
      {value}
    </span>
  );
};

// Pointer-tracking surface with optional 3D tilt and corner brackets
interface SpotlightSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  dark?: boolean;
  tilt?: boolean;
  reticle?: boolean;
  as?: 'div' | 'article' | 'section';
}

export const SpotlightSurface: React.FC<SpotlightSurfaceProps> = ({
  dark = false,
  tilt = false,
  reticle = false,
  as = 'div',
  className = '',
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);

    if (tilt && e.pointerType === 'mouse' && !prefersReducedMotion()) {
      const nx = x / rect.width - 0.5;
      const ny = y / rect.height - 0.5;
      gsap.to(el, {
        rotateY: nx * 5.2,
        rotateX: -ny * 4.2,
        y: -3,
        transformPerspective: 950,
        duration: 0.35,
        ease: 'expo.out',
        overwrite: 'auto',
      });
    }

    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tilt && !prefersReducedMotion()) {
      gsap.to(e.currentTarget, {
        rotateY: 0,
        rotateX: 0,
        y: 0,
        duration: 0.55,
        ease: 'expo.out',
        overwrite: 'auto',
      });
    }
    onPointerLeave?.(e);
  };

  const Component = as as React.ElementType;
  const cornerColor = dark ? 'border-[#7EB2D8]' : 'border-[#0F2438]/70';

  return (
    <Component
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`spotlight-card ${dark ? 'spotlight-card-dark' : ''} ${className}`}
      {...rest}
    >
      {reticle && (
        <>
          <span
            aria-hidden="true"
            className={`reticle-corner top-2 left-2 border-t-2 border-l-2 ${cornerColor} -translate-x-1 -translate-y-1`}
          />
          <span
            aria-hidden="true"
            className={`reticle-corner top-2 right-2 border-t-2 border-r-2 ${cornerColor} translate-x-1 -translate-y-1`}
          />
          <span
            aria-hidden="true"
            className={`reticle-corner bottom-2 left-2 border-b-2 border-l-2 ${cornerColor} -translate-x-1 translate-y-1`}
          />
          <span
            aria-hidden="true"
            className={`reticle-corner bottom-2 right-2 border-b-2 border-r-2 ${cornerColor} translate-x-1 translate-y-1`}
          />
        </>
      )}
      {children}
    </Component>
  );
};

// Magnetic button with optional rolling hover label
interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  rollLabel?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 10,
  rollLabel,
  className = '',
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}) => {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse' || prefersReducedMotion() || !btnRef.current)
      return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    gsap.to(btnRef.current, {
      x: dx * strength,
      y: dy * strength,
      scale: 1.02,
      duration: 0.28,
      ease: 'expo.out',
      overwrite: 'auto',
    });
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    if (!btnRef.current || prefersReducedMotion()) return;
    gsap.to(btnRef.current, {
      x: 0,
      y: 0,
      scale: 1,
      duration: 0.55,
      ease: 'elastic.out(1, 0.55)',
      overwrite: 'auto',
    });
  };

  const isFullWidth = className.includes('w-full');
  const innerLayout = isFullWidth
    ? 'w-full flex items-center justify-between gap-3'
    : 'inline-flex items-center justify-center gap-2';

  return (
    <button
      ref={btnRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`kinetic-roll-trigger will-change-transform ${className}`}
      {...rest}
    >
      {rollLabel ? (
        <span className={`kinetic-roll-clip ${isFullWidth ? 'w-full' : ''}`}>
          <span className={`kinetic-roll-primary ${innerLayout}`}>
            {children}
          </span>
          <span
            className={`kinetic-roll-clone ${innerLayout}`}
            aria-hidden="true"
          >
            {children}
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};

// Horizontal scrolling ticker band
interface KineticMarqueeProps {
  items: string[];
}

export const KineticMarquee: React.FC<KineticMarqueeProps> = ({ items }) => {
  const doubled = [...items, ...items];
  return (
    <div
      data-kinetic-marquee
      aria-hidden="true"
      className="kinetic-marquee-wrap relative overflow-hidden bg-[#0B1C2C] border-b border-[#1B354F] py-2.5 select-none"
    >
      <div className="kinetic-marquee-track items-center gap-8 font-mono text-[11px] font-semibold tracking-wider text-[#7EB2D8]/90 uppercase">
        {doubled.map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center gap-8 shrink-0">
            <span className={idx % 2 === 0 ? 'text-[#F2ECDD]/90' : 'text-[#7EB2D8]'}>
              {item}
            </span>
            <span className="text-[#7EB2D8]/40">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
};

// Scroll-triggered horizontal divider rule
interface ScrollRuleProps {
  className?: string;
}

export const ScrollRule: React.FC<ScrollRuleProps> = ({ className = '' }) => {
  const lineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = lineRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        }
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={lineRef}
      aria-hidden="true"
      className={`h-px bg-[#0F2438]/25 origin-left will-change-transform ${className}`}
    />
  );
};
