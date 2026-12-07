export interface RepoMetadata {
  name: string;
  fullName: string;
  description: string;
  stars: number;
  language: string;
  defaultBranch: string;
  url: string;
}

export interface TechStackItem {
  name: string;
  role: string;
}

export interface KeyFolderItem {
  path: string;
  purpose: string;
}

export interface GuidedTourStep {
  stepNumber: number;
  path: string;
  title: string;
  simpleExplanation: string;
  analogy: string;
  connectsTo: string;
}

export interface FlowNodeItem {
  id: string;
  label: string;
  layer: string;
  fileRef: string;
  role: string;
}

export interface RepoTelemetry {
  modularity: number;
  clarity: number;
  setupEase: number;
  pattern: string;
}

export interface RepoAnalysis {
  summary: string;
  techStack: TechStackItem[];
  architectureOverview: string;
  keyFolders: KeyFolderItem[];
  quickStart: string[];
  guidedTour: GuidedTourStep[];
  flowNodes: FlowNodeItem[];
  telemetry: RepoTelemetry;
}

export interface FetchedFile {
  path: string;
  content: string;
}

export interface AnalyzeResponse {
  metadata: RepoMetadata;
  analysis: RepoAnalysis;
  analyzedFiles: string[];
  fetchedFiles: FetchedFile[];
  treePaths: string[];
  treePathCount: number;
  modelUsed: string;
}

export interface AskRequestPayload {
  repoName: string;
  summary: string;
  files: FetchedFile[];
  question: string;
}

export interface AskResponse {
  answer: string;
  modelUsed: string;
}
