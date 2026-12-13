# .env Sanitizer Plugin - Specification

## 1. Problem Statement
LLM-powered coding agents (Claude Code, Codex, Copilot, Vecto Coder, OpenCode) read workspace files including `.env` files to build context. This exposes real credentials (API keys, passwords, tokens, DB URLs) to third-party LLM providers even when `.env` is gitignored.

## 2. Solution Overview
A VS Code extension that acts as a **mandatory interception layer** for `.env` file reads. When any supported provider requests `.env` content, the extension returns a sanitized version where:
- **Secret values** → format-preserving mocks (same length, char classes, structure)
- **Public URLs** → unchanged (allowlisted domains/patterns)
- **Non-sensitive keys** → unchanged (e.g., `NODE_ENV=production`, `PORT=3000`)

## 3. Scope

### In Scope
- VS Code extension (installable via Marketplace or VSIX)
- 5 provider adapters: Claude Code, Codex, Copilot, Vecto Coder, OpenCode
- Core sanitization library (reusable, provider-agnostic)
- 5 test fixture `.env` files in subdirectories
- Comprehensive test suite
- Vecto Coder skill for personalized workflow

### Out of Scope
- Git history scanning (separate skill)
- Secret detection in non-.env files (separate tool)
- Runtime secret injection (use platform secret managers)
- Non-VS Code editors (JetBrains, Vim, etc.) — future work

## 4. Sanitization Rules

### 4.1 Secret Detection (Value-side only, right of `=`)
| Pattern | Examples | Action |
|---------|----------|--------|
| Email | `user@company.com` | Shuffle local part, keep domain |
| JWT | `eyJhbGci...` | Preserve 3-part structure, mock each segment |
| API Key (prefix) | `sk_live_abc123`, `ghp_xyz789` | Keep prefix, mock suffix same length |
| Bearer Token | `Bearer abc.def.ghi` | Mock token part |
| Password | `Sup3rSecret!` | Same length, preserve char classes |
| DB URL | `postgres://user:pass@host:5432/db` | Mock credentials, keep host/port/db |
| Redis URL | `redis://:pass@host:6379` | Mock password |
| AWS Key | `AKIA...` | Mock preserving format |
| Private Key | `-----BEGIN PRIVATE KEY-----` | Replace with mock PEM |
| Generic High-Entropy | `x7k9m2p4q8` | Shuffle alphanumerics, preserve specials |

### 4.2 Allowlist (Never Sanitize)
- Keys matching: `*_URL`, `*_ENDPOINT`, `*_HOST`, `*_ORIGIN` where value is public HTTPS URL
- Keys: `NODE_ENV`, `PORT`, `LOG_LEVEL`, `ENVIRONMENT`, `APP_VERSION`
- Domains: `github.com`, `gitlab.com`, `npmjs.org`, `docker.io`, `cloudflare.com`, `vercel.app`, `netlify.app`, `aws.amazon.com`, `cloud.google.com`, `azure.microsoft.com`
- Custom allowlist via config

### 4.3 Format Preservation Invariants
For every secret type:
1. **Length** identical
2. **Character class sequence** preserved (upper/lower/digit/special positions)
3. **Structural delimiters** preserved (`.`, `@`, `:`, `/`, `-`, `_`, `=`)
4. **Prefix/suffix** preserved for known patterns
5. **Checksum/validation** — not required to pass real validation, but must pass format regex

## 5. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    VS Code Extension Host                    │
├─────────────────────────────────────────────────────────────┤
│  Commands  │  Tree View  │  File Watcher  │  Configuration  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Provider Adapter Registry                   │
│  ┌─────────┐ ┌────────┐ ┌─────────┐ ┌────────┐ ┌─────────┐  │
│  │ Claude  │ │ Codex  │ │ Copilot │ │ Vecto  │ │ OpenCode│  │
│  └─────────┘ └────────┘ └─────────┘ └────────┘ └─────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     Core Sanitizer Library                   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │ Parser   │ │ Detector │ │ Generator│ │Sanitizer │        │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘        │
└─────────────────────────────────────────────────────────────┘
```

## 6. Provider Integration Points

| Provider | Integration Method |
|----------|-------------------|
| Claude Code | `settings.json` `permissions.deny` + context hook via extension API |
| Codex | Context filter hook (OpenAI Codex VS Code extension) |
| Copilot | `github.copilot.chat.contextProvider` override |
| Vecto Coder | Custom context provider API |
| OpenCode | Context filter via OpenCode VS Code extension |

## 7. Configuration Schema

```json
{
  "envSanitizer.enabled": true,
  "envSanitizer.providers": ["claude", "codex", "copilot", "vecto", "opencode"],
  "envSanitizer.customPatterns": [
    {"name": "my-api-key", "regex": "mykey_[a-zA-Z0-9]{32}", "mockPrefix": "mykey_"}
  ],
  "envSanitizer.allowlistKeys": ["MY_PUBLIC_VAR"],
  "envSanitizer.allowlistDomains": ["api.mycompany.com"],
  "envSanitizer.logLevel": "info"
}
```

## 8. Test Fixtures (5 .env files)

| Path | Purpose |
|------|---------|
| `test/fixtures/project-root/.env` | Mixed: emails, API keys, public URLs, generic secrets |
| `test/fixtures/backend/.env` | DB URLs, Redis, JWT, service tokens |
| `test/fixtures/frontend/.env` | Public CDN URLs, build vars, public API keys |
| `test/fixtures/infra/.env` | Cloud credentials, TF vars, SSH keys |
| `test/fixtures/microservice/.env` | Service mesh, gRPC certs, feature flags |

## 9. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Sanitization latency | <50ms per .env file |
| Memory overhead | <10MB |
| Extension startup | <200ms |
| False positive rate | <0.1% (public URLs not sanitized) |
| False negative rate | 0% (no real secrets leaked) |
| Test coverage | >90% |

## 10. Security Considerations

- Extension runs in VS Code Extension Host (Node.js) — no elevated privileges
- No network requests; all processing local
- No telemetry by default; opt-in only
- Sanitization is deterministic (seeded PRNG per session) for reproducibility
- Real `.env` content never leaves extension host memory
- Provider adapters only receive sanitized output

## 11. Future Enhancements

- Git history scanner skill
- Multi-editor support (JetBrains, Neovim)
- Secret rotation reminders
- Team policy sync via settings sync
- CI/CD pipeline integration (pre-commit hook)