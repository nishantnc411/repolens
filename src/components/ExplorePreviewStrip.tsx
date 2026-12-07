"use client";

import { useState } from "react";

type PreviewId = "tree" | "inspector" | "ask";

const PREVIEW_CARDS: Array<{
  id: PreviewId;
  title: string;
  subtitle: string;
  tag: string;
}> = [
  {
    id: "tree",
    title: "Animated File Tree",
    subtitle: "Guided step-by-step tour with real-world analogies",
    tag: "01 // TOUR",
  },
  {
    id: "inspector",
    title: "Code & Flow Simulator",
    subtitle: "Inspect real source files & animate request hops",
    tag: "02 // FLOW",
  },
  {
    id: "ask",
    title: "Ask Repo AI",
    subtitle: "Instant Q&A grounded in actual repository code",
    tag: "03 // ASK",
  },
];

export default function ExplorePreviewStrip() {
  const [activePreview, setActivePreview] = useState<PreviewId>("tree");

  return (
    <section className="mx-auto mt-10 max-w-5xl space-y-5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary-text)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
          <span>Explore RepoLens</span>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          Hover or click a card to preview
        </span>
      </div>

      {/* 3 Interactive Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PREVIEW_CARDS.map((card) => {
          const isActive = activePreview === card.id;

          return (
            <button
              key={card.id}
              type="button"
              onMouseEnter={() => setActivePreview(card.id)}
              onClick={() => setActivePreview(card.id)}
              className={[
                "group rounded-2xl border p-5 text-left backdrop-blur-md transition-all duration-300",
                isActive
                  ? "-translate-y-0.5 border-[var(--accent-primary-border)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]"
                  : "border-[var(--border-card)] bg-[var(--bg-card)] hover:border-[var(--accent-primary-border)]",
              ].join(" ")}
            >
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={[
                    "rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold",
                    isActive
                      ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]",
                  ].join(" ")}
                >
                  {card.tag}
                </span>
                <span
                  className={[
                    "h-2 w-2 rounded-full transition-all",
                    isActive
                      ? "bg-[var(--accent-flow)] shadow-[0_0_10px_var(--accent-flow)]"
                      : "bg-slate-600/50",
                  ].join(" ")}
                />
              </div>

              <h3
                className={[
                  "text-sm font-semibold transition-colors",
                  isActive
                    ? "text-[var(--accent-primary-text)]"
                    : "text-[var(--text-primary)]",
                ].join(" ")}
              >
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                {card.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Mini-Preview Stage */}
      <div className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] backdrop-blur-md">
        {activePreview === "tree" && (
          <div
            key="tree-preview"
            className="animate-fade-slide grid grid-cols-1 gap-4 md:grid-cols-12"
          >
            <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 font-mono text-xs md:col-span-5">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span className="text-[var(--accent-primary)]">▸</span>
                <span>src/</span>
              </div>
              <div className="ml-4 flex items-center justify-between rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2.5 py-1.5 text-[var(--text-primary)]">
                <span>index.ts</span>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-flow)] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-flow)]" />
                </span>
              </div>
              <div className="ml-4 px-2.5 py-1 text-[var(--text-muted)]">
                router.ts
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 md:col-span-7">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent-primary-text)]">
                  Step 1 of 5 · src/index.ts
                </span>
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  The Front Door (Request Entry)
                </h4>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Receives incoming requests and hands them to the internal
                  router cleanly with minimal overhead.
                </p>
              </div>
              <div className="mt-3 rounded-lg border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-3 py-2 text-xs text-[var(--accent-flow-text)]">
                Analogy: Like a concierge greeting guests and directing them to
                the right floor.
              </div>
            </div>
          </div>
        )}

        {activePreview === "inspector" && (
          <div
            key="inspector-preview"
            className="animate-fade-slide grid grid-cols-1 gap-4 md:grid-cols-12"
          >
            <div className="space-y-2 md:col-span-4">
              <div className="rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]">
                src/app/api/analyze/route.ts
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-muted)]">
                package.json
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-muted)]">
                README.md
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3.5 md:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="font-mono text-[11px] text-amber-300">
                  route.ts
                </span>
                <div className="flex gap-1.5">
                  <span className="rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                    Explain This File Simply
                  </span>
                  <span className="rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
                    Suggest Improvements
                  </span>
                </div>
              </div>
              <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-300">
{`export async function POST(request: Request) {
  const context = await fetchGitHubRepoContext(repoUrl);
  return NextResponse.json(await analyzeRepository(context));
}`}
              </pre>
            </div>
          </div>
        )}

        {activePreview === "ask" && (
          <div
            key="ask-preview"
            className="animate-fade-slide space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4"
          >
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1 text-[11px] font-medium text-[var(--accent-primary-text)]">
                How does the main feature work?
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-[11px] text-[var(--text-secondary)]">
                How do I run this locally?
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-[11px] text-[var(--text-secondary)]">
                What should I improve first?
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              The main flow starts in{" "}
              <code className="font-mono text-[var(--accent-primary-text)]">
                src/index.ts
              </code>
              , validates incoming inputs, and dispatches handlers in parallel
              with automatic fallback protection.
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
