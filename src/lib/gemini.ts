import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentConfig,
  type Schema,
} from "@google/genai";
import type { GitHubRepoContext } from "@/lib/github";
import type {
  AskRequestPayload,
  AskResponse,
  FlowNodeItem,
  GuidedTourStep,
  KeyFolderItem,
  RepoAnalysis,
  RepoTelemetry,
  TechStackItem,
} from "@/types/repolens";

const MODEL_TIMEOUT_MS = 10_000;

const MODEL_FALLBACK_CHAIN: ReadonlyArray<{
  model: string;
  thinkingLevel: ThinkingLevel;
  timeoutMs: number;
}> = [
  {
    model: "gemini-4-hydrogen",
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: MODEL_TIMEOUT_MS,
  },
  {
    model: "gemini-3.8-flash",
    thinkingLevel: ThinkingLevel.LOW,
    timeoutMs: MODEL_TIMEOUT_MS,
  },
  {
    model: "gemini-3.6-flash",
    thinkingLevel: ThinkingLevel.MINIMAL,
    timeoutMs: MODEL_TIMEOUT_MS,
  },
];

export interface GeminiAnalysisResult {
  analysis: RepoAnalysis;
  modelUsed: string;
}

class ModelTimeoutError extends Error {
  constructor(model: string, timeoutMs: number) {
    super(`Model ${model} timed out after ${Math.round(timeoutMs / 1000)}s.`);
    this.name = "ModelTimeoutError";
  }
}

const ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description:
        "A 2 to 3 sentence plain-English overview explaining what the repository does and who it is for.",
    },
    techStack: {
      type: Type.ARRAY,
      description:
        "Non-empty list of key languages, frameworks, libraries, and tools used in this repository.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Technology or package name.",
          },
          role: {
            type: Type.STRING,
            description: "Concise role this technology plays in the project.",
          },
        },
        required: ["name", "role"],
      },
    },
    architectureOverview: {
      type: Type.STRING,
      description:
        "Clear explanation of how the application works end-to-end, covering entry points, data flow, and core components.",
    },
    keyFolders: {
      type: Type.ARRAY,
      description:
        "Non-empty list of important folders or top-level modules and their responsibilities.",
      items: {
        type: Type.OBJECT,
        properties: {
          path: {
            type: Type.STRING,
            description: "Folder or module path such as src/app or lib/.",
          },
          purpose: {
            type: Type.STRING,
            description: "Short explanation of what lives inside this folder.",
          },
        },
        required: ["path", "purpose"],
      },
    },
    quickStart: {
      type: Type.ARRAY,
      description:
        "Non-empty ordered list of shell commands to clone, install dependencies, and run the project locally.",
      items: {
        type: Type.STRING,
      },
    },
    guidedTour: {
      type: Type.ARRAY,
      description:
        "Non-empty list of 5 to 7 ordered step-by-step tour items explaining the repository from entry point to output for beginners.",
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: {
            type: Type.INTEGER,
            description: "1-based step order (1, 2, 3, ...).",
          },
          path: {
            type: Type.STRING,
            description:
              "Exact file or folder path from the provided repository file tree.",
          },
          title: {
            type: Type.STRING,
            description:
              "Short friendly title such as 'The Front Door (User Interface)'.",
          },
          simpleExplanation: {
            type: Type.STRING,
            description:
              "2 to 3 sentences in plain, beginner-friendly English with zero heavy jargon.",
          },
          analogy: {
            type: Type.STRING,
            description:
              "A 1-sentence real-world analogy (e.g., 'Like a waiter carrying orders from your table to the kitchen').",
          },
          connectsTo: {
            type: Type.STRING,
            description:
              "Short label of what file or component receives data next.",
          },
        },
        required: [
          "stepNumber",
          "path",
          "title",
          "simpleExplanation",
          "analogy",
          "connectsTo",
        ],
      },
    },
    flowNodes: {
      type: Type.ARRAY,
      description:
        "4 to 5 ordered data-flow architecture nodes from input/entry to output.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Short identifier like node1, node2.",
          },
          label: {
            type: Type.STRING,
            description: "Concise display name (2-4 words) for the node.",
          },
          layer: {
            type: Type.STRING,
            description:
              "Architectural layer such as Entry, Router, Core, Adapter, or Output.",
          },
          fileRef: {
            type: Type.STRING,
            description: "Exact file or folder path from the repository tree.",
          },
          role: {
            type: Type.STRING,
            description: "1-sentence explanation of what happens at this hop.",
          },
        },
        required: ["id", "label", "layer", "fileRef", "role"],
      },
    },
    telemetry: {
      type: Type.OBJECT,
      description:
        "Quantitative blueprint telemetry scores (0 to 100) and architecture pattern label.",
      properties: {
        modularity: {
          type: Type.INTEGER,
          description: "Score 0-100 reflecting how cleanly modules are separated.",
        },
        clarity: {
          type: Type.INTEGER,
          description:
            "Score 0-100 reflecting documentation and readability for beginners.",
        },
        setupEase: {
          type: Type.INTEGER,
          description: "Score 0-100 reflecting how straightforward local setup is.",
        },
        pattern: {
          type: Type.STRING,
          description:
            "Short architectural pattern name (e.g. 'Layered Web Framework', 'Modular State Store', 'App Router Full-Stack').",
        },
      },
      required: ["modularity", "clarity", "setupEase", "pattern"],
    },
  },
  required: [
    "summary",
    "techStack",
    "architectureOverview",
    "keyFolders",
    "quickStart",
    "guidedTour",
    "flowNodes",
    "telemetry",
  ],
};

function buildAnalysisPrompt(context: GitHubRepoContext): string {
  const fileSections =
    context.files.length > 0
      ? context.files
          .map(
            (file) =>
              `=== FILE: ${file.path} ===\n${file.content}\n=== END FILE ===`
          )
          .join("\n\n")
      : "No key file contents could be fetched.";

  const treeSection =
    context.treePaths.length > 0
      ? context.treePaths.join("\n")
      : "No file paths found.";

  return [
    "You are RepoLens, an expert software architect analyzing a public GitHub repository.",
    "Analyze the repository metadata, file tree, and key file contents below and produce accurate structured JSON.",
    "CRITICAL: NEVER return empty arrays or blank strings for any required field.",
    "Always populate at least 3 techStack items, 3 keyFolders, 3 quickStart commands, 5 guidedTour steps, 4-5 flowNodes, and telemetry.",
    "Do not invent files or frameworks that are not evidenced by the tree or files.",
    "",
    "Guided Tour rules:",
    "- Produce 5 to 7 ordered steps (stepNumber: 1, 2, 3...) walking someone through how the codebase works from start to finish.",
    "- Every 'path' MUST be an exact file path or folder path present in the FILE TREE below.",
    "- Keep simpleExplanation to 2-3 plain-English sentences with zero heavy jargon.",
    "- Include a vivid 1-sentence real-world analogy and what component/file connectsTo next.",
    "",
    "Flow Nodes rules:",
    "- Produce 4 to 5 ordered nodes showing end-to-end request or data flow from Entry/Input to Output.",
    "- Each node has id, label, layer (Entry, Router, Core, Integration, Output), exact fileRef from the tree, and concise 1-sentence role.",
    "",
    "Telemetry rules:",
    "- Score modularity, clarity, and setupEase as integers from 40 to 98 based on real evidence in the files, and name the architecture pattern concisely.",
    "",
    `Repository: ${context.metadata.fullName}`,
    `Description: ${context.metadata.description}`,
    `Primary Language: ${context.metadata.language}`,
    `Stars: ${context.metadata.stars}`,
    `Default Branch: ${context.metadata.defaultBranch}`,
    "",
    `=== FILE TREE (first ${context.treePaths.length} filtered paths) ===`,
    treeSection,
    "",
    "=== KEY FILE CONTENTS ===",
    fileSections,
  ].join("\n");
}

function isRetryableModelError(error: unknown): boolean {
  if (error instanceof ModelTimeoutError) {
    return true;
  }

  if (!error || typeof error !== "object") {
    return typeof error === "string" && /\b(503|429|UNAVAILABLE)\b/i.test(error);
  }

  const record = error as Record<string, unknown>;
  const numericCodes = [
    record.status,
    record.code,
    (record.error as Record<string, unknown> | undefined)?.code,
    (record.error as Record<string, unknown> | undefined)?.status,
    (record.cause as Record<string, unknown> | undefined)?.status,
  ];

  if (numericCodes.some((val) => val === 503 || val === 429)) {
    return true;
  }

  const statusStrings = [
    record.status,
    record.message,
    (record.error as Record<string, unknown> | undefined)?.status,
    (record.error as Record<string, unknown> | undefined)?.message,
  ]
    .filter((v): v is string => typeof v === "string")
    .join(" ");

  if (
    /\b(503|429)\b/.test(statusStrings) ||
    /\bUNAVAILABLE\b/i.test(statusStrings)
  ) {
    return true;
  }

  try {
    const serialized = JSON.stringify(error);
    return (
      /\b(503|429)\b/.test(serialized) || /\bUNAVAILABLE\b/i.test(serialized)
    );
  } catch {
    return false;
  }
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  model: string,
  thinkingLevel: ThinkingLevel,
  timeoutMs: number,
  prompt: string,
  baseConfig: GenerateContentConfig
) {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const config: GenerateContentConfig = {
    ...baseConfig,
    abortSignal: controller.signal,
    thinkingConfig: {
      thinkingLevel,
    },
  };

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new ModelTimeoutError(model, timeoutMs));
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config,
      }),
      timeoutPromise,
    ]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

async function runWithModelFallback(
  prompt: string,
  baseConfig: GenerateContentConfig
): Promise<{ text: string; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing in .env. Please add your Gemini API key and restart the server."
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown;

  for (let i = 0; i < MODEL_FALLBACK_CHAIN.length; i++) {
    const { model, thinkingLevel, timeoutMs } = MODEL_FALLBACK_CHAIN[i];
    try {
      const response = await generateWithTimeout(
        ai,
        model,
        thinkingLevel,
        timeoutMs,
        prompt,
        baseConfig
      );
      const text = response.text?.trim();
      if (!text) {
        throw new Error(`Model ${model} returned an empty response.`);
      }
      return { text, modelUsed: model };
    } catch (error: unknown) {
      lastError = error;
      const hasNextModel = i < MODEL_FALLBACK_CHAIN.length - 1;
      if (hasNextModel && isRetryableModelError(error)) {
        console.warn(
          `[RepoLens] Model ${model} failed (${error instanceof Error ? error.message : "transient error"}); falling back to ${MODEL_FALLBACK_CHAIN[i + 1].model}.`
        );
        continue;
      }
      throw error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models timed out or are temporarily unavailable.");
}

function buildFallbackTechStack(context: GitHubRepoContext): TechStackItem[] {
  const items: TechStackItem[] = [];
  if (context.metadata.language && context.metadata.language !== "Unknown") {
    items.push({
      name: context.metadata.language,
      role: "Primary programming language",
    });
  }

  const pathsLower = context.treePaths.map((p) => p.toLowerCase());
  if (pathsLower.some((p) => p.endsWith("package.json"))) {
    items.push({ name: "Node.js / npm", role: "Package & script management" });
  }
  if (
    pathsLower.some(
      (p) => p.endsWith("requirements.txt") || p.endsWith("pyproject.toml")
    )
  ) {
    items.push({ name: "Python Ecosystem", role: "Dependency & build setup" });
  }
  if (pathsLower.some((p) => p.endsWith("tsconfig.json"))) {
    items.push({ name: "TypeScript", role: "Static type checking" });
  }

  if (items.length === 0) {
    items.push({
      name: "GitHub Repository",
      role: "Source code & documentation",
    });
  }
  return items;
}

function buildFallbackKeyFolders(context: GitHubRepoContext): KeyFolderItem[] {
  const seen = new Set<string>();
  const folders: KeyFolderItem[] = [];

  for (const path of context.treePaths) {
    const topSegment = path.includes("/") ? `${path.split("/")[0]}/` : path;
    if (!seen.has(topSegment)) {
      seen.add(topSegment);
      folders.push({
        path: topSegment,
        purpose: path.includes("/")
          ? `Contains source files and modules under ${topSegment}`
          : "Top-level project configuration or documentation file",
      });
    }
    if (folders.length >= 6) break;
  }

  if (folders.length === 0) {
    folders.push({
      path: "/",
      purpose: `Root directory of ${context.metadata.fullName}`,
    });
  }

  return folders;
}

function buildFallbackQuickStart(context: GitHubRepoContext): string[] {
  const cmds = [
    `git clone ${context.metadata.url}.git`,
    `cd ${context.metadata.name}`,
  ];
  const pathsLower = context.treePaths.map((p) => p.toLowerCase());
  if (pathsLower.some((p) => p.endsWith("package.json"))) {
    cmds.push("npm install", "npm run dev");
  } else if (pathsLower.some((p) => p.endsWith("requirements.txt"))) {
    cmds.push("pip install -r requirements.txt");
  } else if (pathsLower.some((p) => p.endsWith("pyproject.toml"))) {
    cmds.push("pip install -e .");
  }
  return cmds;
}

function buildFallbackGuidedTour(context: GitHubRepoContext): GuidedTourStep[] {
  const candidatePaths = Array.from(
    new Set([
      ...context.files.map((f) => f.path),
      ...context.treePaths.slice(0, 5),
    ])
  ).slice(0, 5);

  if (candidatePaths.length === 0) {
    candidatePaths.push("README.md");
  }

  return candidatePaths.map((path, idx) => {
    const nextPath = candidatePaths[idx + 1] ?? "Project Output";
    return {
      stepNumber: idx + 1,
      path,
      title: `Exploring ${path}`,
      simpleExplanation: `This file or module (${path}) is a key part of ${context.metadata.fullName}. It works together with the rest of the ${context.metadata.language} codebase to deliver the project's core functionality.`,
      analogy:
        "Like a dedicated workstation on an assembly line passing finished parts to the next station.",
      connectsTo: nextPath,
    };
  });
}

function normalizeGuidedTour(
  rawSteps: unknown,
  context: GitHubRepoContext
): GuidedTourStep[] {
  if (!Array.isArray(rawSteps)) {
    return buildFallbackGuidedTour(context);
  }
  const cleaned = rawSteps
    .filter(
      (item): item is GuidedTourStep =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.path === "string" &&
        item.path.trim().length > 0
    )
    .map((item, idx) => ({
      stepNumber:
        typeof item.stepNumber === "number" ? item.stepNumber : idx + 1,
      path: item.path.replace(/^\/+/, "").trim(),
      title: item.title?.trim() || `Step ${idx + 1}`,
      simpleExplanation:
        item.simpleExplanation?.trim() ||
        `Handles key responsibilities inside ${item.path}.`,
      analogy:
        item.analogy?.trim() ||
        "Like a specialized station in a workshop handling one clear job.",
      connectsTo: item.connectsTo?.trim() || "Next module in flow",
    }))
    .sort((a, b) => a.stepNumber - b.stepNumber);

  return cleaned.length > 0 ? cleaned : buildFallbackGuidedTour(context);
}

function buildFallbackFlowNodes(
  guidedTour: GuidedTourStep[],
  techStack: TechStackItem[],
  context: GitHubRepoContext
): FlowNodeItem[] {
  const layers = ["Entry", "Router", "Core", "Integration", "Output"];
  const sourceSteps = guidedTour.slice(0, 5);

  if (sourceSteps.length >= 4) {
    return sourceSteps.map((step, idx) => ({
      id: `node${idx + 1}`,
      label: step.title.replace(/\s*\([^)]*\)/g, "").slice(0, 28) || step.path,
      layer: layers[idx] ?? "Module",
      fileRef: step.path,
      role: step.simpleExplanation.split(/(?<=[.!?])\s+/)[0] || step.title,
    }));
  }

  const stackLabel = techStack[0]?.name || context.metadata.language || "Core";
  const fallbackRefs = Array.from(
    new Set([
      ...context.files.map((f) => f.path),
      ...context.treePaths.slice(0, 4),
      "README.md",
    ])
  ).slice(0, 4);

  return [
    {
      id: "node1",
      label: "Client / Input",
      layer: "Entry",
      fileRef: fallbackRefs[0] ?? "README.md",
      role: `Receives initial usage or configuration input for ${context.metadata.name}.`,
    },
    {
      id: "node2",
      label: "Entry Module",
      layer: "Router",
      fileRef: fallbackRefs[1] ?? fallbackRefs[0] ?? "README.md",
      role: "Bootstraps dependencies and directs execution to the core modules.",
    },
    {
      id: "node3",
      label: `${stackLabel} Core`,
      layer: "Core",
      fileRef: fallbackRefs[2] ?? fallbackRefs[0] ?? "README.md",
      role: `Implements the primary ${context.metadata.language} domain logic.`,
    },
    {
      id: "node4",
      label: "Response Output",
      layer: "Output",
      fileRef: fallbackRefs[3] ?? fallbackRefs[0] ?? "README.md",
      role: "Formats and returns the final result or exported API surface.",
    },
  ];
}

function normalizeFlowNodes(
  rawNodes: unknown,
  guidedTour: GuidedTourStep[],
  techStack: TechStackItem[],
  context: GitHubRepoContext
): FlowNodeItem[] {
  if (!Array.isArray(rawNodes)) {
    return buildFallbackFlowNodes(guidedTour, techStack, context);
  }

  const cleaned = rawNodes
    .filter(
      (item): item is FlowNodeItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.label === "string" &&
        item.label.trim().length > 0
    )
    .slice(0, 5)
    .map((item, idx) => ({
      id: item.id?.trim() || `node${idx + 1}`,
      label: item.label.trim(),
      layer: item.layer?.trim() || "Module",
      fileRef:
        item.fileRef?.replace(/^\/+/, "").trim() ||
        guidedTour[idx]?.path ||
        context.files[0]?.path ||
        "README.md",
      role:
        item.role?.trim() ||
        `Processes data inside ${item.fileRef || item.label}.`,
    }));

  return cleaned.length >= 3
    ? cleaned
    : buildFallbackFlowNodes(guidedTour, techStack, context);
}

function clampScore(value: unknown, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeTelemetry(
  rawTelemetry: unknown,
  context: GitHubRepoContext,
  techStack: TechStackItem[]
): RepoTelemetry {
  const hasReadme = context.files.some((f) =>
    f.path.toLowerCase().includes("readme")
  );
  const hasManifest = context.files.some((f) =>
    /package\.json|requirements\.txt|pyproject\.toml|go\.mod|cargo\.toml/i.test(
      f.path
    )
  );
  const folderCount = new Set(
    context.treePaths
      .filter((p) => p.includes("/"))
      .map((p) => p.split("/")[0])
  ).size;

  const fallbackModularity = Math.min(94, 64 + folderCount * 4);
  const fallbackClarity = hasReadme ? 84 : 66;
  const fallbackSetupEase = hasManifest ? 86 : 68;
  const fallbackPattern =
    techStack[0]?.name && context.metadata.language !== "Unknown"
      ? `${context.metadata.language} Modular Architecture`
      : "Modular Repository";

  if (!rawTelemetry || typeof rawTelemetry !== "object") {
    return {
      modularity: fallbackModularity,
      clarity: fallbackClarity,
      setupEase: fallbackSetupEase,
      pattern: fallbackPattern,
    };
  }

  const t = rawTelemetry as Partial<RepoTelemetry>;
  return {
    modularity: clampScore(t.modularity, fallbackModularity),
    clarity: clampScore(t.clarity, fallbackClarity),
    setupEase: clampScore(t.setupEase, fallbackSetupEase),
    pattern:
      typeof t.pattern === "string" && t.pattern.trim()
        ? t.pattern.trim()
        : fallbackPattern,
  };
}

function ensureNonEmptyAnalysis(
  parsed: Partial<RepoAnalysis>,
  context: GitHubRepoContext
): RepoAnalysis {
  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim()
      ? parsed.summary.trim()
      : `${context.metadata.fullName} is a ${context.metadata.language} project. ${context.metadata.description}`;

  const techStack =
    Array.isArray(parsed.techStack) &&
    parsed.techStack.some((t) => t?.name?.trim())
      ? parsed.techStack.filter((t) => t?.name?.trim())
      : buildFallbackTechStack(context);

  const architectureOverview =
    typeof parsed.architectureOverview === "string" &&
    parsed.architectureOverview.trim()
      ? parsed.architectureOverview.trim()
      : `${context.metadata.fullName} organizes its ${context.metadata.language} codebase across ${context.treePaths.length} tracked files, anchored by ${context.files.map((f) => f.path).join(", ") || "its root entry modules"}.`;

  const keyFolders =
    Array.isArray(parsed.keyFolders) &&
    parsed.keyFolders.some((f) => f?.path?.trim())
      ? parsed.keyFolders.filter((f) => f?.path?.trim())
      : buildFallbackKeyFolders(context);

  const quickStart =
    Array.isArray(parsed.quickStart) &&
    parsed.quickStart.some((cmd) => typeof cmd === "string" && cmd.trim())
      ? parsed.quickStart.filter(
          (cmd): cmd is string => typeof cmd === "string" && cmd.trim().length > 0
        )
      : buildFallbackQuickStart(context);

  const guidedTour = normalizeGuidedTour(parsed.guidedTour, context);
  const flowNodes = normalizeFlowNodes(
    parsed.flowNodes,
    guidedTour,
    techStack,
    context
  );
  const telemetry = normalizeTelemetry(parsed.telemetry, context, techStack);

  return {
    summary,
    techStack,
    architectureOverview,
    keyFolders,
    quickStart,
    guidedTour,
    flowNodes,
    telemetry,
  };
}

/**
 * Sends repository tree and key file contents to Gemini with a 10s per-model timeout
 * and automatic fallback across gemini-4-hydrogen (low) -> gemini-3.8-flash (low) -> gemini-3.6-flash (minimal).
 */
export async function analyzeRepositoryWithGemini(
  context: GitHubRepoContext
): Promise<GeminiAnalysisResult> {
  try {
    const { text, modelUsed } = await runWithModelFallback(
      buildAnalysisPrompt(context),
      {
        responseMimeType: "application/json",
        responseSchema: ANALYSIS_SCHEMA,
        temperature: 0.2,
      }
    );

    const parsed = JSON.parse(text) as Partial<RepoAnalysis>;
    return {
      modelUsed,
      analysis: ensureNonEmptyAnalysis(parsed, context),
    };
  } catch (error: unknown) {
    if (isRetryableModelError(error)) {
      console.warn(
        "[RepoLens] All Gemini models timed out or returned 503/429; returning guaranteed GitHub-derived fallback analysis."
      );
      return {
        modelUsed: "github-fallback",
        analysis: ensureNonEmptyAnalysis({}, context),
      };
    }
    throw error;
  }
}

/**
 * Answers a user's question about a repository grounded in its summary and fetched files,
 * using the 10s per-model timeout and fast fallback chain.
 */
export async function askRepositoryWithGemini(
  payload: AskRequestPayload
): Promise<AskResponse> {
  const fileContext =
    payload.files.length > 0
      ? payload.files
          .slice(0, 6)
          .map(
            (file) =>
              `=== FILE: ${file.path} ===\n${file.content.slice(0, 4000)}\n=== END FILE ===`
          )
          .join("\n\n")
      : "No file contents were provided.";

  const prompt = [
    "You are RepoLens AI, a friendly and concise software mentor.",
    "Answer the developer's question below using ONLY the provided repository summary and fetched file contents.",
    "Keep the answer concise, beginner-friendly, well-structured (short paragraphs or bullet points), and cite exact file names or symbols where helpful.",
    "If something is not visible in the provided files, briefly state what is shown and what cannot be confirmed from these files.",
    "",
    `Repository: ${payload.repoName}`,
    `Summary: ${payload.summary}`,
    "",
    "=== FETCHED FILES ===",
    fileContext,
    "",
    `=== QUESTION ===\n${payload.question.trim()}`,
  ].join("\n");

  const { text, modelUsed } = await runWithModelFallback(prompt, {
    temperature: 0.3,
  });

  return {
    answer: text,
    modelUsed,
  };
}
