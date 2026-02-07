"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import BreathRing from "./BreathRing";

type Phase =
  | "idle"
  | "jaw"
  | "inhale-1"
  | "exhale-1"
  | "inhale-2"
  | "exhale-2"
  | "inhale-3"
  | "exhale-3"
  | "done";

interface StepConfig {
  hint?: string;
  duration: number;
  breathDir?: "in" | "out";
  breathIndex?: number;
}

const STEPS: Record<Phase, StepConfig> = {
  idle: { duration: 0 },
  jaw: {
    hint: "Çeneni bırak",
    duration: 4000,
  },
  "inhale-1": {
    duration: 3000,
    breathDir: "in",
    breathIndex: 0,
  },
  "exhale-1": {
    duration: 7000,
    breathDir: "out",
    breathIndex: 0,
  },
  "inhale-2": {
    duration: 3000,
    breathDir: "in",
    breathIndex: 1,
  },
  "exhale-2": {
    hint: "Şu an güvendeyim.",
    duration: 7000,
    breathDir: "out",
    breathIndex: 1,
  },
  "inhale-3": {
    duration: 3000,
    breathDir: "in",
    breathIndex: 2,
  },
  "exhale-3": {
    hint: "Kaçmam ya da savaşmam gerekmiyor.",
    duration: 7000,
    breathDir: "out",
    breathIndex: 2,
  },
  done: { duration: 0 },
};

const SEQUENCE: Phase[] = [
  "jaw",
  "inhale-1",
  "exhale-1",
  "inhale-2",
  "exhale-2",
  "inhale-3",
  "exhale-3",
  "done",
];

function getBreathPhase(phase: Phase): "idle" | "in" | "out" | "hold" | "done" {
  const step = STEPS[phase];
  if (phase === "idle") return "idle";
  if (phase === "done") return "done";
  if (phase === "jaw") return "hold";
  if (step.breathDir === "in") return "in";
  if (step.breathDir === "out") return "out";
  return "hold";
}

function getCompletedBreaths(phase: Phase): number {
  const step = STEPS[phase];
  if (step.breathDir === "out") return step.breathIndex ?? 0;
  if (step.breathDir === "in") return step.breathIndex ?? 0;
  if (phase === "done") return 3;
  return 0;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [fadeKey, setFadeKey] = useState(0);
  const [ringSize, setRingSize] = useState(280);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const step = STEPS[phase];

  useEffect(() => {
    const updateSize = () => {
      const vmin = Math.min(window.innerWidth, window.innerHeight);
      setRingSize(Math.min(Math.max(vmin * 0.7, 240), 360));
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const startSequence = useCallback(() => {
    let idx = 0;

    const advance = () => {
      if (idx >= SEQUENCE.length) return;
      const nextPhase = SEQUENCE[idx];
      setPhase(nextPhase);
      setFadeKey((k) => k + 1);
      idx++;

      const config = STEPS[nextPhase];
      if (config.duration > 0) {
        timeoutRef.current = setTimeout(advance, config.duration);
      }
    };

    advance();
  }, []);

  const handleTap = useCallback(() => {
    if (phase === "idle" || phase === "done") {
      clearTimer();
      setPhase("idle");
      setFadeKey((k) => k + 1);
      if (phase === "idle") {
        setTimeout(() => startSequence(), 100);
      }
    }
  }, [phase, clearTimer, startSequence]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const breathPhase = getBreathPhase(phase);
  const completedBreaths = getCompletedBreaths(phase);
  const isBreathing = breathPhase === "in" || breathPhase === "out";

  return (
    <main
      className="fixed inset-0 flex flex-col items-center justify-center cursor-pointer"
      style={{ background: "#0a0a0a" }}
      onClick={handleTap}
    >
      {/* Breathing ring visualization */}
      <div
        key={`ring-${phase}`}
        style={{
          marginBottom: step.hint ? 24 : 0,
          animation: phase !== "idle" ? "fade-in-slow 0.4s ease-out" : "none",
        }}
      >
        <BreathRing
          size={ringSize}
          phase={breathPhase}
          durationMs={step.duration}
          breathIndex={completedBreaths}
          totalBreaths={isBreathing || phase === "done" ? 3 : 0}
        />
      </div>

      {/* Minimal hint text — only when needed */}
      {phase === "idle" && (
        <div
          className="flex flex-col items-center"
          style={{ animation: "fade-in 0.8s ease-out" }}
        >
          <p
            className="font-light"
            style={{
              fontSize: "1.5rem",
              color: "rgba(229, 229, 229, 0.7)",
              letterSpacing: "0.2em",
            }}
          >
            30 SANİYE
          </p>
          <p
            className="mt-2 font-light"
            style={{
              fontSize: "0.85rem",
              color: "rgba(229, 229, 229, 0.25)",
              letterSpacing: "0.1em",
            }}
          >
            dokun
          </p>
        </div>
      )}

      {step.hint && (
        <p
          key={fadeKey}
          className="font-light text-center px-8"
          style={{
            fontSize: "0.95rem",
            color: "rgba(229, 229, 229, 0.4)",
            maxWidth: 280,
            animation: "fade-in 0.6s ease-out",
            fontStyle: phase === "exhale-2" || phase === "exhale-3" ? "italic" : "normal",
          }}
        >
          {step.hint}
        </p>
      )}

      {phase === "done" && (
        <div
          className="flex flex-col items-center mt-2"
          style={{ animation: "fade-in 1s ease-out" }}
        >
          <p
            className="font-light"
            style={{
              fontSize: "0.85rem",
              color: "rgba(229, 229, 229, 0.25)",
              letterSpacing: "0.1em",
            }}
          >
            tekrarla
          </p>
        </div>
      )}

      {/* Overall progress bar — thin line at bottom */}
      {phase !== "idle" && phase !== "done" && (
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{ height: 2, background: "rgba(94, 234, 212, 0.06)" }}
        >
          <OverallProgress phase={phase} />
        </div>
      )}
    </main>
  );
}

function OverallProgress({ phase }: { phase: Phase }) {
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const startRef = useRef(performance.now());

  const phaseIndex = SEQUENCE.indexOf(phase);
  const totalDuration = SEQUENCE.reduce((sum, p) => sum + STEPS[p].duration, 0);

  const elapsedBefore = SEQUENCE.slice(0, phaseIndex).reduce(
    (sum, p) => sum + STEPS[p].duration,
    0
  );

  const currentDuration = STEPS[phase].duration;

  useEffect(() => {
    startRef.current = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startRef.current;
      const currentProgress = Math.min(elapsed / currentDuration, 1);
      const overall = (elapsedBefore + currentProgress * currentDuration) / totalDuration;

      if (ref.current) {
        ref.current.style.width = `${overall * 100}%`;
      }

      if (currentProgress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, elapsedBefore, currentDuration, totalDuration]);

  return (
    <div
      ref={ref}
      style={{
        height: "100%",
        background: "rgba(94, 234, 212, 0.35)",
        width: `${(elapsedBefore / totalDuration) * 100}%`,
      }}
    />
  );
}
