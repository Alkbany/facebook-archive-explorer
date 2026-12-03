export type VisualSearchPhase = 'disabled' | 'idle' | 'downloading' | 'loading' | 'indexing' | 'ready' | 'error';

export interface VisualSearchStatus {
  enabled: boolean;
  modelId: string;
  modelVersion: string;
  phase: VisualSearchPhase;
  total: number;
  completed: number;
  pending: number;
  processing: number;
  failed: number;
  progressPercent: number | null;
  lastErrorCode: string | null;
}
