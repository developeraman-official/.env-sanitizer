/**
 * Main sanitizer orchestrator
 * Coordinates parser, detector, generator to produce sanitized .env output
 * Pure TypeScript — no VS Code dependencies
 */
import { SecretType, SanitizedOutput, SanitizerConfig } from './types';
/**
 * Main Sanitizer class
 */
export declare class Sanitizer {
    private detector;
    private generator;
    private config;
    constructor(config?: Partial<SanitizerConfig>);
    /**
     * Sanitize .env file content
     * Main entry point
     */
    sanitize(content: string): SanitizedOutput;
    /**
     * Sanitize multiple .env files
     */
    sanitizeAll(files: Map<string, string>): Map<string, SanitizedOutput>;
    /**
     * Get sanitized value for a single key (for provider adapters)
     */
    sanitizeValue(key: string, value: string): {
        value: string;
        type: SecretType;
    };
    /**
     * Update configuration
     */
    configure(config: Partial<SanitizerConfig>): void;
    /**
     * Get current configuration
     */
    getConfig(): SanitizerConfig;
}
/**
 * Convenience function for one-off sanitization
 */
export declare function sanitizeEnv(content: string, config?: Partial<SanitizerConfig>): SanitizedOutput;
//# sourceMappingURL=sanitizer.d.ts.map