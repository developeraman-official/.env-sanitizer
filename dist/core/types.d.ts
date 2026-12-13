/**
 * Core type definitions for .env sanitizer
 * Pure TypeScript — no VS Code dependencies
 */
/**
 * All recognized secret types.
 * Ordered by detection priority (highest first).
 */
export type SecretType = 'email' | 'jwt' | 'api-key' | 'bearer-token' | 'password' | 'db-url' | 'aws-key' | 'private-key' | 'ssh-key' | 'webhook-secret' | 'generic-high-entropy' | 'public-url' | 'non-secret';
/**
 * Secret type metadata for generator
 */
export interface SecretMetadata {
    /** For api-key: the prefix (e.g., 'sk_', 'ghp_') */
    prefix?: string;
    /** For email: the domain part */
    domain?: string;
    /** For db-url: parsed URL components */
    urlParts?: {
        protocol: string;
        host: string;
        port?: string;
        database: string;
    };
    /** For jwt: the three segments */
    jwtSegments?: [string, string, string];
    /** Original value length */
    originalLength: number;
    /** Character class pattern: 'u'=upper, 'l'=lower, 'd'=digit, 's'=special */
    charClassPattern: string;
    /** For email: length of local part (before @) */
    localLength?: number;
}
/**
 * Quote style used in original .env line
 */
export type QuoteStyle = 'none' | 'single' | 'double';
/**
 * Single parsed entry from .env file
 */
export interface ParsedEntry {
    /** Variable name (left of =) */
    key: string;
    /** Variable value (right of =, unquoted) */
    value: string;
    /** Original raw line including quotes, comments, whitespace */
    rawLine: string;
    /** 1-based line number in source file */
    lineNum: number;
    /** Whether line starts with 'export ' */
    isExport: boolean;
    /** Quote style of value */
    quoteStyle: QuoteStyle;
    /** Trailing comment after value (if any) */
    trailingComment?: string;
    /** Whether this entry is a pure comment line */
    isComment?: boolean;
    /** Comment text (without #) for comment entries */
    commentText?: string;
}
/**
 * Result of secret detection for a single value
 */
export interface DetectionResult {
    /** Classified secret type */
    type: SecretType;
    /** Confidence score 0-1 */
    confidence: number;
    /** Additional metadata for generator */
    metadata?: SecretMetadata;
    /** Matched pattern name (for debugging) */
    matchedPattern?: string;
}
/**
 * Detection rule definition
 */
export interface DetectionRule {
    type: SecretType;
    regex: RegExp;
    confidence: number;
    /** Extract metadata from match */
    extractMetadata?: (match: RegExpMatchArray, value: string) => SecretMetadata;
}
/**
 * Generated mock value with metadata
 */
export interface MockValue {
    /** The sanitized value */
    value: string;
    /** Type of secret that was mocked */
    type: SecretType;
    /** Whether format preservation invariants hold */
    preservesFormat: boolean;
    /** Metadata used for generation */
    metadata: SecretMetadata;
}
/**
 * Complete sanitization result
 */
export interface SanitizedOutput {
    /** Full sanitized .env content (ready for provider) */
    content: string;
    /** All entries with mocked values */
    entries: ParsedEntry[];
    /** Map of key -> original value (for debugging/audit only, never persisted) */
    secretMap: Map<string, string>;
    /** Statistics */
    stats: SanitizationStats;
}
/**
 * Sanitization statistics
 */
export interface SanitizationStats {
    totalEntries: number;
    sanitizedCount: number;
    preservedCount: number;
    errorCount: number;
    byType: Record<SecretType, number>;
}
/**
 * Custom secret pattern definition
 */
export interface CustomPattern {
    name: string;
    regex: string;
    mockPrefix: string;
}
/**
 * Sanitizer configuration
 */
export interface SanitizerConfig {
    /** Enable/disable sanitization */
    enabled: boolean;
    /** Providers to intercept */
    providers: string[];
    /** Custom detection patterns */
    customPatterns: CustomPattern[];
    /** Keys that are never sanitized (exact match) */
    allowlistKeys: string[];
    /** Domains that are never sanitized in URL values */
    allowlistDomains: string[];
    /** Log level */
    logLevel: 'debug' | 'info' | 'warn' | 'error';
    /** Auto-refresh on file changes */
    autoRefresh: boolean;
    /** Seed for deterministic PRNG (optional, auto-generated if not provided) */
    seed?: number;
}
export declare const DEFAULT_CONFIG: SanitizerConfig;
/**
 * Key patterns that are never sanitized (value-side allowlist)
 * These are suffix patterns matched against the key name
 */
export declare const ALLOWLIST_KEY_PATTERNS: RegExp[];
/**
 * Character class for format preservation
 */
export type CharClass = 'upper' | 'lower' | 'digit' | 'special';
/**
 * Map character to its class
 */
export declare function charClass(c: string): CharClass;
export declare function charClassToPattern(cls: CharClass): string;
/**
 * Generate random character of given class
 */
export declare function randomChar(class_: CharClass): string;
//# sourceMappingURL=types.d.ts.map