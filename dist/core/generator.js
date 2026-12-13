"use strict";
/**
 * Format-preserving mock generator
 * Creates mock values that preserve length, char classes, structure
 * Pure TypeScript — no VS Code dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Generator = exports.SeededRandom = void 0;
exports.generateMock = generateMock;
/**
 * Seeded PRNG for deterministic mock generation
 * Xorshift32 — fast, good enough for our purposes
 */
class SeededRandom {
    state;
    constructor(seed) {
        this.state = seed >>> 0;
    }
    /** Next random float [0, 1) */
    next() {
        this.state ^= this.state << 13;
        this.state ^= this.state >>> 17;
        this.state ^= this.state << 5;
        return (this.state >>> 0) / 0x100000000;
    }
    /** Next random integer [0, max) */
    nextInt(max) {
        return Math.floor(this.next() * max);
    }
    /** Fisher-Yates shuffle (in-place) */
    shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = this.nextInt(i + 1);
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    /** Shuffle copy */
    shuffled(array) {
        return this.shuffle([...array]);
    }
}
exports.SeededRandom = SeededRandom;
/**
 * Generator class — creates mock values per secret type
 */
class Generator {
    rng;
    constructor(seed) {
        // Default seed: timestamp + random for session uniqueness
        this.rng = new SeededRandom(seed ?? Date.now() ^ Math.floor(Math.random() * 0x100000000));
    }
    patternToCharClass(cls) {
        switch (cls) {
            case 'u': return 'upper';
            case 'l': return 'lower';
            case 'd': return 'digit';
            case 's': return 'special';
            default: return null;
        }
    }
    /** Generate random character of given class using seeded RNG */
    randomChar(class_) {
        const pools = {
            upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
            lower: 'abcdefghijklmnopqrstuvwxyz',
            digit: '0123456789',
            special: '!@#$%^&*_-+=|\\/?.,~`'
        };
        const pool = pools[class_];
        const idx = this.rng.nextInt(pool.length);
        return pool[idx];
    }
    /**
     * Generate mock value for a detection result
     */
    generate(result) {
        const { type, metadata } = result;
        if (!metadata) {
            return {
                value: this.mockGeneric(result.type),
                type: result.type,
                preservesFormat: false,
                metadata: { originalLength: 0, charClassPattern: '' }
            };
        }
        let value;
        let preservesFormat = true;
        switch (type) {
            case 'email':
                value = this.mockEmail(metadata);
                break;
            case 'jwt':
                value = this.mockJwt(metadata);
                break;
            case 'api-key':
                value = this.mockApiKey(metadata);
                break;
            case 'bearer-token':
                value = this.mockBearerToken(metadata);
                break;
            case 'password':
                value = this.mockPassword(metadata);
                break;
            case 'db-url':
                value = this.mockDbUrl(metadata);
                break;
            case 'aws-key':
                value = this.mockAwsKey(metadata);
                break;
            case 'private-key':
                value = this.mockPrivateKey(metadata);
                break;
            case 'ssh-key':
                value = this.mockSshKey(metadata);
                break;
            case 'webhook-secret':
                value = this.mockWebhookSecret(metadata);
                break;
            case 'generic-high-entropy':
                value = this.mockGenericHighEntropy(metadata);
                break;
            case 'public-url':
            case 'non-secret':
                // Should not reach here — these are handled by sanitizer
                value = '';
                preservesFormat = false;
                break;
            default:
                value = this.mockGeneric(type);
                preservesFormat = false;
        }
        return {
            value,
            type,
            preservesFormat,
            metadata
        };
    }
    // ========================================================================
    // Per-Type Mock Strategies
    // ========================================================================
    /**
     * Email: shuffle local part, preserve domain and @ position
     * abdjjdx@gmail.com → agsydsdx@gmail.com
     */
    mockEmail(metadata) {
        const domain = metadata.domain ?? 'example.com';
        const localLength = metadata.localLength ?? (metadata.originalLength - domain.length - 1);
        const pattern = metadata.charClassPattern.substring(0, localLength);
        let local = '';
        for (const cls of pattern) {
            const charClassValue = this.patternToCharClass(cls);
            if (charClassValue) {
                local += this.randomChar(charClassValue);
            }
        }
        return `${local}@${domain}`;
    }
    /**
     * JWT: mock each segment preserving base64url structure
     */
    mockJwt(metadata) {
        const segments = metadata.jwtSegments ?? ['', '', ''];
        return segments.map(seg => this.mockBase64UrlSegment(seg)).join('.');
    }
    mockBase64UrlSegment(segment) {
        // Base64url alphabet: A-Z a-z 0-9 - _
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
        let result = '';
        for (let i = 0; i < segment.length; i++) {
            result += alphabet[this.rng.nextInt(alphabet.length)];
        }
        return result;
    }
    /**
     * API Key: keep prefix, mock suffix preserving char classes
     * sk_live_abc123XYZ → sk_live_xyz789ABC
     */
    mockApiKey(metadata) {
        const prefix = metadata.prefix ?? '';
        // charClassPattern may be for full value (detector stores full) or just suffix
        // We need suffix pattern: if pattern length equals originalLength, it's full; if equals suffix length, it's suffix
        const fullPattern = metadata.charClassPattern;
        // If pattern matches full length, extract suffix portion; otherwise assume it's already suffix pattern
        const suffixPattern = fullPattern.length === metadata.originalLength
            ? fullPattern.substring(prefix.length)
            : fullPattern;
        let suffix = '';
        for (const cls of suffixPattern) {
            const charClassValue = this.patternToCharClass(cls);
            if (charClassValue) {
                suffix += this.randomChar(charClassValue);
            }
            else {
                // Fallback: use a safe default character
                suffix += 'x';
            }
        }
        // Ensure the mock has the same length as the original
        if (prefix.length + suffix.length !== metadata.originalLength) {
            // Trim or pad suffix to match original length
            const targetSuffixLength = metadata.originalLength - prefix.length;
            if (suffix.length > targetSuffixLength) {
                suffix = suffix.substring(0, targetSuffixLength);
            }
            else {
                // Pad with 'x' (special char class fallback)
                suffix = suffix.padEnd(targetSuffixLength, 'x');
            }
        }
        return prefix + suffix;
    }
    /**
     * Bearer Token: mock the token part after "Bearer "
     */
    mockBearerToken(metadata) {
        // Assume format: "Bearer <token>"
        const prefix = 'Bearer ';
        const tokenPattern = metadata.charClassPattern.substring(prefix.length);
        let token = '';
        for (const cls of tokenPattern) {
            const charClassValue = this.patternToCharClass(cls);
            if (charClassValue) {
                token += this.randomChar(charClassValue);
            }
        }
        return prefix + token;
    }
    /**
     * Password: [REDACTED] length, preserve char class at each position
     * Sup3rSecret! → Xyz9mAbcd@
     */
    mockPassword(metadata) {
        const pattern = metadata.charClassPattern;
        let result = '';
        for (const cls of pattern) {
            const charClassValue = this.patternToCharClass(cls);
            if (charClassValue) {
                result += this.randomChar(charClassValue);
            }
        }
        return result;
    }
    /**
     * DB URL: mock credentials, keep host/port/database
     * postgres://user:pass@host:5432/db → postgres://mock:mock@host:5432/db
     */
    mockDbUrl(metadata) {
        const parts = metadata.urlParts;
        if (!parts) {
            return 'postgresql://mock:mock@localhost:5432/mockdb';
        }
        const protocol = parts.protocol;
        const host = parts.host;
        const port = parts.port ? `:${parts.port}` : '';
        const database = parts.database;
        return `${protocol}//mock:mock@${host}${port}/${database}`;
    }
    /**
     * AWS Key: keep prefix (AKIA/ASIA), generate valid-format suffix
     * AKIAIOSFODNN7EXAMPLE → AKIAIOSFODNN7MOCKVAL
     */
    mockAwsKey(metadata) {
        const prefix = metadata.prefix ?? 'AKIA';
        const suffixLength = metadata.originalLength - prefix.length;
        // AWS keys: uppercase alphanumeric
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let suffix = '';
        for (let i = 0; i < suffixLength; i++) {
            suffix += alphabet[this.rng.nextInt(alphabet.length)];
        }
        return prefix + suffix;
    }
    /**
     * Private Key: generate mock PEM with same header/footer
     */
    mockPrivateKey(metadata) {
        const lines = Math.max(1, Math.floor(metadata.originalLength / 64));
        const bodyLines = [];
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        for (let i = 0; i < lines; i++) {
            let line = '';
            for (let j = 0; j < 64; j++) {
                line += alphabet[this.rng.nextInt(alphabet.length)];
            }
            bodyLines.push(line);
        }
        return `-----BEGIN PRIVATE KEY-----\n${bodyLines.join('\n')}\n-----END PRIVATE KEY-----`;
    }
    /**
     * SSH Key: mock OpenSSH format
     */
    mockSshKey(metadata) {
        // ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI...
        const parts = metadata.charClassPattern.split(' ');
        const type = parts[0] ?? 'ssh-ed25519';
        const bodyLength = metadata.originalLength - type.length - 1;
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        let body = '';
        for (let i = 0; i < bodyLength; i++) {
            body += alphabet[this.rng.nextInt(alphabet.length)];
        }
        return `${type} ${body}`;
    }
    /**
     * Webhook Secret: keep prefix, mock suffix
     */
    mockWebhookSecret(metadata) {
        return this.mockApiKey(metadata); // Same strategy
    }
    /**
     * Generic High Entropy: shuffle alphanumerics, preserve special char positions
     */
    mockGenericHighEntropy(metadata) {
        const pattern = metadata.charClassPattern;
        let result = '';
        for (const cls of pattern) {
            const charClassValue = this.patternToCharClass(cls);
            if (charClassValue) {
                result += this.randomChar(charClassValue);
            }
        }
        return result;
    }
    /**
     * Generic fallback mock
     */
    mockGeneric(type) {
        return `[MOCK_${type.toUpperCase()}]`;
    }
}
exports.Generator = Generator;
/**
 * Convenience function for one-off generation
 */
function generateMock(type, metadata, seed) {
    const generator = new Generator(seed);
    return generator.generate({ type, confidence: 1.0, metadata });
}
//# sourceMappingURL=generator.js.map