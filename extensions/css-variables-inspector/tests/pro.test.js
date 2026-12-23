// Tests for the pure Pro functions in src/lib/pro.js:
// export builders (CSS / SCSS / JSON), snapshot diffing, and value sniffing.
import { describe, it, expect } from 'vitest';
import CviTokens from '../src/lib/pro.js';

const VARS = {
  '--color-primary': '#7c3aed',
  '--spacing-md': '16px',
  '--font-stack': 'system-ui, sans-serif',
  '--alias': 'var(--color-primary)'
};

describe('buildCss', () => {
  it('emits a sorted :root block', () => {
    const css = CviTokens.buildCss(VARS);
    expect(css).toBe(
      ':root {\n' +
      '  --alias: var(--color-primary);\n' +
      '  --color-primary: #7c3aed;\n' +
      '  --font-stack: system-ui, sans-serif;\n' +
      '  --spacing-md: 16px;\n' +
      '}\n'
    );
  });

  it('handles an empty map', () => {
    expect(CviTokens.buildCss({})).toBe(':root {\n\n}\n');
  });
});

describe('buildScss', () => {
  it('strips the -- prefix and emits $vars', () => {
    const scss = CviTokens.buildScss({ '--color-primary': '#fff', '--gap': '8px' });
    expect(scss).toBe('$color-primary: #fff;\n$gap: 8px;\n');
  });

  it('keeps var() references as-is', () => {
    expect(CviTokens.buildScss({ '--alias': 'var(--base)' }))
      .toBe('$alias: var(--base);\n');
  });
});

describe('buildJson', () => {
  it('emits W3C-style tokens with $type detection', () => {
    const parsed = JSON.parse(CviTokens.buildJson(VARS));
    expect(parsed['color-primary']).toEqual({ $value: '#7c3aed', $type: 'color' });
    expect(parsed['spacing-md']).toEqual({ $value: '16px', $type: 'dimension' });
    expect(parsed['font-stack']).toEqual({ $value: 'system-ui, sans-serif' });
    expect(parsed['alias']).toEqual({ $value: 'var(--color-primary)' });
  });
});

describe('buildExport', () => {
  it('routes formats and defaults to CSS', () => {
    expect(CviTokens.buildExport('scss', { '--a': '1' })).toContain('$a: 1;');
    expect(CviTokens.buildExport('json', { '--a': '1' })).toContain('"$value": "1"');
    expect(CviTokens.buildExport('nonsense', { '--a': '1' })).toContain(':root {');
  });
});

describe('exportFilename', () => {
  it('derives the hostname and format-specific name', () => {
    expect(CviTokens.exportFilename('css', 'https://www.example.com')).toBe('example.com-tokens.css');
    expect(CviTokens.exportFilename('scss', 'https://app.site.dev')).toBe('_app.site.dev-tokens.scss');
    expect(CviTokens.exportFilename('json', 'https://example.com')).toBe('example.com-tokens.json');
  });

  it('falls back to "tokens" on an unparsable origin', () => {
    expect(CviTokens.exportFilename('css', 'not a url')).toBe('tokens-tokens.css');
  });
});

describe('diffVars', () => {
  it('returns null when nothing differs', () => {
    expect(CviTokens.diffVars(VARS, { ...VARS })).toBeNull();
  });

  it('classifies added, removed, and changed', () => {
    const prev = { '--a': '1', '--b': '2', '--c': '3' };
    const next = { '--a': '1', '--b': '9', '--d': '4' };
    const diff = CviTokens.diffVars(prev, next);
    expect(diff.added).toEqual([{ name: '--d', value: '4' }]);
    expect(diff.removed).toEqual([{ name: '--c', value: '3' }]);
    expect(diff.changed).toEqual([{ name: '--b', from: '2', to: '9' }]);
  });

  it('treats missing maps as empty', () => {
    const diff = CviTokens.diffVars(null, { '--a': '1' });
    expect(diff.added).toHaveLength(1);
    expect(diff.removed).toHaveLength(0);
  });
});

describe('value sniffing', () => {
  it('detects colors', () => {
    expect(CviTokens.isColorValue('#fff')).toBe(true);
    expect(CviTokens.isColorValue('oklch(0.7 0.1 250)')).toBe(true);
    expect(CviTokens.isColorValue('rebeccapurple-ish')).toBe(false);
    expect(CviTokens.isColorValue('16px')).toBe(false);
  });

  it('detects dimensions', () => {
    expect(CviTokens.isDimensionValue('16px')).toBe(true);
    expect(CviTokens.isDimensionValue('-0.5rem')).toBe(true);
    expect(CviTokens.isDimensionValue('1.5')).toBe(false);
    expect(CviTokens.isDimensionValue('#fff')).toBe(false);
  });
});
