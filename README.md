# .env Sanitizer

<p align="center">
  <img src="icon-128.png" alt=".env Sanitizer Logo" width="128" height="128">
</p>

> **Prevent accidental credential exposure to LLM providers** — A VS Code extension that intercepts `.env` file reads by AI coding agents (Claude Code, Codex, Copilot, Vecto Coder, OpenCode) and replaces secrets with format-preserving mocks while keeping public URLs and non-sensitive values intact.

## Problem

When using AI coding assistants, your `.env` files are read and sent to LLM providers as context. This exposes real API keys, passwords, database URLs, and other credentials — even if `.env` is in `.gitignore`.

## Solution

This extension acts as a **mandatory interception layer** for `.env` file reads:

| Original Value                        | Sanitized Output                       |
| ------------------------------------- | -------------------------------------- |
| `sk_live_abcdefghijklmnopqrstuvwxyz`  | `sk_live_mockedvalue1234567890abcde`   |
| `user@company.com`                    | `xkdjf@company.com`                    |
| `postgresql://user:pass@host:5432/db` | `postgresql://mock:mock@host:5432/db`  |
| `eyJhbGci...signature`                | `eyJhbGci...mocksig`                   |
| `https://api.github.com`              | `https://api.github.com` _(unchanged)_ |
| `NODE_ENV=production`                 | `NODE_ENV=production` _(unchanged)_    |

**Key properties:**

- ✅ **Zero real secrets** reach any LLM provider
- ✅ **Format preservation**: Mocked values pass validation in consuming code
- ✅ **Public URLs unchanged**: Allowlisted domains never sanitized
- ✅ **Provider agnostic**: Works with Claude, Codex, Copilot, Vecto, OpenCode
- ✅ **VS Code native**: Installs via Marketplace or VSIX
- ✅ **Configurable**: Custom patterns, allowlists, per-project settings
- ✅ **Fast**: <50ms sanitization per `.env` file

## Installation

### VS Code Marketplace (Coming Soon)

Search for "Environment Sanitizer" in the Extensions panel.

### Manual Install (VSIX)

```bash
# Build the extension
npm run build

# Package as VSIX
npm run package

# Install in VS Code
code --install-extension .env-sanitizer-0.1.0.vsix
```

## Usage

### Automatic

The extension activates automatically when you open a workspace containing `.env` files. All supported providers will receive sanitized content transparently.

### Commands

| Command                  | Shortcut       | Description                                     |
| ------------------------ | -------------- | ----------------------------------------------- |
| `Preview Sanitized .env` | `Ctrl+Shift+E` | Show side-by-side diff of original vs sanitized |
| `Audit Secrets`          |                | Scan workspace for exposed secrets              |
| `Toggle Sanitizer`       |                | Enable/disable for current workspace            |
| `Refresh Sanitizer`      |                | Force re-sanitization after external edits      |
| `CI Check`               |                | Exit code 1 if secrets would be exposed         |

### Tree View

Open the "Sanitized .env Preview" panel in the Explorer to browse sanitized values.

## Configuration

Add to your workspace `.vscode/settings.json`:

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
  "envSanitizer.allowlistKeys": ["MY_PUBLIC_VAR"],
  "envSanitizer.allowlistDomains": ["api.mycompany.com"],
  "envSanitizer.logLevel": "info",
  "envSanitizer.autoRefresh": true
}
```

## Supported Secret Types

| Type                 | Examples                   | Mock Strategy                            |
| -------------------- | -------------------------- | ---------------------------------------- |
| Email                | `user@domain.com`          | Shuffle local part, keep domain          |
| JWT                  | `header.payload.sig`       | Mock each base64url segment              |
| API Key              | `sk_live_...`, `ghp_...`   | Keep prefix, mock suffix                 |
| Password             | `Secret123!`               | Same length, preserve char classes       |
| DB URL               | `postgres://u:p@h:5432/db` | Mock credentials, keep host/port/db      |
| AWS Key              | `AKIA...`                  | Keep prefix, generate valid suffix       |
| Private Key          | `-----BEGIN...`            | Mock PEM with same headers               |
| Webhook Secret       | `whsec_...`                | Keep prefix, mock suffix                 |
| Generic High Entropy | `Xy7#kL9@...`              | Shuffle, preserve special char positions |

## CI/CD Integration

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

## Architecture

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

Core library is pure TypeScript (no VS Code deps) — reusable in CLI, CI, other editors.

## Security

- **No network egress** — Extension declares no `network` permission
- **No persistent storage** — Real secrets never written to disk
- **Deterministic** — Seeded PRNG for reproducible mocks per session
- **Fail closed** — If sanitizer throws, adapter returns empty + error
- **Audit trail** — `secretMap` held only in memory during request

See [SECURITY.md](SECURITY.md) for full threat model.

## Testing

```bash
# Run all tests
npm test

# Run specific suites
npm test -- --filter=unit
npm test -- --filter=integration
npm test -- --filter=property

# Coverage
npm run test:coverage
```

## Development

```bash
# Install deps
npm install

# Watch mode
npm run watch

# Build
npm run build

# Type check
npm run compile
```

## Vecto Coder Skill

This extension includes a Vecto Coder skill at `.vecto/skills/env-sanitizer/` for personalized workflows:

```bash
# Preview sanitized .env
vecto skill env-sanitizer preview

# Audit secrets (including git history)
vecto skill env-sanitizer audit --deep

# CI check
vecto skill env-sanitizer ci-check --strict
```

## License

MIT — see [LICENSE](LICENSE) file.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a PR

## Support

- Issues: [GitHub Issues](https://github.com/developeraman-official/vecto-coder/issues)
- Security: amanmaurya17293@gmail.com
