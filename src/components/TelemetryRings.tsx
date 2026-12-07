"use client";

import type { RepoTelemetry } from "@/types/repolens";

interface TelemetryRingsProps {
  telemetry: RepoTelemetry;
}

function CircularGauge({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2">
      <svg viewBox="0 0 48 48" className="h-11 w-11 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="4.5"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 700ms ease-out" }}
        />
      </svg>
      <div>
        <div className="font-mono text-sm font-bold text-[var(--text-primary)]">
          {clamped}%
        </div>
        <div className="text-[11px] font-medium text-[var(--text-muted)]">
          {label}
        </div>
      </div>
    </div>
  );
}

export default function TelemetryRings({ telemetry }: TelemetryRingsProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <CircularGauge
        label="Modularity"
        value={telemetry.modularity}
        color="var(--accent-primary)"
      />
      <CircularGauge
        label="Beginner Clarity"
        value={telemetry.clarity}
        color="var(--accent-flow)"
      />
      <CircularGauge
        label="Setup Ease"
        value={telemetry.setupEase}
        color="var(--accent-primary)"
      />

      <div className="rounded-xl border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-3.5 py-2">
        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-flow-text)]">
          Pattern Detected
        </div>
        <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
          {telemetry.pattern}
        </div>
      </div>
    </div>
  );
}
