"use client";

import { useState } from "react";
import InteractiveFlowchart from "@/components/InteractiveFlowchart";
import type { FetchedFile, RepoAnalysis } from "@/types/repolens";

interface ArchitectureSetupTabProps {
  analysis: RepoAnalysis;
  fetchedFiles?: FetchedFile[];
  onInspectFile?: (filePath: string) => void;
}

export default function ArchitectureSetupTab({
  analysis,
  fetchedFiles = [],
  onInspectFile,
}: ArchitectureSetupTabProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | "all" | null>(null);

  async function copyCommand(text: string, index: number | "all") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="space-y-6">
      {/* Interactive SVG Data-Flow Flowchart */}
      <InteractiveFlowchart
        flowNodes={analysis.flowNodes ?? []}
        fetchedFiles={fetchedFiles}
        onInspectFile={onInspectFile}
      />

      {/* Tech Stack Badges & Architecture Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md lg:col-span-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="rounded-md border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-primary-text)]">
              STACK
            </span>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Tech Stack
            </h3>
          </div>

          {analysis.techStack.length > 0 ? (
            <div className="flex flex-wrap gap-2.5">
              {analysis.techStack.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 transition hover:border-[var(--accent-primary-border)]"
                >
                  <div className="text-xs font-semibold text-[var(--accent-primary-text)]">
                    {item.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {item.role}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              No stack items identified.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md lg:col-span-7">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="rounded-md border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-flow-text)]">
              SYSTEM
            </span>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Architecture Overview
            </h3>
          </div>
          <p className="whitespace-pre-line text-sm leading-7 text-[var(--text-secondary)]">
            {analysis.architectureOverview}
          </p>
        </section>
      </div>

      {/* Key Folders Table & Quick-Start Terminal Commands */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md lg:col-span-7">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="rounded-md border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-primary-text)]">
              TREE
            </span>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Key Folders
            </h3>
          </div>

          {analysis.keyFolders.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Path</th>
                    <th className="px-4 py-2.5 font-medium">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {analysis.keyFolders.map((folder, idx) => (
                    <tr key={`${folder.path}-${idx}`}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--accent-primary-text)]">
                        {folder.path}
                      </td>
                      <td className="px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {folder.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              No folder breakdown returned.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-flow-text)]">
                CLI
              </span>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Quick-Start Commands
              </h3>
            </div>

            {analysis.quickStart.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  copyCommand(analysis.quickStart.join("\n"), "all")
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
              >
                <span>{copiedIndex === "all" ? "✓ Copied all" : "Copy all"}</span>
              </button>
            )}
          </div>

          {analysis.quickStart.length > 0 ? (
            <div className="space-y-2.5">
              {analysis.quickStart.map((cmd, idx) => (
                <div
                  key={`${cmd}-${idx}`}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-code)] px-3.5 py-2.5"
                >
                  <code className="overflow-x-auto font-mono text-xs text-emerald-300">
                    <span className="mr-2 select-none text-slate-500">$</span>
                    {cmd}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyCommand(cmd, idx)}
                    aria-label={`Copy command ${idx + 1}`}
                    className="inline-flex shrink-0 items-center rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-white"
                  >
                    {copiedIndex === idx ? "✓ Copied" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              No setup commands provided.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
