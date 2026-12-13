/**
 * Core library public API
 * Pure TypeScript — no VS Code dependencies
 * Usable in CLI, CI, other editors, tests
 */
export * from './types';
export { parseEnvContent, serializeEntries } from './parser';
export { Detector, detectSecret } from './detector';
export { Generator, SeededRandom, generateMock } from './generator';
export { Sanitizer, sanitizeEnv } from './sanitizer';
export declare const VERSION = "0.1.0";
/**
 * Quick sanitize function for simple use cases
 */
export { sanitizeEnv as quickSanitize } from './sanitizer';
//# sourceMappingURL=index.d.ts.map