/**
 * Core type definitions for .env sanitizer
 * Pure TypeScript — no VS Code dependencies
 */

// ============================================================================
// Secret Classification
// ============================================================================

/**
 * All recognized secret types.
 * Ordered by detection priority (highest first).
 */
export type SecretType =
  | 'email'
  | 'jwt'
  | 'api-key'
  | 'bearer-token'
  | 'password'
  | 'db-url'
  | 'aws-key'
  | 'private-key'
  | 'ssh-key'
  | 'webhook-secret'
  | 'generic-high-entropy'
  | 'public-url'      // Allowlisted — never sanitized
  | 'non-secret';     // Known safe keys/values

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

// ============================================================================
// Parsed .env Entry
// ============================================================================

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

// ============================================================================
// Detection Results
// ============================================================================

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

// ============================================================================
// Mock Generation
// ============================================================================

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

// ============================================================================
// Sanitization Output
// ============================================================================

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
  preservedCount: number;  // public-url + non-secret
  errorCount: number;
  byType: Record<SecretType, number>;
}

// ============================================================================
// Configuration
// ============================================================================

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

// ============================================================================
// Default Configuration
// ============================================================================

export const DEFAULT_CONFIG: SanitizerConfig = {
  enabled: true,
  providers: ['claude', 'codex', 'copilot', 'vecto', 'opencode'],
  customPatterns: [],
  allowlistKeys: [
    'NODE_ENV', 'PORT', 'LOG_LEVEL', 'ENVIRONMENT', 'APP_VERSION',
    'CI', 'GITHUB_ACTIONS', 'GITLAB_CI'
  ],
  allowlistDomains: [
    'github.com', 'gitlab.com', 'bitbucket.org', 'npmjs.org', 'docker.io',
    'cloudflare.com', 'vercel.app', 'netlify.app', 'aws.amazon.com',
    'cloud.google.com', 'azure.microsoft.com', 'firebaseio.com',
    'raw.githubusercontent.com', 'api.github.com'
  ],
  logLevel: 'info',
  autoRefresh: true
};

// ============================================================================
// Allowlist Key Patterns (checked before detection)
// ============================================================================

/**
 * Key patterns that are never sanitized (value-side allowlist)
 * These are suffix patterns matched against the key name
 */
export const ALLOWLIST_KEY_PATTERNS: RegExp[] = [
  /^.*_URL$/i,
  /^.*_ENDPOINT$/i,
  /^.*_HOST$/i,
  /^.*_ORIGIN$/i,
  /^.*_BASE_URL$/i,
  /^.*_API_URL$/i,
  /^.*_CDN_URL$/i,
  /^PUBLIC_/i,
  /^NEXT_PUBLIC_/i,
  /^VITE_/i,
  /^REACT_APP_/i
];

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Character class for format preservation
 */
export type CharClass = 'upper' | 'lower' | 'digit' | 'special';

/**
 * Map character to its class
 */
export function charClass(c: string): CharClass {
  if (/[A-Z]/.test(c)) return 'upper';
  if (/[a-z]/.test(c)) return 'lower';
  if (/[0-9]/.test(c)) return 'digit';
  return 'special';
}

export function charClassToPattern(cls: CharClass): string {
  switch (cls) {
    case 'upper': return 'u';
    case 'lower': return 'l';
    case 'digit': return 'd';
    case 'special': return 's';
  }
}

/**
 * Generate random character of given class
 */
export function randomChar(class_: CharClass): string {
  const pools: Record<CharClass, string> = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    digit: '0123456789',
    special: '!@#$%^&*_-+=|\\/?.,~`'
  };
  const pool = pools[class_];
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx]!;
}