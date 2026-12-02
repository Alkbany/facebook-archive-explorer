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

  it('summarizes HTML nesting, text lengths, link kinds, and table shapes without exporting content', async () => {
    const report = await createDiagnosticSample([
      { relativePath: 'pages/index.html', sectionKey: 'pages', detectedFormat: 'html', fileSizeBytes: 400 }
    ], async () => '<html><body><section class="page-section"><div class="page-card"><h2>Private Page Name</h2>' +
      '<p>Private page description that must not be copied into the report.</p>' +
      '<a href="https://private.example/page">Private link label</a>' +
      '<a href="../relative.html">Relative link label</a>' +
      '<table><tr><th>Field</th><td>Private value</td></tr></table>' +
      '</div></section></body></html>');

    const structure = report.files[0].structure as {
      nodeContexts: Array<{ path: string; count: number }>;
      textLengthBuckets: Record<string, number>;
      linkKinds: Record<string, number>;
      tables: Array<{ rowCount: number; headerCellCount: number; dataCellCount: number; rowShapes: Array<{ shape: string; count: number }> }>;
    };
    const serialized = JSON.stringify(report);
    expect(report.schemaVersion).toBe(3);
    expect(structure.nodeContexts.some((item) => item.path.includes('section.page-section') && item.path.includes('div.page-card'))).toBe(true);
    expect(structure.textLengthBuckets['17-64']).toBeGreaterThan(0);
    expect(structure.linkKinds).toMatchObject({ external: 1, relative: 1 });
    expect(structure.tables[0]).toMatchObject({
      rowCount: 1,
      headerCellCount: 1,
      dataCellCount: 1,
      rowShapes: [{ shape: 'th:1,td:1', count: 1 }]
    });
    expect(serialized).not.toContain('Private Page Name');
    expect(serialized).not.toContain('Private page description');
    expect(serialized).not.toContain('Private link label');
    expect(serialized).not.toContain('private.example');
    expect(serialized).not.toContain('Private value');
    expect(serialized).not.toContain('relative.html');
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

  it('samples every known section fairly instead of letting a large section starve the rest', async () => {
    const sections = [
      'about_you', 'ads', 'apps_and_websites', 'calls_and_messages', 'comments',
      'events', 'following_and_followers', 'friends', 'groups', 'likes_and_reactions',
      'location', 'marketplace', 'messages', 'other_activity', 'pages',
      'payment_history', 'photos_and_videos', 'posts', 'profile_information',
      'saved_items_and_collections', 'search_history', 'security_and_login_information',
      'your_places'
    ];
    const sources = Array.from({ length: 3 }, (_, rank) =>
      sections.map((section) => ({
        relativePath: `${section}/${rank}.json`,
        sectionKey: section,
        detectedFormat: 'json' as const,
        fileSizeBytes: 20
      }))
    ).flat();

    const report = await createDiagnosticSample(sources, async () => '{}');
    expect(report.files).toHaveLength(sections.length * 3);
    expect(report.sections).toEqual([...sections].sort());
    expect(report.omitted.filesBeyondSampleLimit).toBe(0);
  });

  it('groups unknown section names into one bounded sampling bucket', async () => {
    const sources = Array.from({ length: 8 }, (_, index) => ({
      relativePath: `private-folder-${index}/data.json`,
      sectionKey: `private-folder-${index}`,
      detectedFormat: 'json' as const,
      fileSizeBytes: 20
    }));
    const report = await createDiagnosticSample(sources, async () => '{}');
    expect(report.files).toHaveLength(3);
    expect(report.sections).toEqual(['unknown_section']);
    expect(JSON.stringify(report)).not.toContain('private-folder-');
    expect(report.omitted.filesBeyondSampleLimit).toBe(5);
  });

  it('summarizes the bounded HTML prefix of files larger than the per-file limit', async () => {
    let called = false;
    const html = '<div class="large-activity-card"><span>Private text is never exported</span></div>';
    const report = await createDiagnosticSample([
      { relativePath: 'large/posts.html', sectionKey: 'posts', detectedFormat: 'html', fileSizeBytes: 2 * 1024 * 1024 }
    ], async (_path, maxBytes, format) => {
      called = true;
      expect(maxBytes).toBe(256 * 1024);
      expect(format).toBe('html');
      return html;
    });

    expect(called).toBe(true);
    expect(report.files[0].status).toBe('sampled_prefix');
    expect(report.files[0].structure).toMatchObject({
      classTokens: expect.arrayContaining(['large-activity-card'])
    });
    expect(report.omitted.prefixSampledFiles).toBe(1);
    expect(JSON.stringify(report)).not.toContain('Private text');
  });

  it('does not parse or read oversized JSON files as if a prefix were a full document', async () => {
    let called = false;
    const report = await createDiagnosticSample([
      { relativePath: 'large/data.json', sectionKey: 'posts', detectedFormat: 'json', fileSizeBytes: 300 * 1024 }
    ], async () => { called = true; return '{}'; });
    expect(called).toBe(false);
    expect(report.files[0].status).toBe('too_large');
    expect(report.omitted.oversizedFiles).toBe(1);
    expect(report.omitted.prefixSampledFiles).toBe(0);
  });
});
