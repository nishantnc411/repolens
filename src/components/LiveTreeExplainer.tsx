"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GuidedTourStep } from "@/types/repolens";

interface LiveTreeExplainerProps {
  treePaths: string[];
  guidedTour: GuidedTourStep[];
}

interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  children: TreeNode[];
}

interface MutableTreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  childrenMap: Map<string, MutableTreeNode>;
}

function normalizePath(rawPath: string): string {
  return rawPath.trim().replace(/^\/+|\/+$/g, "");
}

function buildNestedTree(
  treePaths: string[],
  guidedTour: GuidedTourStep[]
): TreeNode[] {
  const rootMap = new Map<string, MutableTreeNode>();

  const ensurePath = (rawPath: string, forceFolder = false) => {
    const clean = normalizePath(rawPath);
    if (!clean) return;
    const parts = clean.split("/").filter(Boolean);
    let currentMap = rootMap;
    let builtPath = "";

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      builtPath = builtPath ? `${builtPath}/${part}` : part;
      const isLast = i === parts.length - 1;
      const shouldBeFolder = !isLast || forceFolder;

      let existing = currentMap.get(part);
      if (!existing) {
        existing = {
          name: part,
          path: builtPath,
          isFolder: shouldBeFolder,
          childrenMap: new Map(),
        };
        currentMap.set(part, existing);
      } else if (shouldBeFolder) {
        existing.isFolder = true;
      }

      currentMap = existing.childrenMap;
    }
  };

  for (const p of treePaths) {
    ensurePath(p, false);
  }

  for (const step of guidedTour) {
    const clean = normalizePath(step.path);
    if (!clean) continue;
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(clean);
    ensurePath(clean, !hasExtension);
  }

  const finalize = (map: Map<string, MutableTreeNode>): TreeNode[] =>
    Array.from(map.values())
      .map((node) => ({
        name: node.name,
        path: node.path,
        isFolder: node.isFolder,
        children: finalize(node.childrenMap),
      }))
      .sort((a, b) => {
        if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

  return finalize(rootMap);
}

function collectAncestorFolders(paths: string[]): Set<string> {
  const expanded = new Set<string>();
  for (const raw of paths) {
    const clean = normalizePath(raw);
    const parts = clean.split("/").filter(Boolean);
    let current = "";
    for (let i = 0; i < parts.length; i++) {
      current = current ? `${current}/${parts[i]}` : parts[i];
      if (i < parts.length - 1) {
        expanded.add(current);
      }
    }
  }
  return expanded;
}

export default function LiveTreeExplainer({
  treePaths,
  guidedTour,
}: LiveTreeExplainerProps) {
  const steps = guidedTour;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const treeNodes = useMemo(
    () => buildNestedTree(treePaths, steps),
    [treePaths, steps]
  );

  const tourIndexByPath = useMemo(() => {
    const map = new Map<string, number>();
    steps.forEach((step, idx) => {
      const clean = normalizePath(step.path).toLowerCase();
      if (clean && !map.has(clean)) {
        map.set(clean, idx);
      }
    });
    return map;
  }, [steps]);

  const initialExpanded = useMemo(() => {
    const tourAncestors = collectAncestorFolders(steps.map((s) => s.path));
    for (const node of treeNodes) {
      if (node.isFolder) {
        tourAncestors.add(node.path);
      }
    }
    return tourAncestors;
  }, [steps, treeNodes]);

  const [expandedFolders, setExpandedFolders] =
    useState<Set<string>>(initialExpanded);

  const nodeRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    setCurrentIndex(0);
    setIsPlaying(false);
    setExpandedFolders(initialExpanded);
  }, [initialExpanded]);

  const activeStep = steps[currentIndex];
  const activePathLower = activeStep
    ? normalizePath(activeStep.path).toLowerCase()
    : "";

  useEffect(() => {
    if (!activeStep) return;
    const ancestors = collectAncestorFolders([activeStep.path]);
    setExpandedFolders((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const folder of ancestors) {
        if (!next.has(folder)) {
          next.add(folder);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [activeStep]);

  useEffect(() => {
    if (!activePathLower) return;
    const el = nodeRefs.current.get(activePathLower);
    if (el) {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activePathLower]);

  useEffect(() => {
    if (!isPlaying || steps.length <= 1) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % steps.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [isPlaying, steps.length, currentIndex]);

  if (!steps.length) {
    return (
      <div className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-muted)] backdrop-blur-md">
        No guided tour steps were generated for this repository.
      </div>
    );
  }

  const progressPercent = ((currentIndex + 1) / steps.length) * 100;

  function toggleFolder(folderPath: string) {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) {
        next.delete(folderPath);
      } else {
        next.add(folderPath);
      }
      return next;
    });
  }

  function handlePrev() {
    setCurrentIndex((prev) => (prev - 1 + steps.length) % steps.length);
  }

  function handleNext() {
    setCurrentIndex((prev) => (prev + 1) % steps.length);
  }

  function renderTreeNodes(nodes: TreeNode[], depth = 0) {
    return nodes.map((node) => {
      const lowerPath = node.path.toLowerCase();
      const tourIdx = tourIndexByPath.get(lowerPath);
      const isTourNode = tourIdx !== undefined;
      const isActive = lowerPath === activePathLower;
      const isExpanded = expandedFolders.has(node.path);

      return (
        <div key={node.path} className="select-none">
          <div
            className="relative flex items-center"
            style={{ paddingLeft: `${depth * 14}px` }}
          >
            {depth > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 top-0 border-l border-[var(--border-subtle)]"
                style={{ left: `${(depth - 1) * 14 + 8}px` }}
              />
            )}

            <button
              ref={(el) => {
                if (el) {
                  nodeRefs.current.set(lowerPath, el);
                } else {
                  nodeRefs.current.delete(lowerPath);
                }
              }}
              type="button"
              onClick={() => {
                if (isTourNode) {
                  setCurrentIndex(tourIdx);
                }
                if (node.isFolder) {
                  toggleFolder(node.path);
                }
              }}
              className={[
                "group my-0.5 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-all duration-300",
                isActive
                  ? "border border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)] shadow-[0_0_18px_var(--accent-primary-soft)]"
                  : isTourNode
                    ? "cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary-border)]"
                    : "border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              <span className="flex min-w-0 items-center gap-2">
                {node.isFolder ? (
                  <span className="font-mono text-[10px] text-[var(--accent-primary)]">
                    {isExpanded ? "▾" : "▸"}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-[var(--accent-flow)]">
                    ·
                  </span>
                )}

                <span
                  className={[
                    "truncate font-mono",
                    isActive ? "font-semibold" : "",
                  ].join(" ")}
                >
                  {node.name}
                </span>
              </span>

              <span className="flex shrink-0 items-center gap-1.5">
                {isActive && (
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-flow)] opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent-flow)]" />
                  </span>
                )}
                {isTourNode && (
                  <span
                    className={[
                      "inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold",
                      isActive
                        ? "bg-[var(--accent-primary)] text-[var(--btn-text)]"
                        : "bg-[var(--bg-surface)] text-[var(--accent-primary-text)]",
                    ].join(" ")}
                  >
                    {tourIdx + 1}
                  </span>
                )}
              </span>
            </button>
          </div>

          {node.isFolder && isExpanded && node.children.length > 0 && (
            <div className="relative">
              {renderTreeNodes(node.children, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  }

  return (
    <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md">
      {/* Top Header & Guided Tour Controls */}
      <div className="mb-5 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary-text)]">
            Blueprint Walkthrough
          </span>
          <h3 className="mt-0.5 text-base font-semibold text-[var(--text-primary)]">
            Live Animated Project Tree Explainer
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Click any highlighted node or press Play for a 4-second guided tour
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold shadow-md transition-all duration-200 hover:brightness-110"
            style={{
              background: isPlaying
                ? "var(--accent-flow-soft)"
                : "linear-gradient(135deg, var(--btn-from), var(--btn-to))",
              color: isPlaying ? "var(--accent-flow-text)" : "var(--btn-text)",
              border: isPlaying
                ? "1px solid var(--accent-flow-border)"
                : "1px solid transparent",
            }}
          >
            <span>{isPlaying ? "❚❚ Pause" : "▶ Play Guided Tour"}</span>
          </button>

          <div className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Step Progress Bar */}
      <div className="mb-5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono font-semibold text-[var(--accent-primary-text)]">
            Step {currentIndex + 1} of {steps.length}
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {isPlaying ? "Auto-advancing every 4s" : "Manual exploration"}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-inset)]">
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${progressPercent}%`,
              background:
                "linear-gradient(90deg, var(--accent-primary), var(--accent-flow))",
            }}
          />
        </div>
      </div>

      {/* Split Panels */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 lg:col-span-5">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            <span>Repository Tree</span>
            <span className="text-[var(--accent-flow-text)]">
              {steps.length} stops
            </span>
          </div>

          <div className="max-h-[380px] overflow-y-auto pr-1">
            {renderTreeNodes(treeNodes)}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 lg:col-span-7">
          <div key={activeStep.stepNumber} className="animate-fade-slide space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent-primary-text)]">
                Step {currentIndex + 1}
              </span>
              <code className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]">
                {activeStep.path}
              </code>
            </div>

            <div>
              <h4 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {activeStep.title}
              </h4>
              <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">
                {activeStep.simpleExplanation}
              </p>
            </div>

            {activeStep.analogy && (
              <div className="rounded-xl border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] p-4">
                <div className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-flow-text)]">
                  Real-World Analogy
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                  {activeStep.analogy}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-primary-text)] transition hover:brightness-110"
            >
              <span>Next in Flow →</span>
              <span className="font-mono text-[var(--text-primary)]">
                {activeStep.connectsTo}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              {steps.map((step, idx) => (
                <button
                  key={`${step.path}-${idx}`}
                  type="button"
                  aria-label={`Jump to step ${idx + 1}`}
                  onClick={() => setCurrentIndex(idx)}
                  className={[
                    "h-2 rounded-full transition-all duration-300",
                    idx === currentIndex
                      ? "w-6 bg-[var(--accent-primary)]"
                      : "w-2 bg-slate-500/40 hover:bg-[var(--accent-primary-border)]",
                  ].join(" ")}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
