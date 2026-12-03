export type LocalModelExecutionDevice = 'dml' | 'cpu';
export type LocalModelFallbackReasonCode = 'DML_NOT_AVAILABLE' | 'DML_INITIALIZATION_FAILED';
export interface LocalModelExecutionStatus {
  executionDevice: LocalModelExecutionDevice | null;
  deviceFallbackReasonCode: LocalModelFallbackReasonCode | null;
}