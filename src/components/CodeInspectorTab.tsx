"use client";

import { useEffect, useState } from "react";
import type { AskResponse, FetchedFile } from "@/types/repolens";

interface CodeInspectorTabProps {
  repoName: string;
  summary: string;
  fetchedFiles: FetchedFile[];
  preferredFilePath?: string;
}

type InspectorAction = "explain" | "improve";

interface CachedAiNote {
  action: InspectorAction;
  answer: string;
  modelUsed: string;
}

export default function CodeInspectorTab({
  repoName,
  summary,
  fetchedFiles,
  preferredFilePath,
}: CodeInspectorTabProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<InspectorAction | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [notesByFile, setNotesByFile] = useState<Record<string, CachedAiNote>>(
    {}
  );

  useEffect(() => {
    if (!preferredFilePath) return;
    const idx = fetchedFiles.findIndex((f) => f.path === preferredFilePath);
    if (idx !== -1) {
      setSelectedIndex(idx);
    }
  }, [preferredFilePath, fetchedFiles]);

  if (!fetchedFiles.length) {
    return (
      <div className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-muted)] backdrop-blur-md">
        No source files were fetched for this repository.
      </div>
    );
  }

  const activeFile = fetchedFiles[selectedIndex] ?? fetchedFiles[0];
  const lines = activeFile.content.split(/\r?\n/);
  const activeNote = notesByFile[activeFile.path];

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleAiAction(action: InspectorAction) {
    setLoadingAction(action);
    setError(null);

    const question =
      action === "explain"
        ? `Explain the file "${activeFile.path}" in simple, beginner-friendly English. Cover what it does, its key parts, and how it fits into the project.`
        : `Review the file "${activeFile.path}" and suggest 3 practical, concrete improvements for readability, reliability, or performance.`;

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoName,
          summary,
          files: [activeFile],
          question,
        }),
      });

      const data = (await response.json()) as AskResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status}).`);
      }

      setNotesByFile((prev) => ({
        ...prev,
        [activeFile.path]: {
          action,
          answer: data.answer,
          modelUsed: data.modelUsed,
        },
      }));
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to analyze this file."
      );
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Sidebar: Clickable File Pills */}
      <aside className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-card)] backdrop-blur-md lg:col-span-4">
        <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Fetched Files
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[11px] text-[var(--accent-primary-text)]">
            {fetchedFiles.length}
          </span>
        </div>

        <div className="flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-x-visible lg:pb-0">
          {fetchedFiles.map((file, idx) => {
            const isSelected = idx === selectedIndex;
            const fileLineCount = file.content.split(/\r?\n/).length;

            return (
              <button
                key={file.path}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  setError(null);
                }}
                className={[
                  "flex shrink-0 items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 lg:w-full",
                  isSelected
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]",
                ].join(" ")}
              >
                <span className="truncate font-mono text-xs">{file.path}</span>
                <span className="shrink-0 rounded-md bg-[var(--bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {fileLineCount}L
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Panel: Dark Code Viewer + AI Actions */}
      <div className="space-y-4 lg:col-span-8">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <code className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
              {activeFile.path}
            </code>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAiAction("explain")}
                disabled={loadingAction !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-primary-text)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {loadingAction === "explain"
                    ? "Explaining..."
                    : "Explain This File Simply"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleAiAction("improve")}
                disabled={loadingAction !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent-flow-text)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {loadingAction === "improve"
                    ? "Reviewing..."
                    : "Suggest Improvements"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
              >
                <span>
                  {copiedPath === activeFile.path ? "✓ Copied" : "Copy Code"}
                </span>
              </button>
            </div>
          </div>

          <div className="max-h-[420px] overflow-auto bg-[var(--bg-code)] p-4 font-mono text-xs leading-6">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-white/5">
                    <td className="w-10 select-none pr-4 text-right text-[11px] text-slate-500">
                      {index + 1}
                    </td>
                    <td className="whitespace-pre text-slate-200">
                      {line || " "}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {loadingAction && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-4 py-3 text-xs text-[var(--accent-primary-text)]">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>
              {loadingAction === "explain"
                ? `Explaining ${activeFile.path} in simple terms...`
                : `Reviewing ${activeFile.path} for improvements...`}
            </span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/45 bg-rose-500/10 p-4 text-xs text-rose-400">
            {error}
          </div>
        )}

        {!loadingAction && activeNote && (
          <div className="animate-fade-slide rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-card)] backdrop-blur-md">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary-text)]">
                {activeNote.action === "explain"
                  ? "Simple File Explanation"
                  : "Suggested Improvements"}
              </div>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {activeNote.modelUsed}
              </span>
            </div>
            <div className="whitespace-pre-line text-sm leading-7 text-[var(--text-secondary)]">
              {activeNote.answer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
