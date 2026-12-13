/**
 * Main sanitizer orchestrator
 * Coordinates parser, detector, generator to produce sanitized .env output
 * Pure TypeScript — no VS Code dependencies
 */

import {
  ParsedEntry,
  SecretType,
  SanitizedOutput,
  SanitizationStats,
  SanitizerConfig,
  DEFAULT_CONFIG
} from './types';
import { parseEnvContent, serializeEntries } from './parser';
import { Detector } from './detector';
import { Generator } from './generator';

/**
 * Main Sanitizer class
 */
export class Sanitizer {
  private detector: Detector;
  private generator: Generator;
  private config: SanitizerConfig;

  constructor(config: Partial<SanitizerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.detector = new Detector(this.config);
    this.generator = new Generator(this.config.seed);
  }

  /**
   * Sanitize .env file content
   * Main entry point
   */
  sanitize(content: string): SanitizedOutput {
    // 1. Parse
    const entries = parseEnvContent(content);

    // 2. Detect secrets
    const detections = this.detector.detectAll(entries);

    // 3. Generate mocks & build sanitized entries
    const sanitizedEntries: ParsedEntry[] = [];
    const secretMap = new Map<string, string>();
    const stats: SanitizationStats = {
      totalEntries: entries.length,
      sanitizedCount: 0,
      preservedCount: 0,
      errorCount: 0,
      byType: {} as Record<SecretType, number>
    };

    // Initialize stats counters
    for (const type of ['email', 'jwt', 'api-key', 'bearer-token', 'password', 'db-url', 'aws-key', 'private-key', 'ssh-key', 'webhook-secret', 'generic-high-entropy', 'public-url', 'non-secret'] as SecretType[]) {
      stats.byType[type] = 0;
    }

    for (const entry of entries) {
      const detection = detections.get(entry.key)!;
      const { type } = detection;

      stats.byType[type]++;

      if (type === 'public-url' || type === 'non-secret') {
        // Preserve original value
        sanitizedEntries.push(entry);
        stats.preservedCount++;
      } else {
        // Generate mock
        const mock = this.generator.generate(detection);
        const sanitizedEntry: ParsedEntry = {
          ...entry,
          value: mock.value
        };
        sanitizedEntries.push(sanitizedEntry);
        secretMap.set(entry.key, entry.value); // Store original for audit only
        stats.sanitizedCount++;
      }
    }

    // 4. Serialize back to .env format
    const sanitizedContent = serializeEntries(sanitizedEntries);

    return {
      content: sanitizedContent,
      entries: sanitizedEntries,
      secretMap,
      stats
    };
  }

  /**
   * Sanitize multiple .env files
   */
  sanitizeAll(files: Map<string, string>): Map<string, SanitizedOutput> {
    const results = new Map<string, SanitizedOutput>();
    for (const [path, content] of files) {
      results.set(path, this.sanitize(content));
    }
    return results;
  }

  /**
   * Get sanitized value for a single key (for provider adapters)
   */
  sanitizeValue(key: string, value: string): { value: string; type: SecretType } {
    const entry: ParsedEntry = {
      key,
      value,
      rawLine: '',
      lineNum: 0,
      isExport: false,
      quoteStyle: 'none'
    };
    const detection = this.detector.detect(entry);

    if (detection.type === 'public-url' || detection.type === 'non-secret') {
      return { value, type: detection.type };
    }

    const mock = this.generator.generate(detection);
    return { value: mock.value, type: detection.type };
  }

  /**
   * Update configuration
   */
  configure(config: Partial<SanitizerConfig>): void {
    this.config = { ...this.config, ...config };
    this.detector = new Detector(this.config);
    if (config.seed !== undefined) {
      this.generator = new Generator(config.seed);
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): SanitizerConfig {
    return { ...this.config };
  }
}

/**
 * Convenience function for one-off sanitization
 */
export function sanitizeEnv(content: string, config?: Partial<SanitizerConfig>): SanitizedOutput {
  const sanitizer = new Sanitizer(config);
  return sanitizer.sanitize(content);
}