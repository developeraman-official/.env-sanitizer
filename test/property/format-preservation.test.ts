/**
 * Property-based tests for format preservation invariants
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { Sanitizer } from '../../src/core/sanitizer';
import { Detector } from '../../src/core/detector';
import { Generator } from '../../src/core/generator';
import { ParsedEntry } from '../../src/core/types';

describe('Property Tests: Format Preservation', () => {
  const sanitizer = new Sanitizer({ seed: 42 });
  const detector = new Detector();
  const generator = new Generator(42);

  const createEntry = (key: string, value: string): ParsedEntry => ({
    key,
    value,
    rawLine: `${key}=${value}`,
    lineNum: 1,
    isExport: false,
    quoteStyle: 'none'
  });

  describe('Length preservation', () => {
    it('email mock has same length as original', () => {
      fc.assert(fc.property(fc.string({ minLength: 5, maxLength: 30 }), fc.string({ minLength: 3, maxLength: 10 }), (local: string, domain: string) => {
        const email = `${local}@${domain}.com`;
        const result = detector.detect(createEntry('EMAIL', email));
        if (result.type === 'email') {
          const mock = generator.generate(result);
          expect(mock.value.length).toBe(email.length);
        }
      }), { numRuns: 100 });
    });

    it('api-key mock has same length as original', () => {
      fc.assert(fc.property(fc.string({ minLength: 20, maxLength: 50 }), (suffix: string) => {
        const key = `sk_live_${suffix}`;
        const result = detector.detect(createEntry('KEY', key));
        if (result.type === 'api-key') {
          const mock = generator.generate(result);
          expect(mock.value.length).toBe(key.length);
        }
      }), { numRuns: 100 });
    });

    it('password mock has same length', () => {
      fc.assert(fc.property(fc.string({ minLength: 12, maxLength: 50 }), (pass: string) => {
        // Ensure mixed char classes
        const hasUpper = /[A-Z]/.test(pass);
        const hasLower = /[a-z]/.test(pass);
        const hasDigit = /[0-9]/.test(pass);
        const hasSpecial = /[!@#$%^&*]/.test(pass);
        if (hasUpper && hasLower && hasDigit && hasSpecial) {
          const result = detector.detect(createEntry('PASS', pass));
          if (result.type === 'password' || result.type === 'generic-high-entropy') {
            const mock = generator.generate(result);
            expect(mock.value.length).toBe(pass.length);
          }
        }
      }), { numRuns: 100 });
    });
  });

  describe('Char class preservation', () => {
    it('email local part preserves char class pattern', () => {
      const email = 'Abc123_def@domain.com';
      const result = detector.detect(createEntry('EMAIL', email));
      if (result.type === 'email' && result.metadata) {
        const mock = generator.generate(result);
        const [mockLocal] = mock.value.split('@');
        const [origLocal] = email.split('@');
        
        for (let i = 0; i < origLocal.length; i++) {
          const origC = origLocal[i];
          const mockC = mockLocal[i];
          const origClass = /[A-Z]/.test(origC) ? 'u' : /[a-z]/.test(origC) ? 'l' : /[0-9]/.test(origC) ? 'd' : 's';
          const mockClass = /[A-Z]/.test(mockC) ? 'u' : /[a-z]/.test(mockC) ? 'l' : /[0-9]/.test(mockC) ? 'd' : 's';
          expect(origClass).toBe(mockClass);
        }
      }
    });

    it('api-key suffix preserves char class pattern', () => {
      const key = 'sk_live_Abc123!@#Def456';
      const result = detector.detect(createEntry('KEY', key));
      if (result.type === 'api-key' && result.metadata) {
        const mock = generator.generate(result);
        const prefix = 'sk_live_';
        const origSuffix = key.slice(prefix.length);
        const mockSuffix = mock.value.slice(prefix.length);
        
        for (let i = 0; i < origSuffix.length; i++) {
          const origC = origSuffix[i];
          const mockC = mockSuffix[i];
          const origClass = /[A-Z]/.test(origC) ? 'u' : /[a-z]/.test(origC) ? 'l' : /[0-9]/.test(origC) ? 'd' : 's';
          const mockClass = /[A-Z]/.test(mockC) ? 'u' : /[a-z]/.test(mockC) ? 'l' : /[0-9]/.test(mockC) ? 'd' : 's';
          expect(origClass).toBe(mockClass);
        }
      }
    });
  });

  describe('Structure preservation', () => {
    it('JWT preserves three segments', () => {
      const jwt = 'header.payload.signature';
      const result = detector.detect(createEntry('JWT', jwt));
      if (result.type === 'jwt') {
        const mock = generator.generate(result);
        expect(mock.value.split('.')).toHaveLength(3);
      }
    });

    it('DB URL preserves protocol, host, port, database', () => {
      const url = 'postgresql://user:pass@host.example.com:5432/mydb';
      const result = detector.detect(createEntry('DB', url));
      if (result.type === 'db-url') {
        const mock = generator.generate(result);
        expect(mock.value).toMatch(/^postgresql:\/\/mock:mock@host\.example\.com:5432\/mydb$/);
      }
    });
  });

  describe('Deterministic output', () => {
    it('same input produces same output with same seed', () => {
      const gen1 = new Generator(123);
      const gen2 = new Generator(123);
      
      const result = detector.detect(createEntry('KEY', 'sk_live_mockedvalue1234567890abcde'));
      const mock1 = gen1.generate(result);
      const mock2 = gen2.generate(result);
      
      expect(mock1.value).toBe(mock2.value);
    });
  });
});