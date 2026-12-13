/**
 * Core library public API
 * Pure TypeScript — no VS Code dependencies
 * Usable in CLI, CI, other editors, tests
 */

// Types
export * from './types';

// Parser
export { parseEnvContent, serializeEntries } from './parser';

// Detector
export { Detector, detectSecret } from './detector';

// Generator
export { Generator, SeededRandom, generateMock } from './generator';

// Sanitizer (main API)
export { Sanitizer, sanitizeEnv } from './sanitizer';

// Version
export const VERSION = '0.1.0';

/**
 * Quick sanitize function for simple use cases
 */
export { sanitizeEnv as quickSanitize } from './sanitizer';