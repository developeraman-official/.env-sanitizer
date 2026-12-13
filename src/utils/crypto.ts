/**
 * Crypto utilities for deterministic seeding
 */

import { createHash, randomUUID } from 'crypto';

/**
 * Generate deterministic seed from workspace path and session
 */
export function generateSeed(workspaceRoot: string, sessionId: string): number {
  const hash = createHash('sha256');
  hash.update(workspaceRoot);
  hash.update(sessionId);
  const digest = hash.digest();
  // Use first 4 bytes as 32-bit seed
  return digest.readUInt32BE(0);
}

/**
 * Generate unique session ID
 */
export function generateSessionId(): string {
  return randomUUID();
}