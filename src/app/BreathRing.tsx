"use client";

import { useEffect, useRef } from "react";

interface BreathRingProps {
  size: number;
  phase: "idle" | "in" | "out" | "hold" | "done";
  durationMs: number;
  breathIndex: number;
  totalBreaths: number;
}

const CIRCUMFERENCE = 2 * Math.PI * 110;
const INNER_CIRCUMFERENCE = 2 * Math.PI * 90;

export default function BreathRing({
  size,
  phase,
  durationMs,
  breathIndex,
  totalBreaths,
}: BreathRingProps) {
  const progressRef = useRef<SVGCircleElement>(null);
  const innerRef = useRef<SVGCircleElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (phase === "idle" || phase === "done" || phase === "hold") {
      if (progressRef.current) {
        progressRef.current.style.strokeDashoffset = String(CIRCUMFERENCE);
      }
      cancelAnimationFrame(rafRef.current);
      return;
    }

    startTimeRef.current = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const rawProgress = Math.min(elapsed / durationMs, 1);
      const progress = easeInOutCubic(rawProgress);

      if (progressRef.current) {
        const offset = CIRCUMFERENCE * (1 - progress);
        progressRef.current.style.strokeDashoffset = String(offset);
      }

      if (innerRef.current) {
        const scale = phase === "in" ? 1 + progress * 0.4 : 1.4 - progress * 0.4;
        innerRef.current.style.transform = `scale(${scale})`;
      }

      if (glowRef.current) {
        const glowOpacity = phase === "in" ? 0.1 + progress * 0.3 : 0.4 - progress * 0.3;
        glowRef.current.style.opacity = String(glowOpacity);
        const glowScale = phase === "in" ? 1 + progress * 0.5 : 1.5 - progress * 0.5;
        glowRef.current.style.transform = `scale(${glowScale})`;
      }

      if (rawProgress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, durationMs]);

  const isActive = phase === "in" || phase === "out";
  const arcColor = phase === "in" ? "#5eead4" : "#5eead4";
  const arcOpacity = phase === "in" ? 0.9 : 0.6;

  const breathDots = Array.from({ length: totalBreaths }, (_, i) => {
    const completed = i < breathIndex;
    const current = i === breathIndex && isActive;
    return { completed, current };
  });

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 240 240"
        className="absolute"
        style={{ transform: "rotate(-90deg)" }}
      >
        {/* Outer track */}
        <circle
          cx="120"
          cy="120"
          r="110"
          fill="none"
          stroke="rgba(94, 234, 212, 0.08)"
          strokeWidth="2"
        />

        {/* Progress arc */}
        <circle
          ref={progressRef}
          cx="120"
          cy="120"
          r="110"
          fill="none"
          stroke={arcColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE}
          style={{
            opacity: isActive ? arcOpacity : 0,
            transition: "opacity 0.3s",
          }}
        />

        {/* Inner breathing circle track */}
        <circle
          cx="120"
          cy="120"
          r="90"
          fill="none"
          stroke="rgba(94, 234, 212, 0.04)"
          strokeWidth="1"
        />
      </svg>

      {/* Glow layer */}
      <div
        ref={glowRef}
        className="absolute rounded-full"
        style={{
          width: size * 0.55,
          height: size * 0.55,
          background: "radial-gradient(circle, rgba(94, 234, 212, 0.12) 0%, transparent 70%)",
          opacity: 0.1,
          transformOrigin: "center",
        }}
      />

      {/* Inner breathing circle */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 240 240"
        className="absolute"
      >
        <circle
          ref={innerRef}
          cx="120"
          cy="120"
          r="50"
          fill="rgba(94, 234, 212, 0.04)"
          stroke="rgba(94, 234, 212, 0.2)"
          strokeWidth="1.5"
          style={{
            transformOrigin: "120px 120px",
            transition: phase === "idle" ? "transform 0.5s" : "none",
          }}
        />
        {/* Center dot */}
        <circle
          cx="120"
          cy="120"
          r="4"
          fill="#5eead4"
          style={{
            opacity: isActive || phase === "done" ? 0.8 : 0.2,
            transition: "opacity 0.5s",
          }}
        />
      </svg>

      {/* Breath progress dots */}
      {totalBreaths > 0 && (
        <div
          className="absolute flex gap-3"
          style={{ bottom: -(size * 0.1) }}
        >
          {breathDots.map((dot, i) => (
            <div
              key={i}
              className="rounded-full"
              style={{
                width: 6,
                height: 6,
                backgroundColor: dot.completed
                  ? "#5eead4"
                  : dot.current
                  ? "rgba(94, 234, 212, 0.6)"
                  : "rgba(94, 234, 212, 0.15)",
                transition: "background-color 0.5s",
                boxShadow: dot.completed ? "0 0 6px rgba(94, 234, 212, 0.4)" : "none",
              }}
            />
          ))}
        </div>
      )}

      {/* Direction indicator - arrow-like visual */}
      {isActive && (
        <div
          className="absolute"
          style={{
            top: size * 0.12,
            animation: "fade-in-slow 0.5s ease-out",
          }}
        >
          <svg width="20" height="12" viewBox="0 0 20 12">
            <path
              d={phase === "in" ? "M2 10 L10 3 L18 10" : "M2 3 L10 10 L18 3"}
              fill="none"
              stroke="rgba(94, 234, 212, 0.4)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
