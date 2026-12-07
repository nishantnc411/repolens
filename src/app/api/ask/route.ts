import { NextResponse } from "next/server";
import { askRepositoryWithGemini } from "@/lib/gemini";
import type { FetchedFile } from "@/types/repolens";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AskRequestBody {
  repoName?: unknown;
  summary?: unknown;
  files?: unknown;
  question?: unknown;
}

export async function POST(request: Request) {
  try {
    let body: AskRequestBody;
    try {
      body = (await request.json()) as AskRequestBody;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const question =
      typeof body.question === "string" ? body.question.trim() : "";
    if (!question) {
      return NextResponse.json(
        { error: "Please enter a question to ask about the repository." },
        { status: 400 }
      );
    }

    const repoName =
      typeof body.repoName === "string" && body.repoName.trim()
        ? body.repoName.trim()
        : "GitHub Repository";

    const summary =
      typeof body.summary === "string" ? body.summary.trim() : "";

    const files: FetchedFile[] = Array.isArray(body.files)
      ? body.files.filter(
          (item): item is FetchedFile =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as FetchedFile).path === "string" &&
            typeof (item as FetchedFile).content === "string"
        )
      : [];

    const result = await askRepositoryWithGemini({
      repoName,
      summary,
      files,
      question,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to answer question about this repository.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
