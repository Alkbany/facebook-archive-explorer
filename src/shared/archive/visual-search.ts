export type VisualSearchPhase = 'disabled' | 'idle' | 'downloading' | 'loading' | 'indexing' | 'ready' | 'error';

import type { LocalModelExecutionStatus } from './local-ai-runtime';

export interface VisualSearchStatus extends LocalModelExecutionStatus {
  /** E5 provider used to embed image captions and visual queries. */
  embeddingExecutionDevice: LocalModelExecutionStatus['executionDevice'];
  embeddingDeviceFallbackReasonCode: LocalModelExecutionStatus['deviceFallbackReasonCode'];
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
