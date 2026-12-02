import { load } from 'cheerio';
import { getArchiveSection } from '../../shared/archive/section-registry';

export interface DiagnosticSampleSourceFile {
  relativePath: string;
  sectionKey: string;
  detectedFormat: 'html' | 'json';
  fileSizeBytes: number | null;
}

export interface DiagnosticSampleReport {
  schemaVersion: 3;
  generatedAt: string;
  privacy: {
    localOnly: true;
    rawTextIncluded: false;
    mediaBytesIncluded: false;
    originalPathsIncluded: false;
    stringValues: 'replaced with synthetic placeholders';
  };
  limits: {
    maximumIndexedCandidates: number;
    maximumFilesPerSection: number;
    maximumFilesTotal: number;
    maximumBytesPerFile: number;
    maximumJsonDepth: number;
    maximumArrayItems: number;
    maximumHtmlElements: number;
    maximumHtmlContexts: number;
    maximumHtmlContextDepth: number;
  };
  sections: string[];
  files: Array<{
    section: string;
    format: 'html' | 'json';
    sizeBytes: number | null;
    status: 'sampled' | 'sampled_prefix' | 'too_large' | 'read_failed' | 'invalid_json';
    structure?: unknown;
  }>;
  omitted: {
    candidatesBeyondIndexLimit: number;
    filesBeyondSampleLimit: number;
    oversizedFiles: number;
    prefixSampledFiles: number;
    unreadableFiles: number;
  };
}

const MAX_CANDIDATES = 5_000;
const MAX_FILES_PER_SECTION = 3;
const MAX_FILES_TOTAL = 90;
const MAX_BYTES_PER_FILE = 256 * 1024;
const MAX_JSON_DEPTH = 8;
const MAX_ARRAY_ITEMS = 2;
const MAX_JSON_NODES = 3_000;
const MAX_HTML_ELEMENTS = 5_000;
const MAX_HTML_CONTEXTS = 80;
const MAX_HTML_CONTEXT_DEPTH = 4;
const MAX_HTML_TABLES = 20;

function syntheticString(key: string, value: string): string {
  const normalizedKey = key.toLocaleLowerCase();
  if (/(^|_)(url|uri|link)(_|$)/u.test(normalizedKey)) return 'https://example.invalid/sample';
  if (/(date|time|timestamp)/u.test(normalizedKey)) {
    if (/^\d{10,13}$/u.test(value)) return '1600000000';
    if (/^\d{4}-\d{2}-\d{2}/u.test(value)) return '2020-01-02T03:04:05.000Z';
    return '2020-01-02';
  }
  if (/(^|_)(id|identifier|uid)(_|$)/u.test(normalizedKey)) return 'SAMPLE_ID';
  return '[SAMPLE_TEXT]';
}

function safeObjectKey(key: string): string {
  if (key.length > 64 || key.includes('@') || /\d{5,}/u.test(key)) return '[dynamic-key]';
  if (!/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/u.test(key)) return '[redacted-key]';
  return key;
}

function sanitizeJson(value: unknown): unknown {
  let visited = 0;
  const visit = (current: unknown, key: string, depth: number): unknown => {
    visited += 1;
    if (visited > MAX_JSON_NODES || depth > MAX_JSON_DEPTH) return '[STRUCTURE_LIMIT]';
    if (current === null) return null;
    if (typeof current === 'string') return syntheticString(key, current);
    if (typeof current === 'number') return /(date|time|timestamp)/iu.test(key) ? 1_600_000_000 : 1;
    if (typeof current === 'boolean') return false;
    if (Array.isArray(current)) {
      return current.slice(0, MAX_ARRAY_ITEMS).map((item) => visit(item, key, depth + 1));
    }
    if (typeof current === 'object') {
      const output: Record<string, unknown> = {};
      for (const [childKey, childValue] of Object.entries(current).slice(0, 200)) {
        const safeKey = safeObjectKey(childKey);
        output[safeKey] = visit(childValue, safeKey, depth + 1);
      }
      return output;
    }
    return '[UNSUPPORTED_VALUE]';
  };
  return visit(value, 'root', 0);
}

function summarizeHtml(source: string): {
  tagCounts: Record<string, number>;
  classTokens: string[];
  elementCount: number;
  nodeContexts: Array<{ path: string; count: number }>;
  textLengthBuckets: Record<string, number>;
  linkKinds: Record<string, number>;
  tables: Array<{
    rowCount: number;
    headerCellCount: number;
    dataCellCount: number;
    rowShapes: Array<{ shape: string; count: number }>;
  }>;
} {
  const $ = load(source);
  const tagCounts: Record<string, number> = {};
  const classes = new Set<string>();
  const contextCounts = new Map<string, number>();
  const textLengthBuckets: Record<string, number> = {
    '1-16': 0,
    '17-64': 0,
    '65-256': 0,
    '257+': 0
  };
  const linkKinds: Record<string, number> = { external: 0, relative: 0, other: 0, missing: 0 };
  let elementCount = 0;

  const safeClasses = (element: any): string[] => {
    const classValue = $(element).attr('class') ?? '';
    return classValue.split(/\s+/u).filter((token: string) =>
      token.length > 0 &&
      token.length <= 40 &&
      /^[A-Za-z_-][A-Za-z0-9_-]*$/u.test(token) &&
      !/\d{5,}/u.test(token)
    );
  };

  $('*').each((_index, element) => {
    if (!('tagName' in element)) return;
    elementCount += 1;
    const tag = element.tagName.toLocaleLowerCase();
    tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    for (const token of safeClasses(element)) classes.add(token);

    if (_index < MAX_HTML_ELEMENTS) {
      const path: string[] = [];
      let cursor: any = element;
      while (cursor && path.length < MAX_HTML_CONTEXT_DEPTH) {
        if (cursor.type === 'tag' && cursor.tagName) {
          const nodeTag = cursor.tagName.toLocaleLowerCase();
          const nodeClasses = safeClasses(cursor).slice(0, 2);
          path.unshift(nodeTag + nodeClasses.map((token) => '.' + token).join(''));
        }
        cursor = cursor.parent;
      }
      if (path.length > 0) {
        const signature = path.join(' > ');
        contextCounts.set(signature, (contextCounts.get(signature) ?? 0) + 1);
      }
    }
  });

  $('body').find('*').addBack().contents().each((_index, node) => {
    if (node.type !== 'text') return;
    const length = (node.data ?? '').trim().length;
    if (length === 0) return;
    const bucket = length <= 16 ? '1-16' : length <= 64 ? '17-64' : length <= 256 ? '65-256' : '257+';
    textLengthBuckets[bucket] += 1;
  });

  $('a').each((_index, element) => {
    const href = ($(element).attr('href') ?? '').trim();
    if (!href) linkKinds.missing += 1;
    else if (/^https?:/iu.test(href)) linkKinds.external += 1;
    else if (href.startsWith('/') || href.startsWith('./') || href.startsWith('../') || href.startsWith('#') || href.startsWith('?') || !/^[a-z][a-z0-9+.-]*:/iu.test(href)) linkKinds.relative += 1;
    else linkKinds.other += 1;
  });

  const tables = $('table').toArray().slice(0, MAX_HTML_TABLES).map((table) => {
    const rows = $(table).find('tr').toArray();
    const rowShapes = new Map<string, number>();
    let headerCellCount = 0;
    let dataCellCount = 0;
    for (const row of rows) {
      const headers = $(row).find('th').length;
      const cells = $(row).find('td').length;
      headerCellCount += headers;
      dataCellCount += cells;
      const shape = `th:${headers},td:${cells}`;
      rowShapes.set(shape, (rowShapes.get(shape) ?? 0) + 1);
    }
    return {
      rowCount: rows.length,
      headerCellCount,
      dataCellCount,
      rowShapes: [...rowShapes.entries()].map(([shape, count]) => ({ shape, count })).slice(0, 20)
    };
  });

  return {
    tagCounts: Object.fromEntries(Object.entries(tagCounts).sort(([a], [b]) => a.localeCompare(b))),
    classTokens: [...classes].sort().slice(0, 100),
    elementCount,
    nodeContexts: [...contextCounts.entries()]
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
      .slice(0, MAX_HTML_CONTEXTS),
    textLengthBuckets,
    linkKinds,
    tables
  };
}

/** Builds a bounded structural report without copying original text or media content. */
export async function createDiagnosticSample(
  sourceFiles: readonly DiagnosticSampleSourceFile[],
  readText: (relativePath: string, maxBytes: number, format: 'html' | 'json') => Promise<string>,
  totalCandidateCount = sourceFiles.length
): Promise<DiagnosticSampleReport> {
  const candidates = sourceFiles.slice(0, MAX_CANDIDATES);
  const counts = new Map<string, number>();
  const selected: DiagnosticSampleSourceFile[] = [];
  let filesBeyondSampleLimit = 0;
  for (const file of candidates) {
    // Unknown/custom folder names share one bucket so they cannot consume
    // the sample budget or reveal arbitrary section labels.
    const bucket = getArchiveSection(file.sectionKey) ? file.sectionKey : 'unknown_section';
    const count = counts.get(bucket) ?? 0;
    if (count >= MAX_FILES_PER_SECTION || selected.length >= MAX_FILES_TOTAL) {
      filesBeyondSampleLimit += 1;
      continue;
    }
    counts.set(bucket, count + 1);
    selected.push(file);
  }

  const files: DiagnosticSampleReport['files'] = [];
  let oversizedFiles = 0;
  let prefixSampledFiles = 0;
  let unreadableFiles = 0;
  for (const file of selected) {
    const base = {
      section: getArchiveSection(file.sectionKey) ? file.sectionKey : 'unknown_section',
      format: file.detectedFormat,
      sizeBytes: file.fileSizeBytes
    } as const;
    const exceedsPrefixLimit = file.fileSizeBytes !== null && file.fileSizeBytes > MAX_BYTES_PER_FILE;
    // JSON.parse requires a complete document, so large JSON files remain
    // explicitly skipped rather than presenting a truncated prefix as valid.
    if (exceedsPrefixLimit && file.detectedFormat === 'json') {
      oversizedFiles += 1;
      files.push({ ...base, status: 'too_large' });
      continue;
    }
    try {
      const source = await readText(file.relativePath, MAX_BYTES_PER_FILE, file.detectedFormat);
      if (file.detectedFormat === 'json') {
        try {
          files.push({ ...base, status: 'sampled', structure: sanitizeJson(JSON.parse(source) as unknown) });
        } catch {
          files.push({ ...base, status: 'invalid_json' });
        }
      } else {
        if (exceedsPrefixLimit) prefixSampledFiles += 1;
        files.push({
          ...base,
          status: exceedsPrefixLimit ? 'sampled_prefix' : 'sampled',
          structure: summarizeHtml(source)
        });
      }
    } catch {
      unreadableFiles += 1;
      files.push({ ...base, status: 'read_failed' });
    }
  }

  return {
    schemaVersion: 3,
    generatedAt: new Date().toISOString(),
    privacy: {
      localOnly: true,
      rawTextIncluded: false,
      mediaBytesIncluded: false,
      originalPathsIncluded: false,
      stringValues: 'replaced with synthetic placeholders'
    },
    limits: {
      maximumIndexedCandidates: MAX_CANDIDATES,
      maximumFilesPerSection: MAX_FILES_PER_SECTION,
      maximumFilesTotal: MAX_FILES_TOTAL,
      maximumBytesPerFile: MAX_BYTES_PER_FILE,
      maximumJsonDepth: MAX_JSON_DEPTH,
      maximumArrayItems: MAX_ARRAY_ITEMS,
      maximumHtmlElements: MAX_HTML_ELEMENTS,
      maximumHtmlContexts: MAX_HTML_CONTEXTS,
      maximumHtmlContextDepth: MAX_HTML_CONTEXT_DEPTH
    },
    sections: [...new Set(files.map((file) => file.section))].sort(),
    files,
    omitted: {
      candidatesBeyondIndexLimit: Math.max(0, totalCandidateCount - MAX_CANDIDATES),
      filesBeyondSampleLimit,
      oversizedFiles,
      prefixSampledFiles,
      unreadableFiles
    }
  };
}
