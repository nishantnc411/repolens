import type { RepoMetadata } from "@/types/repolens";

const MAX_TREE_PATHS = 100;
const MAX_KEY_FILES = 4;
const MAX_FILE_CHARS = 4000;
const GITHUB_FETCH_TIMEOUT_MS = 15000;

const READABLE_CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".rb",
  ".php",
  ".cs",
  ".cpp",
  ".c",
  ".h",
  ".swift",
  ".md",
  ".json",
  ".toml",
  ".yaml",
  ".yml",
]);

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "bun.lock",
  "cargo.lock",
  "poetry.lock",
  "gemfile.lock",
  "composer.lock",
  "pipfile.lock",
  "uv.lock",
  "npm-shrinkwrap.json",
  "shrinkwrap.yaml",
]);

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".svg",
  ".webp",
  ".ico",
  ".bmp",
  ".tiff",
  ".tif",
  ".avif",
  ".heic",
  ".psd",
]);

const ENTRY_FILE_CANDIDATES = [
  "src/app/page.tsx",
  "src/app/page.ts",
  "src/app/layout.tsx",
  "app/page.tsx",
  "app/layout.tsx",
  "src/index.ts",
  "src/index.tsx",
  "src/index.js",
  "src/main.ts",
  "src/main.tsx",
  "src/main.js",
  "src/app.ts",
  "src/app.tsx",
  "src/server.ts",
  "src/server.js",
  "index.ts",
  "index.js",
  "main.ts",
  "main.js",
  "app.ts",
  "app.js",
  "server.ts",
  "server.js",
  "src/main.py",
  "src/app.py",
  "main.py",
  "app.py",
  "manage.py",
  "src/main.rs",
  "src/lib.rs",
  "main.go",
  "cmd/main.go",
];

export class GitHubApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
  }
}

export interface ParsedGitHubUrl {
  owner: string;
  repo: string;
}

export interface FetchedFileContent {
  path: string;
  content: string;
}

export interface GitHubRepoContext {
  metadata: RepoMetadata;
  treePaths: string[];
  files: FetchedFileContent[];
}

/**
 * Parses and cleans a public GitHub repository URL, extracting only owner and repo
 * while ignoring suffixes like /settings/pages, /tree/main, or .git.
 */
export function parseGitHubRepoUrl(rawUrl: string): ParsedGitHubUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new GitHubApiError("Please enter a GitHub repository URL.", 400);
  }

  const normalizedInput = /^(www\.)?github\.com\//i.test(trimmed)
    ? `https://${trimmed}`
    : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(normalizedInput);
  } catch {
    throw new GitHubApiError(
      "Invalid URL format. Expected https://github.com/owner/repo.",
      400
    );
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new GitHubApiError(
      "Invalid URL protocol. Expected https://github.com/owner/repo.",
      400
    );
  }

  if (host !== "github.com" && host !== "www.github.com") {
    throw new GitHubApiError(
      "Only GitHub repository URLs (https://github.com/owner/repo) are supported.",
      400
    );
  }

  const segments = parsed.pathname.split("/").filter(Boolean);

  if (segments.length < 2) {
    throw new GitHubApiError(
      "Incomplete GitHub URL. Expected https://github.com/owner/repo.",
      400
    );
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");
  const validName = /^[A-Za-z0-9._-]+$/;
  if (!repo || !validName.test(owner) || !validName.test(repo)) {
    throw new GitHubApiError(
      "Repository owner or name contains invalid characters.",
      400
    );
  }

  return { owner, repo };
}

function buildGitHubHeaders(accept = "application/vnd.github+json"): HeadersInit {
  const headers: Record<string, string> = {
    Accept: accept,
    "User-Agent": "RepoLens-App",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

async function fetchGitHubJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: buildGitHubHeaders(),
    cache: "no-store",
    signal: AbortSignal.timeout(GITHUB_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new GitHubApiError(
        "Repository not found or is private (404). Please verify it is a public GitHub repository.",
        404
      );
    }
    if (response.status === 401) {
      throw new GitHubApiError(
        "GitHub authentication failed (401). Please check GITHUB_TOKEN in your .env file.",
        401
      );
    }
    if (response.status === 403 || response.status === 429) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      if (remaining === "0") {
        throw new GitHubApiError(
          `GitHub API rate limit exceeded (${response.status}). Verify GITHUB_TOKEN in .env or try again later.`,
          429
        );
      }
      throw new GitHubApiError(
        `Access denied by GitHub API (${response.status}). The repository may be private or restricted.`,
        403
      );
    }
    throw new GitHubApiError(
      `GitHub API request failed (${response.status}).`,
      response.status
    );
  }

  return (await response.json()) as T;
}

function shouldIgnorePath(filePath: string): boolean {
  const segments = filePath.split("/");
  const hasIgnoredDir = segments.some((seg) => {
    const lower = seg.toLowerCase();
    return lower === "node_modules" || lower === ".git";
  });
  if (hasIgnoredDir) return true;

  const fileName = segments[segments.length - 1]?.toLowerCase() ?? "";
  if (LOCKFILE_NAMES.has(fileName) || fileName.endsWith(".lock")) {
    return true;
  }

  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx !== -1) {
    const ext = fileName.slice(dotIdx);
    if (IMAGE_EXTENSIONS.has(ext)) {
      return true;
    }
  }

  return false;
}

/**
 * Selects up to 5 key files: README.md, package.json, requirements.txt, plus 1-2 main entry files.
 */
function selectKeyFiles(paths: string[]): string[] {
  const lowerToOriginal = new Map<string, string>();
  for (const p of paths) {
    lowerToOriginal.set(p.toLowerCase(), p);
  }

  const selected: string[] = [];
  const addIfPresent = (candidateLower: string) => {
    if (selected.length >= MAX_KEY_FILES) return;
    const match = lowerToOriginal.get(candidateLower);
    if (match && !selected.includes(match)) {
      selected.push(match);
    }
  };

  // Core metadata/doc files
  addIfPresent("readme.md");
  if (selected.length === 0) {
    const anyReadme = paths.find((p) => /^readme(\.[a-z]+)?$/i.test(p));
    if (anyReadme) selected.push(anyReadme);
  }
  addIfPresent("package.json");
  addIfPresent("requirements.txt");

  // Fallback manifests when neither package.json nor requirements.txt exists
  if (
    !lowerToOriginal.has("package.json") &&
    !lowerToOriginal.has("requirements.txt")
  ) {
    addIfPresent("pyproject.toml");
    addIfPresent("go.mod");
    addIfPresent("cargo.toml");
  }

  // Pick 1-2 main entry files (while staying within MAX_KEY_FILES)
  let entryCount = 0;
  for (const candidate of ENTRY_FILE_CANDIDATES) {
    if (selected.length >= MAX_KEY_FILES || entryCount >= 2) break;
    const match = lowerToOriginal.get(candidate.toLowerCase());
    if (match && !selected.includes(match)) {
      selected.push(match);
      entryCount++;
    }
  }

  // Heuristic fallback for packages structured under src/<pkg>/...
  if (entryCount < 2 && selected.length < MAX_KEY_FILES) {
    const heuristicMatches = paths.filter((p) => {
      const lower = p.toLowerCase();
      if (selected.includes(p)) return false;
      if (lower.includes("test") || lower.includes("spec")) return false;
      return (
        /^src\/[^/]+\.(ts|tsx|js|jsx|py|go|rs)$/.test(lower) ||
        /^src\/[^/]+\/(index|main|app|__init__)\.(ts|tsx|js|py)$/.test(lower)
      );
    });

    for (const match of heuristicMatches) {
      if (selected.length >= MAX_KEY_FILES || entryCount >= 2) break;
      selected.push(match);
      entryCount++;
    }
  }

  // Final fallback: fill up to MAX_KEY_FILES with shallow readable code files from the tree
  if (selected.length < MAX_KEY_FILES) {
    const readableFallbacks = paths
      .filter((p) => {
        if (selected.includes(p)) return false;
        const lower = p.toLowerCase();
        if (
          lower.includes("test") ||
          lower.includes("spec") ||
          lower.endsWith(".min.js") ||
          lower.endsWith(".d.ts")
        ) {
          return false;
        }
        const dotIdx = lower.lastIndexOf(".");
        if (dotIdx === -1) return false;
        return READABLE_CODE_EXTENSIONS.has(lower.slice(dotIdx));
      })
      .sort((a, b) => a.split("/").length - b.split("/").length);

    for (const fallback of readableFallbacks) {
      if (selected.length >= MAX_KEY_FILES) break;
      selected.push(fallback);
    }
  }

  return selected.slice(0, MAX_KEY_FILES);
}

async function fetchRawFile(
  owner: string,
  repo: string,
  filePath: string,
  ref: string
): Promise<FetchedFileContent | null> {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`;

  try {
    const response = await fetch(url, {
      headers: buildGitHubHeaders("application/vnd.github.raw+json"),
      cache: "no-store",
      signal: AbortSignal.timeout(GITHUB_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    const text = await response.text();
    return {
      path: filePath,
      content: text.slice(0, MAX_FILE_CHARS),
    };
  } catch {
    return null;
  }
}

interface RawGitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  default_branch: string;
  html_url: string;
  private: boolean;
}

interface RawGitHubTreeResponse {
  tree: Array<{
    path: string;
    type: string;
  }>;
}

/**
 * Fetches repository metadata, filtered file tree (max 100 paths), and up to 5 key file contents.
 */
export async function fetchGitHubRepoContext(
  rawUrl: string
): Promise<GitHubRepoContext> {
  const { owner, repo } = parseGitHubRepoUrl(rawUrl);

  const repoData = await fetchGitHubJson<RawGitHubRepo>(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  );

  if (repoData.private) {
    throw new GitHubApiError(
      "This repository is private. RepoLens only analyzes public GitHub repositories.",
      403
    );
  }

  const metadata: RepoMetadata = {
    name: repoData.name,
    fullName: repoData.full_name,
    description: repoData.description || "No description provided.",
    stars: repoData.stargazers_count ?? 0,
    language: repoData.language || "Unknown",
    defaultBranch: repoData.default_branch || "main",
    url: repoData.html_url,
  };

  const treeData = await fetchGitHubJson<RawGitHubTreeResponse>(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(metadata.defaultBranch)}?recursive=1`
  );

  const filteredPaths = (treeData.tree ?? [])
    .filter((item) => item.type === "blob" && item.path && !shouldIgnorePath(item.path))
    .map((item) => item.path);

  const treePaths = filteredPaths.slice(0, MAX_TREE_PATHS);
  const keyFilePaths = selectKeyFiles(filteredPaths);

  const fetchedResults = await Promise.all(
    keyFilePaths.map((filePath) =>
      fetchRawFile(owner, repo, filePath, metadata.defaultBranch)
    )
  );

  const files = fetchedResults.filter(
    (item): item is FetchedFileContent => item !== null
  );

  return {
    metadata,
    treePaths,
    files,
  };
}
