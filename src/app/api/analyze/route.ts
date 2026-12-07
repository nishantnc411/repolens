import { NextResponse } from "next/server";
import { fetchGitHubRepoContext, GitHubApiError } from "@/lib/github";
import { analyzeRepositoryWithGemini } from "@/lib/gemini";
import type { AnalyzeResponse } from "@/types/repolens";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AnalyzeRequestBody {
  repoUrl?: unknown;
}

export async function POST(request: Request) {
  try {
    let body: AnalyzeRequestBody;
    try {
      body = (await request.json()) as AnalyzeRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (typeof body.repoUrl !== "string") {
      return NextResponse.json(
        { error: "Please provide a valid GitHub repository URL." },
        { status: 400 }
      );
    }

    const context = await fetchGitHubRepoContext(body.repoUrl);
    const { analysis, modelUsed } = await analyzeRepositoryWithGemini(context);

    const fetchedFiles =
      context.files.length > 0
        ? context.files
        : [
            {
              path: context.treePaths[0] || "README.md",
              content: `# ${context.metadata.fullName}\n\n${context.metadata.description}\n\nPrimary Language: ${context.metadata.language}\nRepository URL: ${context.metadata.url}`,
            },
          ];

    const payload: AnalyzeResponse = {
      metadata: context.metadata,
      analysis,
      analyzedFiles: fetchedFiles.map((f) => f.path),
      fetchedFiles,
      treePaths: context.treePaths,
      treePathCount: context.treePaths.length,
      modelUsed,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof GitHubApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred while analyzing the repository.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
