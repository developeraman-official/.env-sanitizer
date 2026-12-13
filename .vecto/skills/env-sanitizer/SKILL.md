---
name: env-sanitizer
description: |
  Automated .env file sanitization for LLM provider context.
  Intercepts .env reads by AI coding agents (Claude, Codex, Copilot, Vecto, OpenCode)
  and replaces secrets with format-preserving mocks while preserving public URLs.
  Provides commands for preview, audit, and CI integration.
version: 0.1.0
author: Vecto Coder
tags: [security, secrets, env, llm, vscode, sanitization]
---

# Vecto Coder Skill: env-sanitizer

## Purpose
Prevent accidental credential exposure to LLM providers by ensuring all `.env` file reads
go through a format-preserving sanitization layer that mocks secrets while keeping
structure valid for downstream validation.

## When to Use
- Opening a workspace with `.env` files
- Before starting any AI-assisted coding session
- In CI/CD pipelines to verify no secrets leak in build logs
- When onboarding new team members (ensures safe environment)

## Prerequisites
- VS Code with `.env-sanitizer` extension installed (Marketplace or VSIX)
- Node.js 18+ (for core library CLI)
- Workspace contains `.env*` files

## Commands

### `env-sanitizer:preview` (alias: `sanitize-env`)
**Description**: Show side-by-side diff of original vs sanitized `.env` content for all `.env*` files in workspace.
**Arguments**: None
**Output**: Markdown diff in VS Code editor + tree view update
**Shortcut**: `Ctrl+Shift+E` → `Preview Sanitized .env`

### `env-sanitizer:audit` (alias: `audit-secrets`)
**Description**: Scan workspace (including git history) for unsanitized secrets that may have been exposed.
**Arguments**:
- `--deep` (boolean): Include git history scan (slow)
- `--output` (string): `console` | `json` | `markdown`
**Output**: Report of findings with severity
**Exit Code**: 0 = clean, 1 = findings, 2 = error

### `env-sanitizer:toggle` (alias: `toggle-sanitizer`)
**Description**: Enable/disable sanitization for current workspace.
**Arguments**: `--enable` | `--disable` (optional, toggles if omitted)
**Output**: Status message

### `env-sanitizer:refresh` (alias: `refresh-sanitizer`)
**Description**: Force re-sanitization of all `.env` files (after external edits).
**Arguments**: None
**Output**: Updated preview

### `env-sanitizer:ci-check`
**Description**: CI-friendly check — exits 1 if any `.env` file would expose secrets.
**Arguments**: `--strict` (fail on warnings too)
**Output**: Machine-readable JSON to stdout
**Use in**: GitHub Actions, GitLab CI, pre-commit hooks

## Configuration (workspace `.vscode/settings.json`)

```json
{
  "envSanitizer.enabled": true,
  "envSanitizer.providers": ["claude", "codex", "copilot", "vecto", "opencode"],
  "envSanitizer.customPatterns": [
    {
      "name": "internal-api-key",
      "regex": "INT_API_[A-Z0-9]{32}",
      "mockPrefix": "INT_API_"
    }
  ],
  "envSanitizer.allowlistKeys": ["PUBLIC_API_URL", "CDN_ENDPOINT"],
  "envSanitizer.allowlistDomains": ["api.internal.company.com"],
  "envSanitizer.logLevel": "info",
  "envSanitizer.autoRefresh": true
}
```

## Events (for automation)

| Event | Payload | Description |
|-------|---------|-------------|
| `envSanitizer:sanitized` | `{files: string[], stats: Stats}` | Fired after each sanitization |
| `envSanitizer:secret-detected` | `{file: string, key: string, type: SecretType}` | Fired per secret found (rate-limited) |
| `envSanitizer:config-changed` | `{key: string, oldValue: any, newValue: any}` | Fired on setting change |

## Integration Points

### Pre-commit Hook (Husky)
```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npx env-sanitizer ci-check --strict"
    }
  }
}
```

### GitHub Actions
```yaml
- name: Check .env sanitization
  run: npx env-sanitizer ci-check --strict
```

### Vecto Coder Workflow
```yaml
# .vecto/workflows/secure-coding.yaml
steps:
  - skill: env-sanitizer
    command: audit
    args: ["--deep", "--output", "json"]
  - if: "${{ steps.audit.outputs.findings > 0 }}"
    run: echo "::error::Unsanitized secrets detected"
```

## Implementation Details

### Core Library (Reusable)
Location: `src/core/`
- `Sanitizer` class: main API
- `Detector` class: secret detection
- `Generator` class: mock generation
- `Parser` class: .env parsing
- All pure TypeScript, no VS Code deps → usable in CLI, CI, other editors

### Extension Host
Location: `src/extension/`
- Activates on `*.env` file open
- Registers tree view `envSanitizer.preview`
- File watcher debounced at 300ms

### Provider Adapters
Location: `src/providers/`
- Each implements `ProviderAdapter` interface
- Hook into provider's context API
- Return sanitized content transparently

## Testing

### Run All Tests
```bash
npm test
```

### Run Specific Suite
```bash
npm test -- --filter=unit        # Unit tests
npm test -- --filter=integration # Integration tests
npm test -- --filter=property    # Property-based tests
npm test -- --filter=golden      # Golden file tests
```

### Test Fixtures
5 `.env` files in `test/fixtures/` subdirectories:
- `project-root/.env` — Mixed secrets
- `backend/.env` — DB, Redis, JWT
- `frontend/.env` — Public URLs, build vars
- `infra/.env` — Cloud creds, TF vars
- `microservice/.env` — Service mesh, gRPC

## Performance Targets

| Metric | Target |
|--------|--------|
| Sanitization (typical .env) | <50ms |
| Extension activation | <200ms |
| File watcher debounce | 300ms |
| Memory (idle) | <10MB |
| Memory (sanitizing 100KB .env) | <20MB |

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Secrets still visible to provider | Adapter not activated | Check `envSanitizer.providers` includes provider; reload window |
| Public URL sanitized | Domain not in allowlist | Add to `envSanitizer.allowlistDomains` |
| Format error in consuming code | Generator bug | Run `env-sanitizer:preview` to inspect; file issue |
| Extension not activating | VS Code cache | Developer: Reload Window |
| Slow sanitization | Large .env (>500KB) | Split into `.env.local`, `.env.production` etc. |

## Changelog

### 0.1.0 (Initial)
- Core sanitization library
- 5 provider adapters
- VS Code extension
- 5 test fixtures
- Vecto Coder skill
- CI integration

## License
MIT — see LICENSE file