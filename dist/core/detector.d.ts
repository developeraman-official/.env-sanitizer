/**
 * Secret detector — identifies secret types in .env values
 * Pure TypeScript — no VS Code dependencies
 */
import { DetectionResult, ParsedEntry, SanitizerConfig } from './types';
/**
 * Detector class — stateless, configurable
 */
export declare class Detector {
    private rules;
    private config;
    constructor(config?: Partial<SanitizerConfig>);
    /**
     * Build detection rules (priority order: highest confidence first)
     */
    private buildRules;
    /**
     * Get character class pattern for format preservation
     * 'u'=upper, 'l'=lower, 'd'=digit, 's'=special
     */
    private getCharClassPattern;
    /**
     * Check if key matches allowlist patterns
     */
    private isAllowlistedKey;
    /**
     * Check if value is a public URL with allowlisted domain
     */
    private isAllowlistedUrl;
    /**
     * Detect secret type for a single value
     */
    detect(entry: ParsedEntry): DetectionResult;
    /**
     * Detect secrets for multiple entries
     */
    detectAll(entries: ParsedEntry[]): Map<string, DetectionResult>;
}
/**
 * Convenience function for one-off detection
 */
export declare function detectSecret(value: string, key: string, config?: Partial<SanitizerConfig>): DetectionResult;
//# sourceMappingURL=detector.d.ts.map