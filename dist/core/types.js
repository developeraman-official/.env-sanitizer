"use strict";
/**
 * Core type definitions for .env sanitizer
 * Pure TypeScript — no VS Code dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALLOWLIST_KEY_PATTERNS = exports.DEFAULT_CONFIG = void 0;
exports.charClass = charClass;
exports.charClassToPattern = charClassToPattern;
exports.randomChar = randomChar;
// ============================================================================
// Default Configuration
// ============================================================================
exports.DEFAULT_CONFIG = {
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
exports.ALLOWLIST_KEY_PATTERNS = [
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
/**
 * Map character to its class
 */
function charClass(c) {
    if (/[A-Z]/.test(c))
        return 'upper';
    if (/[a-z]/.test(c))
        return 'lower';
    if (/[0-9]/.test(c))
        return 'digit';
    return 'special';
}
function charClassToPattern(cls) {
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
function randomChar(class_) {
    const pools = {
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lower: 'abcdefghijklmnopqrstuvwxyz',
        digit: '0123456789',
        special: '!@#$%^&*_-+=|\\/?.,~`'
    };
    const pool = pools[class_];
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
}
//# sourceMappingURL=types.js.map