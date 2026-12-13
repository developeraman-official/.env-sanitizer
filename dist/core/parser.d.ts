/**
 * .env file parser
 * Handles: key=value, export key=value, quoted values, multiline, comments
 * Pure TypeScript — no VS Code dependencies
 */
import { ParsedEntry } from './types';
/**
 * Parse .env file content into entries
 */
export declare function parseEnvContent(content: string): ParsedEntry[];
/**
 * Serialize entries back to .env format
 * Uses mocked values from entries
 */
export declare function serializeEntries(entries: ParsedEntry[]): string;
//# sourceMappingURL=parser.d.ts.map