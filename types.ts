export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueCategory = 'layout' | 'typography' | 'color' | 'spacing' | 'resolution' | 'other';

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  severity: IssueSeverity;
  category: IssueCategory;
  expected: string;
  actual: string;
  resolved?: boolean;
}

export interface ImageMeta {
  width: number;
  height: number;
  name?: string;
}

export interface DiffResult {
  diffImageUrl: string;
  matchPercentage: number;
  totalPixels: number;
  mismatchedPixels: number;
  threshold: number;
  dimensions: {
    expected: { width: number; height: number };
    actual: { width: number; height: number };
  };
}

export interface AuditHistoryEntry {
  id: string;
  timestamp: number;
  label: string;
  targetWidth: number;
  targetHeight: number;
  matchPercentage: number;
  issueCount: number;
  figmaImage: string;
  actualImage: string;
  diffResult: DiffResult;
  issues: AuditIssue[];
}

export type ActiveSection = 'workspace' | 'inspector' | 'findings' | 'history';

export interface ViewportPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  group: 'Mobile' | 'Tablet' | 'Desktop';
}

export interface ComparisonState {
  figmaImage: string | null;
  figmaMeta: ImageMeta | null;
  figmaToken: string;
  figmaFileUrl: string;
  actualImage: string | null;
  actualMeta: ImageMeta | null;
  actualUrl: string;
  useUrl: boolean;
  useFigmaLive: boolean;
  targetWidth: number;
  targetHeight: number;
  diffThreshold: number;
  isComparing: boolean;
  compareStage: 'idle' | 'pixels' | 'ai';
  isLoadingFigma: boolean;
  issues: AuditIssue[];
  diffResult: DiffResult | null;
  aiNotice: string | null;
}
