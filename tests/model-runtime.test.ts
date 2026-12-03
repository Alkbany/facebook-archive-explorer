import { describe, expect, it, vi } from 'vitest';
import { getLocalModelDevicePlan, loadWithLocalDeviceFallback } from '../src/main/database/model-runtime';

describe('local model execution provider selection', () => {
  it('prefers DirectML on Windows when the backend exposes it', () => {
    const plan = getLocalModelDevicePlan({ env: { backends: { onnx: { getSupportedDevices: () => ['dml', 'webgpu', 'cpu'] } } } }, 'win32');
    expect(plan).toEqual({ devices: ['dml', 'cpu'], fallbackReasonCode: null });
  });
  it('uses CPU when DirectML is not exposed', () => {
    const plan = getLocalModelDevicePlan({ env: { backends: { onnx: { getSupportedDevices: () => ['webgpu', 'cpu'] } } } }, 'win32');
    expect(plan).toEqual({ devices: ['cpu'], fallbackReasonCode: 'DML_NOT_AVAILABLE' });
  });
  it('uses CPU on non-Windows platforms', () => {
    const plan = getLocalModelDevicePlan({ env: { backends: { onnx: { getSupportedDevices: () => ['dml', 'cpu'] } } } }, 'linux');
    expect(plan).toEqual({ devices: ['cpu'], fallbackReasonCode: 'DML_NOT_AVAILABLE' });
  });
  it('falls back to CPU if DirectML initialization fails', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('DML init failed')).mockResolvedValueOnce({ ok: true });
    const result = await loadWithLocalDeviceFallback({ devices: ['dml', 'cpu'], fallbackReasonCode: null }, load);
    expect(load).toHaveBeenNthCalledWith(1, 'dml');
    expect(load).toHaveBeenNthCalledWith(2, 'cpu');
    expect(result).toEqual({ model: { ok: true }, executionDevice: 'cpu', deviceFallbackReasonCode: 'DML_INITIALIZATION_FAILED' });
  });
  it('reports DML only after a successful DML initialization', async () => {
    const load = vi.fn(async (device: 'dml' | 'cpu') => ({ device }));
    const result = await loadWithLocalDeviceFallback({ devices: ['dml', 'cpu'], fallbackReasonCode: null }, load);
    expect(result.executionDevice).toBe('dml');
    expect(result.deviceFallbackReasonCode).toBeNull();
  });
});