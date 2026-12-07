"use client";

import { FormEvent, useState } from "react";
import type { AskResponse, FetchedFile } from "@/types/repolens";

interface AskRepoTabProps {
  repoName: string;
  summary: string;
  fetchedFiles: FetchedFile[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  modelUsed?: string;
}

const STARTER_QUESTIONS = [
  "How does the main feature work?",
  "How do I run this locally?",
  "What should I improve first?",
];

export default function AskRepoTab({
  repoName,
  summary,
  fetchedFiles,
}: AskRepoTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoName,
          summary,
          files: fetchedFiles,
          question: trimmed,
        }),
      });

      const data = (await response.json()) as AskResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status}).`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          modelUsed: data.modelUsed,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to answer that question right now."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitQuestion(question);
  }

  return (
    <section className="rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-card)] backdrop-blur-md">
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Ask Repo AI
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Grounded in {fetchedFiles.length} fetched files from{" "}
            <span className="font-mono text-[var(--accent-primary-text)]">
              {repoName}
            </span>
          </p>
        </div>

        {/* 3 Starter Question Chips */}
        <div className="flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={loading}
              onClick={() => submitQuestion(chip)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="mb-5 max-h-[420px] min-h-[220px] space-y-4 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
        {messages.length === 0 && !loading && (
          <div className="flex h-44 flex-col items-center justify-center text-center">
            <span className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary-text)]">
              Ready for Q&amp;A
            </span>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Ask anything about this repository
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--text-muted)]">
              Click one of the starter chips above or type your own question
              below to get answers grounded in the repository&apos;s real code.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={[
              "animate-fade-slide flex gap-3",
              msg.role === "user" ? "justify-end" : "justify-start",
            ].join(" ")}
          >
            <div
              className={[
                "max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "user"
                  ? "border border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]",
              ].join(" ")}
            >
              <div className="whitespace-pre-line">{msg.content}</div>
              {msg.role === "assistant" && msg.modelUsed && (
                <div className="mt-2 flex justify-end">
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {msg.modelUsed}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-xs text-[var(--accent-primary-text)]">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              <span>Reading repository files and crafting an answer...</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/45 bg-rose-500/10 p-3.5 text-xs text-rose-400">
          {error}
        </div>
      )}

      {/* Question Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
          placeholder={`Ask a question about ${repoName}...`}
          aria-label="Ask a question about the repository"
          className="flex-1 rounded-xl border border-[var(--border-card)] bg-[var(--bg-inset)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            background:
              "linear-gradient(135deg, var(--btn-from), var(--btn-to))",
            color: "var(--btn-text)",
          }}
        >
          <span>{loading ? "Thinking..." : "Ask AI →"}</span>
        </button>
      </form>
    </section>
  );
}
