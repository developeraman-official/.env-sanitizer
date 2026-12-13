# .env Sanitizer Plugin - Security Model & Threat Analysis

## 1. Threat Model

### Assets to Protect
- **Primary**: Real credentials in `.env` files (API keys, passwords, tokens, DB URLs, private keys)
- **Secondary**: Codebase structure, internal service names, non-public endpoints
- **Tertiary**: Developer workflow integrity (no broken builds from malformed mocks)

### Adversaries
| Actor | Capability | Motivation |
|-------|------------|------------|
| LLM Provider (Anthropic, OpenAI, GitHub, etc.) | Receives full file context via extension API | Training data improvement, debugging, feature development |
| Malicious Extension | Runs in same VS Code host | Credential exfiltration |
| Compromised Developer Machine | Full filesystem access | Direct `.env` theft |
| Supply Chain Attack | Malicious npm package in dependency tree | Credential harvesting |

### Trust Boundaries
```
┌─────────────────────────────────────────────────────────────┐
│                    DEVELOPER MACHINE                         │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                  VS CODE PROCESS                       │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │    │
│  │  │ Extension   │  │ Provider A  │  │ Provider B  │   │    │
│  │  │ Host (ours) │  │ (Claude)    │  │ (Copilot)   │   │    │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘   │    │
│  │         │                │                │            │    │
│  │         ▼                ▼                ▼            │    │
│  │  ┌─────────────────────────────────────────────┐      │    │
│  │  │         SANITIZATION LAYER (OUR CODE)       │      │    │
│  │  │  • Parser  • Detector  • Generator  • Core  │      │    │
│  │  └─────────────────────────────────────────────┘      │    │
│  │         │                │                │            │    │
│  │         ▼                ▼                ▼            │    │
│  │  ┌─────────────────────────────────────────────┐      │    │
│  │  │           FILE SYSTEM (.env files)           │      │    │
│  │  └─────────────────────────────────────────────┘      │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼ (Network)
┌─────────────────────────────────────────────────────────────┐
│                   LLM PROVIDER CLOUD                         │
│  • Receives ONLY sanitized content                           │
│  • Never sees real .env values                               │
└─────────────────────────────────────────────────────────────┘
```

**Critical Invariant**: Real `.env` content **never crosses** the sanitization layer boundary.

## 2. Security Guarantees

### Guarantee 1: Zero Secret Leakage to Providers
- **Mechanism**: All provider adapters route file reads through `Sanitizer.sanitize()` before returning content
- **Verification**: Unit tests assert `sanitizedOutput.content` contains no original secret values
- **Fail-safe**: If sanitizer throws, adapter returns empty string + error (fail closed)

### Guarantee 2: Format Preservation Prevents Downstream Errors
- **Mechanism**: Generator preserves length, char-class positions, structural delimiters
- **Verification**: Property tests validate invariants for 10,000+ random inputs per type
- **Impact**: Consuming code (config validation, startup checks) continues to work

### Guarantee 3: Public URLs & Safe Values Unchanged
- **Mechanism**: Allowlist checked **before** detection; high-confidence allowlist wins
- **Verification**: Golden file tests with real-world public URLs
- **False Positive Target**: <0.1%

### Guarantee 4: Deterministic Sanitization (Reproducible)
- **Mechanism**: Seeded PRNG (xorshift32) per session; seed derived from workspace hash
- **Benefit**: Same `.env` → same sanitized output → stable diffs, cacheable

### Guarantee 5: No Network Egress
- **Mechanism**: Extension declares no `network` permission in `package.json`
- **Verification**: Static analysis in CI; runtime network monitor in tests

### Guarantee 6: No Persistent Storage of Secrets
- **Mechanism**: `secretMap` in `SanitizedOutput` held only in memory during request; never written to disk
- **Audit**: Code review confirms no `fs.writeFile`, `localStorage`, `globalState` for secrets

## 3. Attack Surface Analysis

| Vector | Mitigation |
|--------|------------|
| Provider reads `.env` directly via `vscode.workspace.fs.readFile` | Adapter intercepts at context-provider level; VS Code API doesn't allow blocking `fs.readFile` directly — **mitigation**: providers use context APIs we hook |
| Malicious extension reads our `secretMap` | `secretMap` not exported; only returned to caller (provider adapter) which discards after use |
| Prototype pollution in detector regex | Regexes are static constants; no user input in pattern compilation |
| ReDoS via crafted `.env` values | All regexes are linear-time (no catastrophic backtracking); max input length 10KB per line |
| Seed prediction for PRNG | Seed = hash(workspaceRoot + sessionId); sessionId = crypto.randomUUID() |
| Configuration injection (malicious `customPatterns`) | Patterns validated on load: regex must compile, no capture groups that could cause ReDoS |
| TOCTOU: `.env` modified between read and sanitize | Single atomic read+sanitize operation; file watcher triggers re-sanitize |

## 4. Provider-Specific Risks

### Claude Code
- **Risk**: `permissions.deny` only works for tool calls, not context inclusion
- **Mitigation**: Hook into `claude-code` extension's context provider; return sanitized content

### GitHub Copilot
- **Risk**: Copilot Chat context provider reads files directly
- **Mitigation**: Implement `github.copilot.chat.contextProvider` that wraps real provider

### Codex (OpenAI)
- **Risk**: Codex VS Code extension uses own file reading
- **Mitigation**: Context filter hook in Codex extension API

### Vecto Coder
- **Risk**: Custom context pipeline
- **Mitigation**: Native integration via Vecto Coder skill API

### OpenCode
- **Risk**: Newer, API may change
- **Mitigation**: Adapter behind interface; graceful degradation if API missing

## 5. Compliance & Standards

| Standard | Applicability | Status |
|----------|---------------|--------|
| GDPR Art. 25 (Data Protection by Design) | Personal data in .env (emails) | ✅ Pseudonymization via format-preserving mocks |
| SOC 2 Type II (CC6.1, CC6.7) | Secret handling | ✅ No persistent storage, encryption at rest not needed (no storage) |
| NIST 800-53 (SC-28, SI-19) | Data protection, de-identification | ✅ Format-preserving de-identification |
| OWASP ASVS 4.0 (V7, V12) | Key management, API security | ✅ No key management (mocks only), no API calls |

## 6. Incident Response

### If Real Secret Leak Detected
1. **Immediate**: Disable extension (`envSanitizer.enabled = false`)
2. **Rotate**: All potentially exposed credentials
3. **Audit**: Check provider logs for context sent
4. **Patch**: Add detection rule for missed pattern
5. **Test**: Add regression test case
6. **Release**: Emergency patch version

### Reporting
- Security issues: `security@` (configured in `package.json`)
- No public issue tracker for vulnerabilities

## 7. Secure Development Practices

- **Dependencies**: Minimal (`vscode` types only); audit via `npm audit` in CI
- **Code Review**: All changes require 2 approvals; security checklist
- **Static Analysis**: ESLint + TypeScript strict mode + `no-eval`, `no-implied-eval`
- **Secrets in Repo**: `.env` files in `test/fixtures/` contain **only mock values**; real secrets never committed
- **Supply Chain**: `package-lock.json` committed; `npm ci` in CI; Dependabot enabled

## 8. Limitations & Residual Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Provider reads `.env` via unreachable API (e.g., `fs.readFile`) | Medium | High | Document limitation; encourage platform-level fix |
| Novel secret format not detected | Low | High | Heuristic fallback + custom pattern config |
| Developer disables extension | Low | High | Workspace policy: `envSanitizer.enabled` enforced via settings sync |
| Seed compromise → mock predictability | Very Low | Low | Seed includes crypto.randomUUID() |
| Memory dump extracts `secretMap` | Very Low | High | Process isolation; `secretMap` cleared after use |

## 9. Security Testing

- **SAST**: CodeQL in CI (JavaScript/TypeScript)
- **Dependency Scan**: `npm audit` + GitHub Dependabot
- **Penetration Test**: Annual (budget permitting)
- **Fuzzing**: `fast-check` property tests on detector/generator
- **Regression**: Golden files updated only via PR with security review

## 10. Contact

Security issues: **security@vecto-coder.dev** (PGP key in repo)