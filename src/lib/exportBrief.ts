import type { AnalyzeResponse } from "@/types/repolens";

/**
 * Generates a formatted Markdown brief from a RepoLens analysis and triggers download.
 */
export function downloadRepositoryBrief(data: AnalyzeResponse): void {
  const { metadata, analysis, modelUsed } = data;

  const techLines = analysis.techStack
    .map((item) => `- **${item.name}** — ${item.role}`)
    .join("\n");

  const folderLines = analysis.keyFolders
    .map((folder) => `| \`${folder.path}\` | ${folder.purpose} |`)
    .join("\n");

  const flowLines = (analysis.flowNodes ?? [])
    .map(
      (node, idx) =>
        `${idx + 1}. **${node.label}** (\`${node.layer}\` · \`${node.fileRef}\`): ${node.role}`
    )
    .join("\n");

  const tourLines = (analysis.guidedTour ?? [])
    .map(
      (step) =>
        `### Step ${step.stepNumber}: ${step.title} (\`${step.path}\`)\n${step.simpleExplanation}\n- **Analogy:** ${step.analogy}\n- **Next in Flow:** ${step.connectsTo}`
    )
    .join("\n\n");

  const quickStartBlock =
    analysis.quickStart.length > 0
      ? ["```bash", ...analysis.quickStart, "```"].join("\n")
      : "_No setup commands provided._";

  const markdown = [
    `# ${metadata.fullName} — Engineering Blueprint Brief`,
    "",
    `- **Repository:** ${metadata.url}`,
    `- **Primary Language:** ${metadata.language}`,
    `- **Stars:** ${metadata.stars.toLocaleString()}`,
    `- **Architecture Pattern:** ${analysis.telemetry.pattern}`,
    `- **Telemetry:** Modularity ${analysis.telemetry.modularity}% | Beginner Clarity ${analysis.telemetry.clarity}% | Setup Ease ${analysis.telemetry.setupEase}%`,
    `- **Analyzed With:** \`${modelUsed}\``,
    "",
    "## Summary",
    analysis.summary,
    "",
    "## Architecture Overview",
    analysis.architectureOverview,
    "",
    "## Tech Stack",
    techLines || "_None listed._",
    "",
    "## Data-Flow Architecture",
    flowLines || "_No flow nodes._",
    "",
    "## Key Folders",
    "| Path | Purpose |",
    "| --- | --- |",
    folderLines || "| `/` | Root directory |",
    "",
    "## Quick-Start Commands",
    quickStartBlock,
    "",
    "## Guided Tour",
    tourLines || "_No guided tour steps._",
    "",
  ].join("\n");

  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${metadata.name.replace(/[^a-zA-Z0-9._-]/g, "-")}-repolens-brief.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
