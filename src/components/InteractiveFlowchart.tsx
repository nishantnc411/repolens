"use client";

import { useEffect, useState } from "react";
import type { FetchedFile, FlowNodeItem } from "@/types/repolens";

interface InteractiveFlowchartProps {
  flowNodes: FlowNodeItem[];
  fetchedFiles?: FetchedFile[];
  onInspectFile?: (filePath: string) => void;
}

function LayerSvgIcon({ layer, active }: { layer: string; active: boolean }) {
  const lower = layer.toLowerCase();
  const stroke = active ? "var(--accent-primary)" : "var(--accent-flow)";

  if (lower.includes("entry") || lower.includes("client") || lower.includes("ui")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <rect
          x="3"
          y="4"
          width="18"
          height="14"
          rx="3"
          stroke={stroke}
          strokeWidth="1.8"
        />
        <path
          d="M 8 20 L 16 20 M 12 18 L 12 20"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes("route") || lower.includes("api") || lower.includes("gateway")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <circle cx="6" cy="6" r="2.5" stroke={stroke} strokeWidth="1.8" />
        <circle cx="18" cy="12" r="2.5" stroke={stroke} strokeWidth="1.8" />
        <circle cx="6" cy="18" r="2.5" stroke={stroke} strokeWidth="1.8" />
        <path
          d="M 8.5 7 L 15.5 11 M 8.5 17 L 15.5 13"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes("output") || lower.includes("response")) {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <path
          d="M 5 12 L 19 12 M 13 6 L 19 12 L 13 18"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="3"
        stroke={stroke}
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="2.5" fill={stroke} />
    </svg>
  );
}

function HorizontalConnector({ active }: { active: boolean }) {
  return (
    <div className="hidden shrink-0 items-center md:flex">
      <svg
        viewBox="0 0 48 24"
        className="h-6 w-11 overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M 2 12 L 40 12"
          fill="none"
          stroke={active ? "var(--accent-primary)" : "var(--border-card)"}
          strokeWidth={active ? "2.4" : "1.8"}
          strokeDasharray="5 4"
          className="animate-svg-dash"
        />
        <path
          d="M 35 7 L 43 12 L 35 17"
          fill="none"
          stroke={active ? "var(--accent-primary)" : "var(--accent-flow)"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          r={active ? "3.8" : "2.6"}
          fill={active ? "var(--accent-primary)" : "var(--accent-flow)"}
        >
          <animateMotion
            dur={active ? "0.9s" : "2.1s"}
            repeatCount="indefinite"
            path="M 2 12 L 40 12"
          />
        </circle>
      </svg>
    </div>
  );
}

function VerticalConnector({ active }: { active: boolean }) {
  return (
    <div className="flex justify-center py-1 md:hidden">
      <svg
        viewBox="0 0 24 32"
        className="h-7 w-6 overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M 12 2 L 12 25"
          fill="none"
          stroke={active ? "var(--accent-primary)" : "var(--border-card)"}
          strokeWidth={active ? "2.4" : "1.8"}
          strokeDasharray="5 4"
          className="animate-svg-dash"
        />
        <path
          d="M 7 20 L 12 27 L 17 20"
          fill="none"
          stroke={active ? "var(--accent-primary)" : "var(--accent-flow)"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          r={active ? "3.5" : "2.5"}
          fill={active ? "var(--accent-primary)" : "var(--accent-flow)"}
        >
          <animateMotion
            dur={active ? "0.9s" : "2.1s"}
            repeatCount="indefinite"
            path="M 12 2 L 12 25"
          />
        </circle>
      </svg>
    </div>
  );
}

export default function InteractiveFlowchart({
  flowNodes,
  fetchedFiles = [],
  onInspectFile,
}: InteractiveFlowchartProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    setSelectedIndex(0);
    setSimulating(false);
  }, [flowNodes]);

  useEffect(() => {
    if (!simulating || flowNodes.length <= 1) return;

    const timer = setInterval(() => {
      setSelectedIndex((prev) => {
        if (prev >= flowNodes.length - 1) {
          setSimulating(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1400);

    return () => clearInterval(timer);
  }, [simulating, flowNodes.length]);

  if (!flowNodes.length) {
    return null;
  }

  const activeNode = flowNodes[selectedIndex] ?? flowNodes[0];

  function handleSimulate() {
    if (simulating) {
      setSimulating(false);
      return;
    }
    setSelectedIndex(0);
    setSimulating(true);
  }

  function findMatchingFetchedFile(fileRef: string): string | null {
    const cleanRef = fileRef.replace(/^\/+|\/+$/g, "").toLowerCase();
    const exact = fetchedFiles.find((f) => f.path.toLowerCase() === cleanRef);
    if (exact) return exact.path;
    const partial = fetchedFiles.find(
      (f) =>
        f.path.toLowerCase().includes(cleanRef) ||
        cleanRef.includes(f.path.toLowerCase())
    );
    return partial?.path ?? null;
  }

  const matchedFile = findMatchingFetchedFile(activeNode.fileRef);

  return (
    <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md">
      {/* Header + Simulate Request Button */}
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary-text)]">
              Data-Flow Blueprint
            </span>
            <span className="rounded-full border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent-flow-text)]">
              {flowNodes.length} hops
            </span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
            Interactive Request &amp; Architecture Flowchart
          </h3>
        </div>

        <button
          type="button"
          onClick={handleSimulate}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-md transition-all duration-200 hover:brightness-110"
          style={{
            background: simulating
              ? "var(--accent-flow-soft)"
              : "linear-gradient(135deg, var(--btn-from), var(--btn-to))",
            color: simulating ? "var(--accent-flow-text)" : "var(--btn-text)",
            border: simulating
              ? "1px solid var(--accent-flow-border)"
              : "1px solid transparent",
          }}
        >
          <span>{simulating ? "■ Stop Simulation" : "⚡ Simulate Request"}</span>
        </button>
      </div>

      {/* Live Status Ticker */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={[
              "h-2.5 w-2.5 rounded-full",
              simulating ? "animate-ping" : "",
            ].join(" ")}
            style={{ backgroundColor: "var(--accent-flow)" }}
          />
          <span className="font-mono font-semibold text-[var(--accent-primary-text)]">
            Hop {selectedIndex + 1}/{flowNodes.length}:
          </span>
          <span className="text-[var(--text-secondary)]">
            {activeNode.role}
          </span>
        </div>

        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          Click any node to inspect
        </span>
      </div>

      {/* Connected Architectural Nodes */}
      <div className="flex flex-col items-stretch md:flex-row md:items-center md:justify-between md:overflow-x-auto md:py-2">
        {flowNodes.map((node, idx) => {
          const isActive = idx === selectedIndex;
          const isPassed = simulating && idx < selectedIndex;

          return (
            <div
              key={`${node.id}-${idx}`}
              className="flex flex-col items-stretch md:min-w-0 md:flex-1 md:flex-row md:items-center"
            >
              <button
                type="button"
                onClick={() => {
                  setSimulating(false);
                  setSelectedIndex(idx);
                }}
                className={[
                  "group relative flex w-full flex-col rounded-xl border p-3.5 text-left transition-all duration-300",
                  isActive
                    ? "scale-[1.02] border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] shadow-[0_0_24px_var(--accent-primary-soft)]"
                    : isPassed
                      ? "border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--accent-primary-border)]",
                ].join(" ")}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                    <LayerSvgIcon layer={node.layer} active={isActive} />
                  </div>
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--text-muted)]">
                    {node.layer}
                  </span>
                </div>

                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {node.label}
                </div>
                <div className="mt-1 truncate font-mono text-[10px] text-[var(--accent-primary-text)]">
                  {node.fileRef}
                </div>
              </button>

              {idx < flowNodes.length - 1 && (
                <>
                  <HorizontalConnector
                    active={simulating && idx === selectedIndex}
                  />
                  <VerticalConnector
                    active={simulating && idx === selectedIndex}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Node Inspection Bar */}
      <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {activeNode.label}
            </span>
            <code className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--accent-primary-text)]">
              {activeNode.fileRef}
            </code>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {activeNode.role}
          </p>
        </div>

        {onInspectFile && matchedFile && (
          <button
            type="button"
            onClick={() => onInspectFile(matchedFile)}
            className="shrink-0 rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--accent-primary-text)] transition hover:brightness-110"
          >
            Inspect {matchedFile} →
          </button>
        )}
      </div>
    </section>
  );
}
