/**
 * Format-preserving mock generator
 * Creates mock values that preserve length, char classes, structure
 * Pure TypeScript — no VS Code dependencies
 */
import { SecretType, SecretMetadata, MockValue, DetectionResult } from './types';
/**
 * Seeded PRNG for deterministic mock generation
 * Xorshift32 — fast, good enough for our purposes
 */
export declare class SeededRandom {
    private state;
    constructor(seed: number);
    /** Next random float [0, 1) */
    next(): number;
    /** Next random integer [0, max) */
    nextInt(max: number): number;
    /** Fisher-Yates shuffle (in-place) */
    shuffle<T>(array: T[]): T[];
    /** Shuffle copy */
    shuffled<T>(array: T[]): T[];
}
/**
 * Generator class — creates mock values per secret type
 */
export declare class Generator {
    private rng;
    constructor(seed?: number);
    private patternToCharClass;
    /** Generate random character of given class using seeded RNG */
    private randomChar;
    /**
     * Generate mock value for a detection result
     */
    generate(result: DetectionResult): MockValue;
    /**
     * Email: shuffle local part, preserve domain and @ position
     * abdjjdx@gmail.com → agsydsdx@gmail.com
     */
    private mockEmail;
    /**
     * JWT: mock each segment preserving base64url structure
     */
    private mockJwt;
    private mockBase64UrlSegment;
    /**
     * API Key: keep prefix, mock suffix preserving char classes
     * sk_live_abc123XYZ → sk_live_xyz789ABC
     */
    private mockApiKey;
    /**
     * Bearer Token: mock the token part after "Bearer "
     */
    private mockBearerToken;
    /**
     * Password: [REDACTED] length, preserve char class at each position
     * Sup3rSecret! → Xyz9mAbcd@
     */
    private mockPassword;
    /**
     * DB URL: mock credentials, keep host/port/database
     * postgres://user:pass@host:5432/db → postgres://mock:mock@host:5432/db
     */
    private mockDbUrl;
    /**
     * AWS Key: keep prefix (AKIA/ASIA), generate valid-format suffix
     * AKIAIOSFODNN7EXAMPLE → AKIAIOSFODNN7MOCKVAL
     */
    private mockAwsKey;
    /**
     * Private Key: generate mock PEM with same header/footer
     */
    private mockPrivateKey;
    /**
     * SSH Key: mock OpenSSH format
     */
    private mockSshKey;
    /**
     * Webhook Secret: keep prefix, mock suffix
     */
    private mockWebhookSecret;
    /**
     * Generic High Entropy: shuffle alphanumerics, preserve special char positions
     */
    private mockGenericHighEntropy;
    /**
     * Generic fallback mock
     */
    private mockGeneric;
}
/**
 * Convenience function for one-off generation
 */
export declare function generateMock(type: SecretType, metadata?: SecretMetadata, seed?: number): MockValue;
//# sourceMappingURL=generator.d.ts.map