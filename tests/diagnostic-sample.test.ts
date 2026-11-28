import { describe, expect, it } from 'vitest';
import { createDiagnosticSample } from '../src/main/import/diagnostic-sample';

describe('anonymized diagnostic sample', () => {
  it('preserves JSON field structure while replacing all string values', async () => {
    const report = await createDiagnosticSample([
      { relativePath: 'private/path.json', sectionKey: 'messages', detectedFormat: 'json', fileSizeBytes: 80 }
    ], async () => JSON.stringify({
      participants: [{ name: 'Real Person', id: '123456789' }],
      timestamp: 1700000000,
      message: 'A private message',
      url: 'https://private.example/profile'
    }));

    const serialized = JSON.stringify(report);
    expect(serialized).toContain('participants');
    expect(serialized).toContain('SAMPLE_ID');
    expect(serialized).toContain('1600000000');
    expect(serialized).toContain('https://example.invalid/sample');
    expect(serialized).not.toContain('Real Person');
    expect(serialized).not.toContain('A private message');
    expect(serialized).not.toContain('private.example');
    expect(serialized).not.toContain('private/path.json');
    expect(report.privacy.rawTextIncluded).toBe(false);
  });

  it('does not export arbitrary folder-derived section names', async () => {
    const report = await createDiagnosticSample([
      { relativePath: 'private-personal-folder/data.json', sectionKey: 'private-personal-folder', detectedFormat: 'json', fileSizeBytes: 2 }
    ], async () => '{}');

    const serialized = JSON.stringify(report);
    expect(serialized).toContain('unknown_section');
    expect(serialized).not.toContain('private-personal-folder');
  });

  it('summarizes HTML tags and safe class tokens without exporting text or attributes', async () => {
    const report = await createDiagnosticSample([
      { relativePath: 'friends/index.html', sectionKey: 'friends', detectedFormat: 'html', fileSizeBytes: 50 }
    ], async () => '<div class="friend-card"><span>Real Name</span><a href="https://private.example">Secret</a></div>');

    const serialized = JSON.stringify(report);
    expect(serialized).toContain('friend-card');
    expect(serialized).toContain('"div":1');
    expect(serialized).not.toContain('Real Name');
    expect(serialized).not.toContain('Secret');
    expect(serialized).not.toContain('private.example');
  });

  it('bounds file count per section and total bytes read', async () => {
    const sources = Array.from({ length: 8 }, (_, index) => ({
      relativePath: `section/${index}.json`,
      sectionKey: 'section',
      detectedFormat: 'json' as const,
      fileSizeBytes: 20
    }));
    let reads = 0;
    const report = await createDiagnosticSample(sources, async (_path, maxBytes) => {
      reads += 1;
      expect(maxBytes).toBe(256 * 1024);
      return '{}';
    });
    expect(reads).toBe(3);
    expect(report.files).toHaveLength(3);
    expect(report.omitted.filesBeyondSampleLimit).toBe(5);
  });

  it('reports candidates omitted by the indexed-candidate cap', async () => {
    const report = await createDiagnosticSample([], async () => '{}', 5_500);
    expect(report.omitted.candidatesBeyondIndexLimit).toBe(500);
  });

  it('does not read files above the per-file limit', async () => {
    let called = false;
    const report = await createDiagnosticSample([
      { relativePath: 'large.json', sectionKey: 'large', detectedFormat: 'json', fileSizeBytes: 300 * 1024 }
    ], async () => { called = true; return '{}'; });
    expect(called).toBe(false);
    expect(report.files[0].status).toBe('too_large');
    expect(report.omitted.oversizedFiles).toBe(1);
  });
});
