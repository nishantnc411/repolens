"use client";

import { FormEvent, MouseEvent, useEffect, useState } from "react";
import ExplorePreviewStrip from "@/components/ExplorePreviewStrip";
import HeroBlueprintSvg from "@/components/HeroBlueprintSvg";
import RepoResults from "@/components/RepoResults";
import type { AnalyzeResponse } from "@/types/repolens";

type ThemeId = "solar" | "cyber" | "daylight";

const THEMES: Array<{ id: ThemeId; label: string; dot: string }> = [
  { id: "solar", label: "Solar Blueprint", dot: "#F59E0B" },
  { id: "cyber", label: "Cyber Indigo", dot: "#22D3EE" },
  { id: "daylight", label: "Daylight Schematic", dot: "#2563EB" },
];

const SAMPLE_REPOS = [
  {
    label: "honojs/hono",
    tag: "TypeScript",
    url: "https://github.com/honojs/hono",
  },
  {
    label: "pallets/flask",
    tag: "Python",
    url: "https://github.com/pallets/flask",
  },
  {
    label: "pmndrs/zustand",
    tag: "React State",
    url: "https://github.com/pmndrs/zustand",
  },
];

const CACHE_PREFIX = "repolens:cache:";

function extractNormalizedRepoKey(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const normalized = /^(www\.)?github\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      return null;
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const owner = parts[0];
    const repo = parts[1]?.replace(/\.git$/i, "");
    if (!owner || !repo) return null;
    return `${owner}/${repo}`.toLowerCase();
  } catch {
    return null;
  }
}

function validateClientUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return "Please enter a public GitHub repository URL (e.g., https://github.com/owner/repo).";
  }

  const normalized = /^(www\.)?github\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      return "Please enter a valid GitHub URL starting with https://github.com/.";
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const repo = parts[1]?.replace(/\.git$/i, "");
    if (parts.length < 2 || !repo) {
      return "URL must include both owner and repository name (https://github.com/owner/repo).";
    }
    return null;
  } catch {
    return "Invalid URL format. Example: https://github.com/honojs/hono";
  }
}

function readCachedAnalysis(repoKey: string): AnalyzeResponse | null {
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${repoKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AnalyzeResponse;
    if (
      parsed?.metadata?.fullName &&
      parsed?.analysis?.summary &&
      Array.isArray(parsed?.analysis?.flowNodes) &&
      parsed?.analysis?.telemetry
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedAnalysis(repoKey: string, data: AnalyzeResponse) {
  try {
    window.sessionStorage.setItem(
      `${CACHE_PREFIX}${repoKey}`,
      JSON.stringify(data)
    );
  } catch {
    // Ignore sessionStorage quota or private-mode restrictions
  }
}

export default function HomePage() {
  const [theme, setTheme] = useState<ThemeId>("solar");
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [glowPos, setGlowPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setGlowPos({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  async function runAnalysis(targetUrl: string, bypassCache = false) {
    const validationError = validateClientUrl(targetUrl);
    if (validationError) {
      setError(validationError);
      return;
    }

    const repoKey = extractNormalizedRepoKey(targetUrl);
    if (!bypassCache && repoKey) {
      const cached = readCachedAnalysis(repoKey);
      if (cached) {
        setError(null);
        setResult(cached);
        setIsCached(true);
        return;
      }
    }

    setLoading(true);
    setError(null);
    setIsCached(false);
    if (!bypassCache) {
      setResult(null);
    }

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ repoUrl: targetUrl.trim() }),
      });

      const data = (await response.json()) as AnalyzeResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || `Analysis failed with status ${response.status}.`
        );
      }

      if (repoKey) {
        writeCachedAnalysis(repoKey, data);
      }
      setResult(data);
      setIsCached(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing the repository.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runAnalysis(repoUrl, false);
  }

  function handleSampleClick(url: string) {
    setRepoUrl(url);
    runAnalysis(url, false);
  }

  function handleReanalyze() {
    const target = repoUrl.trim() || result?.metadata.url || "";
    if (target) {
      runAnalysis(target, true);
    }
  }

  return (
    <div
      data-theme={theme}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setGlowPos(null)}
      className="blueprint-grid relative min-h-screen overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200"
    >
      {/* Interactive Cursor-Following Spotlight */}
      {glowPos && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(560px circle at ${glowPos.x}px ${glowPos.y}px, var(--spotlight-a), var(--spotlight-b) 42%, transparent 72%)`,
          }}
        />
      )}

      {/* Top Navigation Bar with 3-Pill Theme Switcher */}
      <nav className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <svg
              viewBox="0 0 28 28"
              className="h-7 w-7"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1.5"
                y="1.5"
                width="25"
                height="25"
                rx="7"
                fill="var(--accent-primary-soft)"
                stroke="var(--accent-primary-border)"
                strokeWidth="1.5"
              />
              <circle cx="9" cy="9" r="2.2" fill="var(--accent-primary)" />
              <circle cx="19" cy="14" r="2.2" fill="var(--accent-flow)" />
              <circle cx="9" cy="19" r="2.2" fill="var(--accent-primary)" />
              <path
                d="M 11 10 L 17 13 M 11 18 L 17 15"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-mono text-sm font-bold tracking-tight text-[var(--text-primary)]">
              RepoLens
            </span>
            <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline-block">
              BLUEPRINT WORKSPACE
            </span>
          </div>

          {/* 3-Pill Theme Switcher */}
          <div
            role="group"
            aria-label="Color theme switcher"
            className="flex items-center gap-1 rounded-full border border-[var(--border-card)] bg-[var(--bg-inset)] p-1"
          >
            {THEMES.map((item) => {
              const isSelected = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={[
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200",
                    isSelected
                      ? "border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)] shadow-sm"
                      : "border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.dot }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section: Title + Inline SVG Blueprint Illustration */}
        <header className="mb-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3.5 py-1 font-mono text-xs font-medium text-[var(--accent-primary-text)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-flow)] animate-pulse" />
              <span>Gemini + GitHub Engineering Schematic</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              Understand any codebase as an{" "}
              <span className="text-[var(--accent-primary)]">
                interactive blueprint
              </span>
              .
            </h1>

            <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base lg:mx-0">
              Drop in any public GitHub URL to generate a live animated file
              tree tour, interactive SVG request-flow simulator, code inspector,
              and grounded Repo AI Q&amp;A.
            </p>
          </div>

          <div className="lg:col-span-5">
            <HeroBlueprintSvg />
          </div>
        </header>

        {/* Glassmorphic Search Input + Sample Repos */}
        <section className="mx-auto mb-8 max-w-4xl rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] backdrop-blur-md">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.56v-2c-3.22.7-3.9-1.36-3.9-1.36a3.07 3.07 0 0 0-1.29-1.7c-1.05-.72.08-.7.08-.7a2.43 2.43 0 0 1 1.77 1.2 2.46 2.46 0 0 0 3.36.96 2.46 2.46 0 0 1 .73-1.54c-2.57-.29-5.27-1.29-5.27-5.72a4.48 4.48 0 0 1 1.2-3.1 4.16 4.16 0 0 1 .11-3.06s.98-.31 3.2 1.18a11.02 11.02 0 0 1 5.82 0c2.22-1.49 3.2-1.18 3.2-1.18a4.16 4.16 0 0 1 .11 3.06 4.48 4.48 0 0 1 1.2 3.1c0 4.44-2.7 5.42-5.28 5.71a2.76 2.76 0 0 1 .78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
              </svg>
              <input
                type="text"
                inputMode="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                disabled={loading}
                aria-label="GitHub repository URL"
                className="w-full rounded-xl border border-[var(--border-card)] bg-[var(--bg-inset)] py-3 pl-10 pr-4 font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold shadow-lg transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background:
                  "linear-gradient(135deg, var(--btn-from), var(--btn-to))",
                color: "var(--btn-text)",
              }}
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <span>Explain Repo →</span>
              )}
            </button>
          </form>

          {/* 3 Sample Repo Buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
              Try Sample Repo:
            </span>
            {SAMPLE_REPOS.map((sample) => (
              <button
                key={sample.url}
                type="button"
                disabled={loading}
                onClick={() => handleSampleClick(sample.url)}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="font-mono">{sample.label}</span>
                <span className="rounded bg-[var(--accent-primary-soft)] px-1.5 py-0.5 text-[10px] text-[var(--accent-primary-text)]">
                  {sample.tag}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Loading State */}
        {loading && (
          <div className="animate-fade-slide mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] px-6 py-14 text-center shadow-[var(--shadow-card)] backdrop-blur-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)]">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent-primary)] border-t-transparent" />
            </div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Drafting engineering blueprint &amp; telemetry...
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-[var(--text-muted)]">
              Fetching repository metadata, filtered file tree, and key source
              files in parallel, then synthesizing with Gemini.
            </p>
          </div>
        )}

        {/* Error Banner */}
        {!loading && error && (
          <div
            role="alert"
            className="animate-fade-slide mx-auto mb-6 flex max-w-3xl items-start gap-3 rounded-xl border border-rose-500/45 bg-rose-500/10 p-4 text-sm text-rose-400 backdrop-blur-md"
          >
            <span className="mt-0.5 font-mono text-base font-bold">!</span>
            <div>
              <div className="font-semibold">Unable to analyze repository</div>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Interactive Preview Strip when no repo is loaded */}
        {!loading && !result && <ExplorePreviewStrip />}

        {/* 4-Tab Workspace Results */}
        {!loading && result && (
          <div className="animate-fade-slide">
            <RepoResults
              key={result.metadata.fullName}
              data={result}
              isCached={isCached}
              onReanalyze={handleReanalyze}
            />
          </div>
        )}
      </main>
    </div>
  );
}
