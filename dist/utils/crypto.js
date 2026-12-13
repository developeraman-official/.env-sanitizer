"use strict";
/**
 * Crypto utilities for deterministic seeding
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSeed = generateSeed;
exports.generateSessionId = generateSessionId;
const crypto_1 = require("crypto");
/**
 * Generate deterministic seed from workspace path and session
 */
function generateSeed(workspaceRoot, sessionId) {
    const hash = (0, crypto_1.createHash)('sha256');
    hash.update(workspaceRoot);
    hash.update(sessionId);
    const digest = hash.digest();
    // Use first 4 bytes as 32-bit seed
    return digest.readUInt32BE(0);
}
/**
 * Generate unique session ID
 */
function generateSessionId() {
    return (0, crypto_1.randomUUID)();
}
//# sourceMappingURL=crypto.js.map