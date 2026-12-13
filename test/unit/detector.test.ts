/**
 * Unit tests for secret detector
 */

import { describe, it, expect } from 'vitest';
import { Detector } from '../../src/core/detector';
import { ParsedEntry } from '../../src/core/types';

describe('Detector', () => {
  const createEntry = (key: string, value: string): ParsedEntry => ({
    key,
    value,
    rawLine: `${key}=${value}`,
    lineNum: 1,
    isExport: false,
    quoteStyle: 'none'
  });

  const detector = new Detector();

  describe('Email detection', () => {
    it('detects email addresses', () => {
      const result = detector.detect(createEntry('EMAIL', 'user@company.com'));
      expect(result.type).toBe('email');
      expect(result.confidence).toBeGreaterThan(0.9);
    });

    it('extracts domain metadata', () => {
      const result = detector.detect(createEntry('EMAIL', 'user@company.com'));
      expect(result.metadata?.domain).toBe('company.com');
    });
  });

  describe('API Key detection', () => {
    it('detects Stripe keys', () => {
      const result = detector.detect(createEntry('STRIPE_KEY', 'sk_live_mockedvalue1234567890abcde'));
      expect(result.type).toBe('api-key');
      expect(result.metadata?.prefix).toBe('sk_live_');
    });

    it('detects GitHub tokens', () => {
      const result = detector.detect(createEntry('GITHUB_TOKEN', 'ghp_abcdefghijklmnopqrstuvwxyz'));
      expect(result.type).toBe('api-key');
      expect(result.metadata?.prefix).toBe('ghp_');
    });

    it('detects AWS keys', () => {
      const result = detector.detect(createEntry('AWS_KEY', 'AKIAIOSFODNN7EXAMPLE'));
      expect(result.type).toBe('aws-key');
      expect(result.metadata?.prefix).toBe('AKIA');
    });
  });

  describe('JWT detection', () => {
    it('detects JWT tokens', () => {
      const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.signature';
      const result = detector.detect(createEntry('JWT', jwt));
      expect(result.type).toBe('jwt');
      expect(result.metadata?.jwtSegments).toHaveLength(3);
    });
  });

  describe('Database URL detection', () => {
    it('detects PostgreSQL URLs', () => {
      const url = 'postgresql://user:pass@host:5432/db';
      const result = detector.detect(createEntry('DB_URL', url));
      expect(result.type).toBe('db-url');
      expect(result.metadata?.urlParts?.protocol).toBe('postgresql:');
    });

    it('detects Redis URLs', () => {
      const url = 'redis://:pass@host:6379';
      const result = detector.detect(createEntry('REDIS_URL', url));
      expect(result.type).toBe('db-url');
    });
  });

  describe('Allowlist - keys', () => {
    it('allows NODE_ENV', () => {
      const result = detector.detect(createEntry('NODE_ENV', 'production'));
      expect(result.type).toBe('non-secret');
    });

    it('allows PORT', () => {
      const result = detector.detect(createEntry('PORT', '3000'));
      expect(result.type).toBe('non-secret');
    });

    it('allows *_URL keys with public URLs', () => {
      const result = detector.detect(createEntry('API_URL', 'https://api.github.com'));
      expect(result.type).toBe('non-secret');
    });
  });

  describe('Allowlist - domains', () => {
    it('allows github.com', () => {
      const result = detector.detect(createEntry('WEBHOOK_URL', 'https://github.com/webhook'));
      expect(result.type).toBe('non-secret');
    });

    it('allows vercel.app', () => {
      const result = detector.detect(createEntry('APP_URL', 'https://myapp.vercel.app'));
      expect(result.type).toBe('non-secret');
    });
  });

  describe('High entropy detection', () => {
    it('detects generic high entropy strings', () => {
      const result = detector.detect(createEntry('SECRET', 'Xy7#kL9@mP2$qR4%tY6^uI8*oP0'));
      expect(result.type).toBe('generic-high-entropy');
    });
  });
});