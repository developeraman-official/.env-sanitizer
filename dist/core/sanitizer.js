"use strict";
/**
 * Main sanitizer orchestrator
 * Coordinates parser, detector, generator to produce sanitized .env output
 * Pure TypeScript — no VS Code dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sanitizer = void 0;
exports.sanitizeEnv = sanitizeEnv;
const types_1 = require("./types");
const parser_1 = require("./parser");
const detector_1 = require("./detector");
const generator_1 = require("./generator");
/**
 * Main Sanitizer class
 */
class Sanitizer {
    detector;
    generator;
    config;
    constructor(config = {}) {
        this.config = { ...types_1.DEFAULT_CONFIG, ...config };
        this.detector = new detector_1.Detector(this.config);
        this.generator = new generator_1.Generator(this.config.seed);
    }
    /**
     * Sanitize .env file content
     * Main entry point
     */
    sanitize(content) {
        // 1. Parse
        const entries = (0, parser_1.parseEnvContent)(content);
        // 2. Detect secrets
        const detections = this.detector.detectAll(entries);
        // 3. Generate mocks & build sanitized entries
        const sanitizedEntries = [];
        const secretMap = new Map();
        const stats = {
            totalEntries: entries.length,
            sanitizedCount: 0,
            preservedCount: 0,
            errorCount: 0,
            byType: {}
        };
        // Initialize stats counters
        for (const type of ['email', 'jwt', 'api-key', 'bearer-token', 'password', 'db-url', 'aws-key', 'private-key', 'ssh-key', 'webhook-secret', 'generic-high-entropy', 'public-url', 'non-secret']) {
            stats.byType[type] = 0;
        }
        for (const entry of entries) {
            const detection = detections.get(entry.key);
            const { type } = detection;
            stats.byType[type]++;
            if (type === 'public-url' || type === 'non-secret') {
                // Preserve original value
                sanitizedEntries.push(entry);
                stats.preservedCount++;
            }
            else {
                // Generate mock
                const mock = this.generator.generate(detection);
                const sanitizedEntry = {
                    ...entry,
                    value: mock.value
                };
                sanitizedEntries.push(sanitizedEntry);
                secretMap.set(entry.key, entry.value); // Store original for audit only
                stats.sanitizedCount++;
            }
        }
        // 4. Serialize back to .env format
        const sanitizedContent = (0, parser_1.serializeEntries)(sanitizedEntries);
        return {
            content: sanitizedContent,
            entries: sanitizedEntries,
            secretMap,
            stats
        };
    }
    /**
     * Sanitize multiple .env files
     */
    sanitizeAll(files) {
        const results = new Map();
        for (const [path, content] of files) {
            results.set(path, this.sanitize(content));
        }
        return results;
    }
    /**
     * Get sanitized value for a single key (for provider adapters)
     */
    sanitizeValue(key, value) {
        const entry = {
            key,
            value,
            rawLine: '',
            lineNum: 0,
            isExport: false,
            quoteStyle: 'none'
        };
        const detection = this.detector.detect(entry);
        if (detection.type === 'public-url' || detection.type === 'non-secret') {
            return { value, type: detection.type };
        }
        const mock = this.generator.generate(detection);
        return { value: mock.value, type: detection.type };
    }
    /**
     * Update configuration
     */
    configure(config) {
        this.config = { ...this.config, ...config };
        this.detector = new detector_1.Detector(this.config);
        if (config.seed !== undefined) {
            this.generator = new generator_1.Generator(config.seed);
        }
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
}
exports.Sanitizer = Sanitizer;
/**
 * Convenience function for one-off sanitization
 */
function sanitizeEnv(content, config) {
    const sanitizer = new Sanitizer(config);
    return sanitizer.sanitize(content);
}
//# sourceMappingURL=sanitizer.js.map