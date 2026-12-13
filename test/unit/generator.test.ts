/**
 * Unit tests for format-preserving mock generator
 */

import { describe, it, expect } from 'vitest';
import { Generator, SeededRandom } from '../../src/core/generator';
import { DetectionResult, SecretMetadata } from '../../src/core/types';

describe('Generator', () => {
  const generator = new Generator(12345); // Fixed seed for determinism

  const createResult = (type: DetectionResult['type'], metadata: SecretMetadata): DetectionResult => ({
    type,
    confidence: 0.9,
    metadata
  });

  describe('SeededRandom', () => {
    it('produces deterministic output', () => {
      const rng1 = new SeededRandom(42);
      const rng2 = new SeededRandom(42);
      expect(rng1.next()).toBe(rng2.next());
      expect(rng1.nextInt(100)).toBe(rng2.nextInt(100));
    });

    it('shuffles arrays deterministically', () => {
      const rng1 = new SeededRandom(42);
      const rng2 = new SeededRandom(42);
      const arr1 = [1, 2, 3, 4, 5];
      const arr2 = [1, 2, 3, 4, 5];
      expect(rng1.shuffled(arr1)).toEqual(rng2.shuffled(arr2));
    });
  });

  describe('Email mocking', () => {
    it('preserves domain', () => {
      const metadata: SecretMetadata = {
        domain: 'company.com',
        originalLength: 19,
        charClassPattern: 'lllllll@lllllll.lll'
      };
      const result = generator.generate(createResult('email', metadata));
      expect(result.value).toMatch(/@company\.com$/);
      expect(result.value.length).toBe(19);
    });

    it('shuffles local part preserving char classes', () => {
      const metadata: SecretMetadata = {
        domain: 'example.com',
        originalLength: 20,
        charClassPattern: 'lll.slll@lllllll.lll'
      };
      const result = generator.generate(createResult('email', metadata));
      // Local part: 3 lowercase, 1 special, 3 lowercase = 7 chars before @
      expect(result.value).toMatch(/^[a-z]{3}[^A-Za-z0-9][a-z]{3}@example\.com$/);
    });
  });

  describe('API Key mocking', () => {
    it('preserves prefix', () => {
      const metadata: SecretMetadata = {
        prefix: 'sk_live_',
        originalLength: 36,
        charClassPattern: 'll_llll_llllllllllllllllllllll'
      };
      const result = generator.generate(createResult('api-key', metadata));
      expect(result.value).toMatch(/^sk_live_/);
      expect(result.value.length).toBe(36);
    });
  });

  describe('Password mocking', () => {
    it('preserves length and char classes per position', () => {
      const metadata: SecretMetadata = {
        originalLength: 16,
        charClassPattern: 'ulldulldulldulld'
      };
      const result = generator.generate(createResult('password', metadata));
      expect(result.value.length).toBe(16);
      for (let i = 0; i < 16; i++) {
        const c = result.value[i];
        const expectedClass = metadata.charClassPattern[i];
        if (expectedClass === 'u') expect(c).toMatch(/[A-Z]/);
        else if (expectedClass === 'l') expect(c).toMatch(/[a-z]/);
        else if (expectedClass === 'd') expect(c).toMatch(/[0-9]/);
        else expect(c).toMatch(/[^A-Za-z0-9]/);
      }
    });
  });

  describe('JWT mocking', () => {
    it('preserves three-segment structure', () => {
      const metadata: SecretMetadata = {
        jwtSegments: ['headerrrrr', 'payloaddddd', 'signatureeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'],
        originalLength: 65,
        charClassPattern: 'lllllllll.lllllllll.llllllllllllllllllllllllllllllll'
      };
      const result = generator.generate(createResult('jwt', metadata));
      const segments = result.value.split('.');
      expect(segments).toHaveLength(3);
      expect(result.value.length).toBe(65);
    });
  });

  describe('DB URL mocking', () => {
    it('mocks credentials but preserves host/port/db', () => {
      const metadata: SecretMetadata = {
        urlParts: {
          protocol: 'postgresql:',
          host: 'db.example.com',
          port: '5432',
          database: 'myapp'
        },
        originalLength: 60,
        charClassPattern: 'lllllllll://llll:llll@llllllllllll:dddd/lllll'
      };
      const result = generator.generate(createResult('db-url', metadata));
      expect(result.value).toMatch(/^postgresql:\/\/mock:mock@db\.example\.com:5432\/myapp$/);
    });
  });
});