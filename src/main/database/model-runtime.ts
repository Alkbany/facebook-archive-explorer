export type LocalModelExecutionDevice = 'dml' | 'cpu';
export type LocalModelFallbackReasonCode = 'DML_NOT_AVAILABLE' | 'DML_INITIALIZATION_FAILED';
export interface TransformersDeviceRuntime {
  env?: { backends?: { onnx?: { getSupportedDevices?: () => unknown } } };
}
export interface LocalModelDevicePlan { devices: LocalModelExecutionDevice[]; fallbackReasonCode: LocalModelFallbackReasonCode | null }
export function getLocalModelDevicePlan(runtime: TransformersDeviceRuntime, platform: NodeJS.Platform = process.platform): LocalModelDevicePlan {
  let supported: unknown;
  try { supported = runtime.env?.backends?.onnx?.getSupportedDevices?.(); } catch { supported = undefined; }
  const available = platform === 'win32' && Array.isArray(supported) && supported.includes('dml');
  return available ? { devices: ['dml', 'cpu'], fallbackReasonCode: null } : { devices: ['cpu'], fallbackReasonCode: 'DML_NOT_AVAILABLE' };
}
export async function loadWithLocalDeviceFallback<T>(plan: LocalModelDevicePlan, load: (device: LocalModelExecutionDevice) => Promise<T>): Promise<{ model: T; executionDevice: LocalModelExecutionDevice; deviceFallbackReasonCode: LocalModelFallbackReasonCode | null }> {
  if (plan.devices[0] === 'dml') {
    try { return { model: await load('dml'), executionDevice: 'dml', deviceFallbackReasonCode: null }; }
    catch { return { model: await load('cpu'), executionDevice: 'cpu', deviceFallbackReasonCode: 'DML_INITIALIZATION_FAILED' }; }
  }
  return { model: await load('cpu'), executionDevice: 'cpu', deviceFallbackReasonCode: plan.fallbackReasonCode ?? 'DML_NOT_AVAILABLE' };
}