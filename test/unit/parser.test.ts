/**
 * Unit tests for .env parser
 */

import { describe, it, expect } from 'vitest';
import { parseEnvContent, serializeEntries } from '../../src/core/parser';
import { ParsedEntry } from '../../src/core/types';

describe('Parser', () => {
  describe('parseEnvContent', () => {
    it('parses simple key=value', () => {
      const content = 'KEY=value';
      const entries = parseEnvContent(content);
      expect(entries).toHaveLength(1);
      expect(entries[0].key).toBe('KEY');
      expect(entries[0].value).toBe('value');
    });

    it('parses export key=value', () => {
      const content = 'export KEY=value';
      const entries = parseEnvContent(content);
      expect(entries).toHaveLength(1);
      expect(entries[0].key).toBe('KEY');
      expect(entries[0].isExport).toBe(true);
    });

    it('parses double quoted values', () => {
      const content = 'KEY="quoted value"';
      const entries = parseEnvContent(content);
      expect(entries[0].value).toBe('quoted value');
      expect(entries[0].quoteStyle).toBe('double');
    });

    it('parses single quoted values', () => {
      const content = "KEY='quoted value'";
      const entries = parseEnvContent(content);
      expect(entries[0].value).toBe('quoted value');
      expect(entries[0].quoteStyle).toBe('single');
    });

    it('handles comments', () => {
      const content = 'KEY=value # comment';
      const entries = parseEnvContent(content);
      expect(entries[0].value).toBe('value');
      expect(entries[0].trailingComment).toBe('comment');
    });

    it('skips empty lines and comments', () => {
      const content = `
# comment

KEY=value

# another comment
`;
      const entries = parseEnvContent(content);
      expect(entries).toHaveLength(1);
    });

    it('parses multiple entries', () => {
      const content = 'KEY1=value1\nKEY2=value2\nKEY3=value3';
      const entries = parseEnvContent(content);
      expect(entries).toHaveLength(3);
    });

    it('preserves line numbers', () => {
      const content = '# comment\nKEY=value';
      const entries = parseEnvContent(content);
      expect(entries[0].lineNum).toBe(2);
    });

    it('handles equals in quoted value', () => {
      const content = 'KEY="value=with=equals"';
      const entries = parseEnvContent(content);
      expect(entries[0].value).toBe('value=with=equals');
    });

    it('handles escaped characters in double quotes', () => {
      const content = 'KEY="line1\\nline2\\ttab"';
      const entries = parseEnvContent(content);
      expect(entries[0].value).toBe('line1\nline2\ttab');
    });
  });

  describe('serializeEntries', () => {
    it('serializes basic entries', () => {
      const entries: ParsedEntry[] = [
        { key: 'KEY1', value: 'value1', rawLine: 'KEY1=value1', lineNum: 1, isExport: false, quoteStyle: 'none' },
        { key: 'KEY2', value: 'value2', rawLine: 'KEY2=value2', lineNum: 2, isExport: false, quoteStyle: 'none' }
      ];
      const result = serializeEntries(entries);
      expect(result).toBe('KEY1=value1\nKEY2=value2');
    });

    it('quotes values with spaces', () => {
      const entries: ParsedEntry[] = [
        { key: 'KEY', value: 'value with spaces', rawLine: 'KEY="value with spaces"', lineNum: 1, isExport: false, quoteStyle: 'double' }
      ];
      const result = serializeEntries(entries);
      expect(result).toContain('"value with spaces"');
    });
  });
});