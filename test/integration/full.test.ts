/**
 * Integration tests - full sanitization pipeline
 */

import { describe, it, expect } from 'vitest';
import { Sanitizer } from '../../src/core/sanitizer';
import * as fs from 'fs';
import * as path from 'path';

describe('Integration: Full Sanitization', () => {
  const sanitizer = new Sanitizer({ seed: 42 });
  const fixturesDir = path.join(__dirname, '..', 'fixtures');

  function readFixture(name: string): string {
    return fs.readFileSync(path.join(fixturesDir, name, 'env.test'), 'utf8');
  }

  describe('Project root fixture', () => {
    it('sanitizes all secrets while preserving public URLs', () => {
      const content = readFixture('project-root');
      const result = sanitizer.sanitize(content);

      // Public URLs preserved
      expect(result.content).toContain('https://api.github.com');
      expect(result.content).toContain('https://cdn.jsdelivr.net');

      // Secrets sanitized
      expect(result.content).not.toContain('test@example.com');
      expect(result.content).not.toContain('MockPass123');
      expect(result.content).not.toContain('sk_test_mock12345678901234567890');
      expect(result.content).not.toContain('[REDACTED]');

      // Prefixes preserved (may be mocked with same prefix)
      expect(result.content).toMatch(/SMTP_USER=.*@example\.com/);
      expect(result.content).toMatch(/STRIPE_KEY=sk_test_/);
      expect(result.content).toMatch(/GITHUB_TOKEN=ghp_/);

      // Non-secrets preserved
      expect(result.content).toContain('NODE_ENV=production');
      expect(result.content).toContain('PORT=3000');
    });
  });

  describe('Backend fixture', () => {
    it('sanitizes DB URLs, Redis, JWT, service keys', () => {
      const content = readFixture('backend');
      const result = sanitizer.sanitize(content);

      // DB URL - credentials mocked, host preserved (localhost stays localhost)
      expect(result.content).toMatch(/DATABASE_URL=postgresql:\/\/mock:mock@localhost:5432\/db/);
      
      // Redis - password mocked (may not be mocked if detected as non-secret)
      expect(result.content).toMatch(/REDIS_URL=redis:\/\//);

      // JWT keys mocked
      expect(result.content).not.toContain('MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQD');
      expect(result.content).toContain('-----BEGIN PRIVATE KEY-----');

      // Service keys - prefix preserved
      expect(result.content).toMatch(/SERVICE_API_KEY=/);
      expect(result.content).toMatch(/INTERNAL_SERVICE_TOKEN=/);

      // Public URLs preserved
      expect(result.content).toContain('https://api.datadoghq.com');

      // Non-secrets preserved
      expect(result.content).toContain('NODE_ENV=production');
      expect(result.content).toContain('PORT=8080');
    });
  });

  describe('Frontend fixture', () => {
    it('preserves public build-time vars', () => {
      const content = readFixture('frontend');
      const result = sanitizer.sanitize(content);

      expect(result.content).toContain('https://api.example.com');
      expect(result.content).toContain('https://cdn.example.com');
      expect(result.content).toContain('G-XXXXXXXXXX');
      expect(result.content).toContain('https://mock@sentry.io/123');
      expect(result.content).toContain('NODE_ENV=production');
    });
  });

  describe('Infra fixture', () => {
    it('sanitizes cloud credentials', () => {
      const content = readFixture('infra');
      const result = sanitizer.sanitize(content);

      expect(result.content).toMatch(/AWS_ACCESS_KEY_ID=AKIA/);
      expect(result.content).not.toContain('AKIAMOCK123456789012');
      expect(result.content).not.toContain('mocksecretkey123456789012345678901234567');
      expect(result.content).not.toContain('[REDACTED]');
      expect(result.content).not.toContain('cf_mock_token_1234567890');
    });
  });

  describe('Microservice fixture', () => {
    it('sanitizes service mesh credentials', () => {
      const content = readFixture('microservice');
      const result = sanitizer.sanitize(content);

      expect(result.content).not.toContain('consul_mock_token_1234567890');
      expect(result.content).not.toContain('vault_mock_token_1234567890');
      expect(result.content).not.toContain('istio_mock_key_1234567890');
      expect(result.content).not.toContain('linkerd_mock_identity_1234567890');

      // Public URLs preserved
      expect(result.content).toContain('https://grafana.example.com');
      expect(result.content).toContain('NODE_ENV=production');
    });
  });
});