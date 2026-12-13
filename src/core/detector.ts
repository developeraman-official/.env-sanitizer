/**
 * Secret detector — identifies secret types in .env values
 * Pure TypeScript — no VS Code dependencies
 */

import {
  DetectionResult,
  DetectionRule,
  ParsedEntry,
  ALLOWLIST_KEY_PATTERNS,
  DEFAULT_CONFIG,
  SanitizerConfig,
  charClass,
  charClassToPattern
} from './types';

/**
 * Detector class — stateless, configurable
 */
export class Detector {
  private rules: DetectionRule[];
  private config: SanitizerConfig;

  constructor(config: Partial<SanitizerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.rules = this.buildRules();
  }

  /**
   * Build detection rules (priority order: highest confidence first)
   */
  private buildRules(): DetectionRule[] {
    const rules: DetectionRule[] = [
      // 1. Explicit prefix patterns (highest confidence)
      {
        type: 'api-key',
        regex: /^(sk_live_|sk_test_|pk_live_|pk_test_|rk_live_|rk_test_|sk_|pk_|rk_|ghp_|gho_|ghu_|ghs_|ghr_|glpat_-|gitea_|vercel_|netlify_|railway_|render_|fly_|supabase_|stripe_|sendgrid_|twilio_|datadog_|newrelic_|sentry_|heroku_|aws_|gcp_|azure_)[a-zA-Z0-9-_]{8,}$/,
        confidence: 0.99,
        extractMetadata: (match, value) => {
          const prefix = match[1]!;
          return {
            prefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(value) // Full value pattern so generator preserves prefix length
          };
        }
      },
      {
        type: 'aws-key',
        regex: /^(AKIA|ASIA|AROA|AIDA)[A-Z0-9]{16}$/,
        confidence: 0.99,
        extractMetadata: (_match, value) => {
          const prefix = value.slice(0, 4);
          const suffix = value.slice(4);
          return {
            prefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(suffix) // Only suffix
          };
        }
      },
      // AWS Secret Access Key (40 chars, base64-like) - high confidence, placed early
      {
        type: 'aws-key',
        regex: /^[A-Za-z0-9/+=]{40}$/,
        confidence: 0.9,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },
      // AWS Secret Access Key (40 chars, alphanumeric only variant)
      {
        type: 'aws-key',
        regex: /^[A-Za-z0-9]{40}$/,
        confidence: 0.85,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },
      {
        type: 'webhook-secret',
        regex: /^(whsec_|signing_secret_)[a-zA-Z0-9]{16,}$/,
        confidence: 0.95,
        extractMetadata: (_match, value) => {
          const prefixMatch = value.match(/^(whsec_|signing_secret_)/);
          const prefix = prefixMatch?.[1] ?? '';
          const suffix = value.slice(prefix.length);
          return {
            prefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(suffix) // Only suffix
          };
        }
      },

      // 2. Structural patterns
      {
        type: 'email',
        regex: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        confidence: 0.95,
        extractMetadata: (_match, value) => {
          const parts = value.split('@');
          const local = parts[0] ?? '';
          const domain = parts[1] ?? '';
          return {
            domain,
            originalLength: value.length,
            localLength: local.length,
            charClassPattern: this.getCharClassPattern(local)
          };
        }
      },
      {
        type: 'jwt',
        regex: /^eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/,
        confidence: 0.98,
        extractMetadata: (_match, value) => {
          const segments = value.split('.') as [string, string, string];
          return {
            jwtSegments: segments,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(value)
          };
        }
      },
      {
        type: 'db-url',
        regex: /^(postgres|postgresql|mysql|mongodb|redis):\/\/([^:@]*:[^@]*@)?[^\/]+(?:\/[\w-]+)?/,
        confidence: 0.95,
        extractMetadata: (_match, value) => {
          try {
            const url = new URL(value);
            return {
              urlParts: {
                protocol: url.protocol,
                host: url.hostname,
                port: url.port || undefined,
                database: url.pathname.slice(1)
              },
              originalLength: value.length,
              charClassPattern: this.getCharClassPattern(value)
            };
          } catch {
            // Fallback for invalid URLs
            return {
              originalLength: value.length,
              charClassPattern: this.getCharClassPattern(value)
            };
          }
        }
      },
      {
        type: 'private-key',
        regex: /^-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
        confidence: 0.99,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },
      {
        type: 'ssh-key',
        regex: /^ssh-(rsa|ed25519|ecdsa)-/,
        confidence: 0.95,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },

      // 3. Heuristic: high entropy + mixed char classes (lower confidence)
      {
        type: 'generic-high-entropy',
        regex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{16,}$/,
        confidence: 0.7,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },

      // 4. Password-like (medium entropy, no special chars required)
      {
        type: 'password',
        regex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
        confidence: 0.6,
        extractMetadata: (_match, value) => ({
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },
      
      // 5. Service mesh / infrastructure tokens
      {
        type: 'api-key',
        regex: /^(consul_|vault_|istio_|linkerd_)[a-zA-Z0-9_-]{16,}$/,
        confidence: 0.9,
        extractMetadata: (_match, value) => {
          const prefixMatch = value.match(/^(consul_|vault_|istio_|linkerd_)/);
          const prefix = prefixMatch?.[1] ?? '';
          const suffix = value.slice(prefix.length);
          return {
            prefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(suffix)
          };
        }
      },
      
      // 6. Literal [REDACTED] placeholder - treat as api-key
      {
        type: 'api-key',
        regex: /^\[REDACTED\]$/,
        confidence: 0.95,
        extractMetadata: (_match, value) => ({
          prefix: 'mock_',
          originalLength: value.length,
          charClassPattern: this.getCharClassPattern(value)
        })
      },
      
      // 7. Cloudflare API tokens
      {
        type: 'api-key',
        regex: /^cf_[a-zA-Z0-9_]{16,}$/,
        confidence: 0.9,
        extractMetadata: (_match, value) => {
          const prefix = 'cf_';
          const suffix = value.slice(prefix.length);
          return {
            prefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(suffix)
          };
        }
      }
    ];

    // Add custom patterns from config
    for (const cp of this.config.customPatterns) {
      try {
        const regex = new RegExp(cp.regex);
        rules.unshift({ // Custom patterns get highest priority
          type: 'api-key',
          regex,
          confidence: 0.95,
          extractMetadata: (_match, value) => ({
            prefix: cp.mockPrefix,
            originalLength: value.length,
            charClassPattern: this.getCharClassPattern(value)
          })
        });
      } catch {
        // Invalid regex — skip
      }
    }

    return rules;
  }

  /**
   * Get character class pattern for format preservation
   * 'u'=upper, 'l'=lower, 'd'=digit, 's'=special
   */
  private getCharClassPattern(value: string): string {
    return value.split('').map(c => charClassToPattern(charClass(c))).join('');
  }

  /**
   * Check if key matches allowlist patterns
   */
  private isAllowlistedKey(key: string, value?: string): boolean {
    // Exact match
    if (this.config.allowlistKeys.includes(key)) {
      return true;
    }
    // Pattern match
    for (const pattern of ALLOWLIST_KEY_PATTERNS) {
      if (pattern.test(key)) {
        // For *_URL patterns, check if value is a public URL with allowlisted domain
        if (pattern.source.includes('_URL') && value) {
          return this.isAllowlistedUrl(value);
        }
        return true;
      }
    }
    // Custom patterns from config (keys starting with PUBLIC_, etc.) — value patterns only
    return false;
  }

  /**
   * Check if value is a public URL with allowlisted domain
   */
  private isAllowlistedUrl(value: string): boolean {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:') return false;
      return this.config.allowlistDomains.some(domain =>
        url.hostname === domain || url.hostname.endsWith('.' + domain)
      );
    } catch {
      return false;
    }
  }

  /**
   * Detect secret type for a single value
   */
  detect(entry: ParsedEntry): DetectionResult {
    const { key, value } = entry;

    // 1. Check key allowlist first
    if (this.isAllowlistedKey(key, value)) {
      return { type: 'non-secret', confidence: 1.0 };
    }

    // 2. Check URL allowlist (only if not already allowed by key pattern)
    if (this.isAllowlistedUrl(value)) {
    // Only classify as public-url if key is NOT an allowlisted pattern key
    // (key patterns like *_URL are handled above and return 'non-secret')
    return { type: 'public-url', confidence: 1.0 };
    }

    // 3. Run detection rules in priority order
    for (const rule of this.rules) {
      const match = value.match(rule.regex);
      if (match) {
        const metadata = rule.extractMetadata
          ? rule.extractMetadata(match, value)
          : {
              originalLength: value.length,
              charClassPattern: this.getCharClassPattern(value)
            };
        return {
          type: rule.type,
          confidence: rule.confidence,
          metadata,
          matchedPattern: rule.regex.source
        };
      }
    }

    // 4. Default: non-secret
    return { type: 'non-secret', confidence: 0.5 };
  }

  /**
   * Detect secrets for multiple entries
   */
  detectAll(entries: ParsedEntry[]): Map<string, DetectionResult> {
    const results = new Map<string, DetectionResult>();
    for (const entry of entries) {
      results.set(entry.key, this.detect(entry));
    }
    return results;
  }
}

/**
 * Convenience function for one-off detection
 */
export function detectSecret(value: string, key: string, config?: Partial<SanitizerConfig>): DetectionResult {
  const detector = new Detector(config);
  return detector.detect({ key, value, rawLine: '', lineNum: 0, isExport: false, quoteStyle: 'none' });
}