export interface ArchiveAssistantHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ArchiveAssistantCitation {
  sourceId: string;
  recordId: number;
  sectionKey: string;
  recordType: string;
  sourcePath: string;
  sourceFileId?: number;
  sourceCardIndex: number;
  dateRaw: string | null;
  title: string | null;
  excerpt: string;
  snapshotId?: string;
  snapshotLabel?: string;
  comparisonSide?: 'baseline' | 'compared';
}

export interface ArchiveAssistantComparisonSelection {
  baselineSnapshotId: string;
  comparedSnapshotId: string;
}

export interface ArchiveAssistantAnswer {
  answer: string;
  citations: ArchiveAssistantCitation[];
  evidenceCount: number;
  retrievalScope: {
    snapshotId: string;
    comparedSnapshotId?: string;
    sectionKey: string | null;
    year: number | null;
  };
}

export type AiAssistantPhase = 'disabled' | 'idle' | 'downloading' | 'loading' | 'ready' | 'error';

import type { LocalModelExecutionStatus } from './local-ai-runtime';

export interface AiAssistantStatus extends LocalModelExecutionStatus {
  enabled: boolean;
  modelId: string;
  modelVersion: string;
  phase: AiAssistantPhase;
  progressPercent: number | null;
  lastErrorCode: string | null;
}

export interface AiAssistantHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}
