import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import process from 'node:process';

const root = process.cwd();
const rendererRoot = join(root, 'src', 'renderer');
const tokenFiles = new Set(['tokens.css', 'themes.css', 'glass.css']);
const errors = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

for (const file of await walk(rendererRoot)) {
  const extension = extname(file).toLowerCase();
  if (!['.css', '.ts', '.tsx', '.html'].includes(extension)) continue;
  const path = relative(root, file).split(String.fromCharCode(92)).join('/');
  const source = await readFile(file, 'utf8');

  for (const match of source.matchAll(/https?:\/\/[^\s'"\`)>]+/gi)) {
    const normalizedUrl = match[0].replace(/[;,.]+$/, '');
    const developmentCsp = path === 'src/renderer/index.html'
      && normalizedUrl === 'http://localhost:*'
      && source.includes("connect-src 'self' ws://localhost:* http://localhost:*");
    if (!developmentCsp) errors.push(path + ': external URL is not allowed: ' + match[0]);
  }

  if (extension === '.ts' || extension === '.tsx') {
    for (const match of source.matchAll(/:\\s*any\\b|\\bas\\s+any\\b|\\bany\\[\\]/g)) {
      errors.push(path + ': untyped any is not allowed: ' + match[0]);
    }
  }

  if (extension !== '.css') continue;
  const isTokenFile = tokenFiles.has(path.split('/').at(-1));
  if (!isTokenFile) {
    for (const match of source.matchAll(/#[0-9a-f]{3,8}\b|\brgba?\(/gi)) {
      errors.push(path + ': raw color value outside token files: ' + match[0]);
    }
    for (const match of source.matchAll(/\b\d+(?:\.\d+)?px\b/g)) {
      errors.push(path + ': raw pixel value outside token files: ' + match[0]);
    }
  }

  const physicalRules = [
    /\b(?:margin|padding|border)-(?:left|right)\b/gi,
    /\b(?:left|right)\s*:/gi,
    /\btext-align\s*:\s*(?:left|right)\b/gi
  ];
  for (const pattern of physicalRules) {
    for (const match of source.matchAll(pattern)) errors.push(path + ': physical CSS property: ' + match[0]);
  }

  for (const match of source.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    if (Number(match[1]) < 12) errors.push(path + ': font size below 12px: ' + match[0]);
  }

  if (/(?:-webkit-)?backdrop-filter\s*:/i.test(source)) {
    const allowedFile = path.endsWith('/glass.css');
    const rules = [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    for (const [, selector, declarations] of rules) {
      if (/(?:-webkit-)?backdrop-filter\s*:/i.test(declarations)) {
        const allowed = allowedFile && /\.glass-(?:2|3)/.test(selector);
        if (!allowed) errors.push(path + ': backdrop-filter outside G5 glass surfaces: ' + selector.trim());
      }
    }
  }
}

if (errors.length) {
  process.stderr.write('Aurora design audit failed:\n' + errors.map((item) => '- ' + item).join('\n') + '\n');
  process.exitCode = 1;
} else {
  process.stdout.write('Aurora design audit passed.\n');
}
