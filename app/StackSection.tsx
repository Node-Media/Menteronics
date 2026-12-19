'use client';

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import React, { useRef, useState } from 'react';

export type StackStep = { title: string; description: string };

const ACCENT = '#ff5757';
const EASE = [0.65, 0, 0.35, 1] as const;
// Maps a flat square drawing (centred on 0,0) onto the isometric top face.
const ISO = 'matrix(0.866 0.5 -0.866 0.5 0 0)';
const clamp = (v: number) => Math.min(1, Math.max(0, v));

// One drawing per step, in the same order as the steps.
const GLYPHS: React.ReactNode[] = [
  // Frameworks: browser window
  <>
    <rect x="-48" y="-40" width="96" height="80" rx="8" />
    <path d="M-48 -22H48M-12 -4L-28 10L-12 24M12 -4L28 10L12 24" />
  </>,
  // Responsive: desktop and phone
  <>
    <rect x="-52" y="-36" width="70" height="54" rx="6" />
    <path d="M-30 32H-4M-17 18V32" />
    <rect x="28" y="-20" width="28" height="56" rx="6" />
  </>,
  // Backend: database
  <>
    <ellipse cx="0" cy="-32" rx="36" ry="12" />
    <path d="M-36 -32V32C-36 39 -20 44 0 44S36 39 36 32V-32M-36 -10C-36 -3 -20 2 0 2S36 -3 36 -10M-36 11C-36 18 -20 23 0 23S36 18 36 11" />
  </>,
  // Full-stack: globe
  <>
    <circle r="44" />
    <ellipse rx="20" ry="44" />
    <path d="M-44 0H44M-38 -22H38M-38 22H38" />
  </>,
  // System design: connected services
  <>
    <rect x="-16" y="-48" width="32" height="26" rx="5" />
    <rect x="-52" y="22" width="32" height="26" rx="5" />
    <rect x="20" y="22" width="32" height="26" rx="5" />
    <path d="M0 -22V0M-36 22V0H36V22" />
  </>,
  // Mentorship: people
  <>
    <circle cx="-20" cy="-18" r="15" />
    <path d="M-48 36C-48 4 8 4 8 36" />
    <circle cx="28" cy="-8" r="11" />
    <path d="M18 14C34 4 52 14 52 36" />
  </>,
];

function Slab({ index, total, step, dark }: { index: number; total: number; step: MotionValue<number>; dark: boolean }) {
  // 0 -> 1 as this layer drops onto the stack.
  const enter = (s: number) => (index === 0 ? 1 : clamp((s - index + 0.45) / 0.6));
  const y = useTransform(step, (s) => {
    const spread = clamp((s - (total - 0.6)) / 0.5);
    const gap = 30 + spread * 18;
    const height = Math.min(Math.max(s - 0.5, 0), total - 1);
    const e = enter(s);
    return 230 + (height * gap) / 2 - index * gap - (1 - e) * (1 - e) * 120;
  });
  const opacity = useTransform(step, (s) => clamp(enter(s) * 2));
  // The layer being talked about is highlighted in brand red.
  const highlight = useTransform(step, (s): number => {
    const nearest = Math.min(total - 1, Math.max(0, Math.floor(s)));
    return nearest === index ? 1 : 0;
  });
  const glow = useSpring(highlight, { stiffness: 160, damping: 26 });
  const line = dark ? '#6b7280' : '#0a0a0a';

  return (
    <motion.g style={{ y, opacity }} strokeLinejoin="round">
      <path d="M-121 0L0 70V88L-121 18Z" fill={dark ? '#0a0a0a' : '#e5e7eb'} stroke={line} />
      <path d="M121 0L0 70V88L121 18Z" fill={dark ? '#141414' : '#f3f4f6'} stroke={line} />
      <path d="M0 -70L121 0L0 70L-121 0Z" fill={dark ? '#1a1a1a' : '#ffffff'} stroke={line} />
      <motion.g style={{ opacity: glow }}>
        <path d="M-121 0L0 70V88L-121 18Z" fill="#c8241f" stroke={line} />
        <path d="M121 0L0 70V88L121 18Z" fill="#e23b3b" stroke={line} />
        <path d="M0 -70L121 0L0 70L-121 0Z" fill={ACCENT} stroke={line} />
      </motion.g>
      <motion.g style={{ opacity: glow }}>
        <g transform={ISO} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
          {GLYPHS[index % GLYPHS.length]}
        </g>
      </motion.g>
    </motion.g>
  );
}

// Words roll up out of a mask when the step changes.
function Rolling({ text, state }: { text: string; state: 'past' | 'active' | 'next' }) {
  const y = state === 'active' ? '0%' : state === 'past' ? '-115%' : '115%';
  return (
    <>
      {text.split(' ').map((word, i) => (
        <React.Fragment key={i}>
          <span className="inline-block overflow-hidden pb-[0.12em] align-top">
            <motion.span
              className="inline-block"
              initial={false}
              animate={{ y }}
              transition={{ duration: 0.55, ease: EASE, delay: i * 0.03 + (state === 'active' ? 0.1 : 0) }}
            >
              {word}
            </motion.span>
          </span>{' '}
        </React.Fragment>
      ))}
    </>
  );
}

export default function StackSection({ id, steps, isBlackTheme }: { id: string; steps: StackStep[]; isBlackTheme: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const total = steps.length;
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // The spring is what turns jumpy wheel ticks into continuous movement.
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24, restDelta: 0.0005 });
  const step = useTransform(progress, (p) => p * total);
  const [active, setActive] = useState(0);
  useMotionValueEvent(step, 'change', (s) => setActive(Math.min(total - 1, Math.max(0, Math.floor(s)))));

  const muted = isBlackTheme ? 'text-gray-300' : 'text-gray-600';

  if (reduceMotion) {
    return (
      <section ref={ref} id={id} className="py-20">
        <div className="mx-auto max-w-3xl space-y-10 px-4">
          <h2 className="text-4xl font-black">Everything You Need to <span className="text-gradient">Succeed</span></h2>
          {steps.map((s) => (
            <div key={s.title}>
              <h3 className="text-2xl font-bold">{s.title}</h3>
              <p className={muted}>{s.description}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} id={id} className="relative" style={{ height: `${total * 80 + 100}vh` }}>
      <div className="sticky top-0 flex h-svh items-center pt-16">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div className="text-center lg:text-left">
            <h2 className="mb-6 text-sm font-semibold uppercase tracking-widest text-accent lg:mb-10">
              Everything You Need to Succeed
            </h2>
            {/* All slides share one grid cell, so the tallest sets the height. */}
            <div className="grid">
              {steps.map((s, i) => {
                const state = i === active ? 'active' : i < active ? 'past' : 'next';
                return (
                  <div key={s.title} className="[grid-area:1/1]">
                    <h3 className="mb-4 text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
                      <Rolling text={s.title} state={state} />
                    </h3>
                    <p className={`mx-auto max-w-md text-base sm:text-xl lg:mx-0 ${muted}`}>
                      <Rolling text={s.description} state={state} />
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex justify-center gap-2 lg:mt-10 lg:justify-start" aria-hidden>
              {steps.map((s, i) => (
                <Dot key={s.title} index={i} active={i === active} step={step} dark={isBlackTheme} />
              ))}
            </div>
          </div>

          <svg viewBox="-170 20 340 440" className="mx-auto h-[42svh] w-full max-w-xl lg:h-[75svh]" aria-hidden>
            {steps.map((s, i) => (
              <Slab key={s.title} index={i} total={total} step={step} dark={isBlackTheme} />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}

function Dot({ index, active, step, dark }: { index: number; active: boolean; step: MotionValue<number>; dark: boolean }) {
  const scaleX = useTransform(step, (s) => clamp(s - index));
  return (
    <motion.span
      className={`h-1.5 overflow-hidden rounded-full ${dark ? 'bg-white/20' : 'bg-black/15'}`}
      initial={false}
      animate={{ width: active ? 48 : 6 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <motion.span className="block h-full origin-left bg-accent" style={{ scaleX, opacity: active ? 1 : 0 }} />
    </motion.span>
  );
}
