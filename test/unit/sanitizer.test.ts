/**
 * Unit tests for main sanitizer
 */

import { describe, it, expect } from 'vitest';
import { Sanitizer, sanitizeEnv } from '../../src/core/sanitizer';
import { SanitizerConfig } from '../../src/core/types';

describe('Sanitizer', () => {
  const config: Partial<SanitizerConfig> = {
    seed: 42 // Deterministic for tests
  };

  describe('sanitizeEnv', () => {
    it('sanitizes emails', () => {
      const input = 'EMAIL=user@company.com\nNODE_ENV=production';
      const result = sanitizeEnv(input, config);
      expect(result.content).toContain('@company.com');
      expect(result.content).not.toContain('user@company.com');
      expect(result.content).toContain('NODE_ENV=production');
    });

    it('sanitizes API keys preserving prefix', () => {
      const input = 'STRIPE_KEY=sk_live_abcdefghijklmnopqrstuvwxyz\nPORT=3000';
      const result = sanitizeEnv(input, config);
      expect(result.content).toMatch(/STRIPE_KEY=sk_/);
      expect(result.content).not.toContain('abcdefghijklmnopqrstuvwxyz');
      expect(result.content).toContain('PORT=3000');
    });

    it('preserves public URLs', () => {
      const input = 'API_URL=https://api.github.com\nSECRET=sk_live_abcdefghijklmno';
      const result = sanitizeEnv(input, config);
      expect(result.content).toContain('https://api.github.com');
      expect(result.content).not.toContain('sk_live_abcdefghijklmno');
    });

    it('tracks stats correctly', () => {
      const input = 'EMAIL=user@test.com\nAPI_KEY=[REDACTED]\nNODE_ENV=production\nAPI_URL=https://api.github.com';
      const result = sanitizeEnv(input, config);
      expect(result.stats.totalEntries).toBe(4);
      expect(result.stats.sanitizedCount).toBe(2); // email + api-key
      expect(result.stats.preservedCount).toBe(2); // NODE_ENV + API_URL (allowlisted key pattern)
      expect(result.stats.byType.email).toBe(1);
      expect(result.stats.byType['api-key']).toBe(1);
      expect(result.stats.byType['non-secret']).toBe(2); // NODE_ENV + API_URL
      expect(result.stats.byType['public-url']).toBe(0);
    });

    it('preserves formatting and comments', () => {
      const input = 'KEY="quoted value" # inline comment\nexport EXPORTED=value';
      const result = sanitizeEnv(input, config);
      expect(result.content).toContain('KEY="quoted value"');
      expect(result.content).toContain('# inline comment');
      expect(result.content).toContain('export EXPORTED=value');
    });
  });

  describe('Sanitizer class', () => {
    it('can be reconfigured', () => {
      const sanitizer = new Sanitizer({ seed: 1 });
      const result1 = sanitizer.sanitize('KEY=sk_live_abcdefghijklmno');
      
      sanitizer.configure({ seed: 2 });
      const result2 = sanitizer.sanitize('KEY=sk_live_abcdefghijklmno');
      
      // Both should be sanitized (not return original)
      expect(result1.content).not.toBe('KEY=sk_live_abcdefghijklmno');
      expect(result2.content).not.toBe('KEY=sk_live_abcdefghijklmno');
      // And should contain mocked values
      expect(result1.content).toContain('KEY=');
      expect(result2.content).toContain('KEY=');
    });

    it('sanitizeValue works for single values', () => {
      const sanitizer = new Sanitizer({ seed: 42 });
      const { value, type } = sanitizer.sanitizeValue('STRIPE_KEY', 'sk_live_abcdefghijklmnop');
      expect(type).toBe('api-key');
      expect(value).toMatch(/^sk_/);
      expect(value.length).toBe('sk_live_abcdefghijklmnop'.length);
    });
  });
});
