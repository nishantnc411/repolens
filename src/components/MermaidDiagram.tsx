"use client";

import { useEffect, useId, useState } from "react";
import { AlertTriangle, ArrowDown, Code2, GitBranch } from "lucide-react";

interface MermaidDiagramProps {
  chart: string;
}

interface FlowStep {
  from: string;
  to: string;
  edgeLabel?: string;
}

function parseTextFlow(chart: string): FlowStep[] {
  const nodeLabels = new Map<string, string>();
  const lines = chart
    .split(/\r?\n|;/)
    .map((line) => line.trim())
    .filter((line) => line && !/^graph\s+/i.test(line) && !line.startsWith("%%"));

  const labelRegex = /([A-Za-z0-9]+)\s*\[([^\]]+)\]/g;
  for (const line of lines) {
    let match: RegExpExecArray | null;
    while ((match = labelRegex.exec(line)) !== null) {
      nodeLabels.set(match[1], match[2].trim());
    }
  }

  const steps: FlowStep[] = [];
  const edgeRegex =
    /([A-Za-z0-9]+)(?:\s*\[[^\]]+\])?\s*-->(?:\|([^|]+)\|)?\s*([A-Za-z0-9]+)(?:\s*\[[^\]]+\])?/;

  for (const line of lines) {
    const match = edgeRegex.exec(line);
    if (match) {
      const fromId = match[1];
      const edgeLabel = match[2]?.trim();
      const toId = match[3];
      steps.push({
        from: nodeLabels.get(fromId) ?? fromId,
        to: nodeLabels.get(toId) ?? toId,
        edgeLabel,
      });
    }
  }

  return steps;
}

export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const reactId = useId();
  const [svg, setSvg] = useState<string | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);
  const [showSource, setShowSource] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      if (!chart?.trim()) {
        setRenderFailed(true);
        setSvg(null);
        return;
      }

      setRenderFailed(false);
      setSvg(null);

      try {
        const mermaidModule = await import("mermaid");
        const mermaid = mermaidModule.default;

        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "strict",
          flowchart: {
            useMaxWidth: true,
            htmlLabels: false,
            curve: "basis",
          },
          themeVariables: {
            darkMode: true,
            background: "#0d1117",
            primaryColor: "#162032",
            primaryTextColor: "#e2e8f0",
            primaryBorderColor: "#38bdf8",
            lineColor: "#64748b",
            secondaryColor: "#111827",
            tertiaryColor: "#0f172a",
          },
        });

        await mermaid.parse(chart);

        const safeId = `repolens-mermaid-${reactId.replace(/[^a-zA-Z0-9]/g, "")}-${Date.now()}`;
        const result = await mermaid.render(safeId, chart);

        if (!cancelled) {
          if (!result.svg || result.svg.toLowerCase().includes("syntax error")) {
            setRenderFailed(true);
          } else {
            setSvg(result.svg);
          }
        }
      } catch {
        if (!cancelled) {
          setRenderFailed(true);
          setSvg(null);
        }
      }
    }

    renderChart();

    return () => {
      cancelled = true;
    };
  }, [chart, reactId]);

  const fallbackSteps = parseTextFlow(chart);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0d1117] p-6 shadow-lg shadow-black/20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Architecture Flow Diagram
            </h2>
            <p className="text-xs text-slate-400">
              {renderFailed
                ? "Rendered via automatic text flow fallback"
                : "Generated Mermaid.js flowchart"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSource((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
        >
          <Code2 className="h-3.5 w-3.5" />
          {showSource ? "Hide Mermaid Source" : "View Mermaid Source"}
        </button>
      </div>

      {showSource && (
        <pre className="mb-4 overflow-x-auto rounded-lg border border-slate-800 bg-[#07090d] p-4 font-mono text-xs leading-relaxed text-slate-300">
          {chart}
        </pre>
      )}

      {!renderFailed && svg && (
        <div
          className="flex justify-center overflow-x-auto rounded-lg border border-slate-800/70 bg-[#080b10] p-4 [&_svg]:max-w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}

      {!renderFailed && !svg && (
        <div className="flex h-40 items-center justify-center rounded-lg border border-slate-800/70 bg-[#080b10] text-sm text-slate-400">
          Rendering diagram...
        </div>
      )}

      {renderFailed && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Mermaid graphic could not be rendered — showing clean text flow
              instead.
            </span>
          </div>

          {fallbackSteps.length > 0 ? (
            <div className="space-y-2">
              {fallbackSteps.map((step, index) => (
                <div
                  key={`${step.from}-${step.to}-${index}`}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0b0f17] px-3.5 py-2.5 text-sm"
                >
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-xs font-medium text-sky-300">
                    {step.from}
                  </span>
                  <span className="flex items-center gap-1 text-slate-500">
                    <ArrowDown className="h-3.5 w-3.5 -rotate-90" />
                    {step.edgeLabel && (
                      <span className="text-xs text-slate-400">
                        ({step.edgeLabel})
                      </span>
                    )}
                  </span>
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-xs font-medium text-emerald-300">
                    {step.to}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080b10] p-3 font-mono text-xs leading-relaxed text-slate-300">
              {chart}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
