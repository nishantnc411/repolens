"use client";

import { useState } from "react";
import ArchitectureSetupTab from "@/components/ArchitectureSetupTab";
import AskRepoTab from "@/components/AskRepoTab";
import CodeInspectorTab from "@/components/CodeInspectorTab";
import LiveTreeExplainer from "@/components/LiveTreeExplainer";
import TelemetryRings from "@/components/TelemetryRings";
import { downloadRepositoryBrief } from "@/lib/exportBrief";
import type { AnalyzeResponse } from "@/types/repolens";

interface RepoResultsProps {
  data: AnalyzeResponse;
  isCached?: boolean;
  onReanalyze?: () => void;
}

type WorkspaceTabId = "tour" | "inspector" | "architecture" | "ask";

const WORKSPACE_TABS: Array<{
  id: WorkspaceTabId;
  label: string;
  code: string;
}> = [
  { id: "tour", label: "Guided Tour", code: "01" },
  { id: "inspector", label: "Code & File Inspector", code: "02" },
  { id: "architecture", label: "Architecture & Setup", code: "03" },
  { id: "ask", label: "Ask Repo AI", code: "04" },
];

export default function RepoResults({
  data,
  isCached = false,
  onReanalyze,
}: RepoResultsProps) {
  const {
    metadata,
    analysis,
    analyzedFiles,
    fetchedFiles,
    treePaths,
    treePathCount,
    modelUsed,
  } = data;

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>("tour");
  const [selectedFilePath, setSelectedFilePath] = useState<string | undefined>(
    fetchedFiles?.[0]?.path
  );

  function handleInspectFile(filePath: string) {
    setSelectedFilePath(filePath);
    setActiveTab("inspector");
  }

  return (
    <div className="space-y-6">
      {/* Top Repository Header Card + Telemetry Rings + Export */}
      <div className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-mono text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {metadata.fullName}
              </h2>
              {metadata.language && (
                <span className="inline-flex items-center rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-primary-text)]">
                  {metadata.language}
                </span>
              )}
              {modelUsed && (
                <span
                  title="Model used for this analysis"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-flow)]" />
                  <span>{modelUsed}</span>
                </span>
              )}
              {isCached && (
                <span className="inline-flex items-center rounded-full border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-flow-text)]">
                  Instant Cache
                </span>
              )}
            </div>

            {metadata.description &&
              metadata.description !== "No description provided." && (
                <p className="text-xs text-[var(--text-muted)]">
                  {metadata.description}
                </p>
              )}

            <p className="max-w-4xl text-sm leading-relaxed text-[var(--text-secondary)]">
              {analysis.summary}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--accent-primary-text)]">
              <span>★</span>
              <span>{metadata.stars.toLocaleString()}</span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("architecture")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-flow-border)] bg-[var(--accent-flow-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-flow-text)] transition hover:brightness-110"
            >
              <span>View Data Flow</span>
            </button>

            <button
              type="button"
              onClick={() => downloadRepositoryBrief(data)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary-text)] transition hover:brightness-110"
            >
              <span>Download Brief (.md)</span>
            </button>

            {onReanalyze && (
              <button
                type="button"
                onClick={onReanalyze}
                title="Bypass session cache and re-analyze repository"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
              >
                <span>↻ Re-analyze</span>
              </button>
            )}

            <a
              href={metadata.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:text-[var(--text-primary)]"
            >
              <span>GitHub ↗</span>
            </a>
          </div>
        </div>

        {/* Visual Telemetry Rings + Scan Metadata */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 lg:flex-row lg:items-center">
          <TelemetryRings telemetry={analysis.telemetry} />

          <div className="font-mono text-xs text-[var(--text-muted)]">
            Scanned {treePathCount} paths · {analyzedFiles.length} key files
          </div>
        </div>
      </div>

      {/* Horizontal 4-Tab Bar */}
      <nav
        aria-label="RepoLens workspace views"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-1.5 shadow-[var(--shadow-card)] backdrop-blur-md"
      >
        {WORKSPACE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={[
                "inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 sm:flex-1 sm:justify-center sm:text-sm",
                isActive
                  ? "border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)] shadow-sm"
                  : "border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              <span
                className={[
                  "font-mono text-[10px]",
                  isActive
                    ? "text-[var(--accent-primary-text)]"
                    : "opacity-60",
                ].join(" ")}
              >
                {tab.code}
              </span>
              <span>{tab.label}</span>
              {tab.id === "inspector" && fetchedFiles?.length > 0 && (
                <span className="rounded-full bg-[var(--bg-inset)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent-primary-text)]">
                  {fetchedFiles.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      <div className="animate-fade-slide" key={activeTab}>
        {activeTab === "tour" && (
          <LiveTreeExplainer
            treePaths={treePaths ?? []}
            guidedTour={analysis.guidedTour ?? []}
          />
        )}

        {activeTab === "inspector" && (
          <CodeInspectorTab
            repoName={metadata.fullName}
            summary={analysis.summary}
            fetchedFiles={fetchedFiles ?? []}
            preferredFilePath={selectedFilePath}
          />
        )}

        {activeTab === "architecture" && (
          <ArchitectureSetupTab
            analysis={analysis}
            fetchedFiles={fetchedFiles ?? []}
            onInspectFile={handleInspectFile}
          />
        )}

        {activeTab === "ask" && (
          <AskRepoTab
            repoName={metadata.fullName}
            summary={analysis.summary}
            fetchedFiles={fetchedFiles ?? []}
          />
        )}
      </div>
    </div>
  );
}
