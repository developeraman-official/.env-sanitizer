# env-sanitizer — Project Summary

## Overview
A VS Code extension that parses, validates, sanitizes, and generates `.env` files. It detects secrets, masks sensitive values, and integrates with AI coding assistants (Claude, Codex, Copilot, OpenCode, Vecto) via a provider registry.

## Architecture
```
src/
├── core/                 # Pure logic, no VS Code deps
│   ├── parser.ts         # .env parsing with comments/whitespace preservation
│   ├── detector.ts       # Secret detection (keys, patterns, entropy)
│   ├── sanitizer.ts      # Masking, redaction, validation
│   ├── generator.ts      # .env.example / .env.template generation
│   └── types.ts          # Shared type definitions
├── extension/            # VS Code integration
│   ├── extension.ts      # Activation, commands, config, file watcher
│   ├── commands.ts       # Command implementations (sanitize, validate, generate)
│   ├── config.ts         # Workspace configuration schema
│   └── watcher.ts        # File system watcher for .env changes
└── providers/            # AI assistant integrations
    ├── registry.ts       # Provider discovery, filtering, context injection
    ├── claude.ts
 │   ├── codex.ts
 │   ├── copilot.ts
 │   ├── opencode.ts
 │   └── vecto.ts
```

## Key Features
- **Parsing**: Preserves comments, blank lines, inline comments, quoted values
- **Detection**: 50+ secret patterns (API keys, tokens, passwords, certs, high-entropy strings)
- **Sanitization**: Mask, redact, or validate with configurable rules
- **Generation**: Create `.env.example` (placeholders) or `.env.template` (docs)
- **Provider Registry**: Auto-discovers AI assistant configs, filters by context, injects sanitized env
- **Commands**: `sanitize`, `validate`, `generateExample`, `generateTemplate`, `toggleAutoSanitize`, `showConfig`
- **Watch Mode**: Auto-sanitize on save (configurable)

## Verified Quality Gates
| Check | Status |
|-------|--------|
| ESLint | 0 errors (10 `@typescript-eslint/no-explicit-any` fixed) |
| TypeScript | Strict mode, compiles clean |
| Tests | 54 passing (unit, integration, property-based via fast-check) |
| Build | esbuild bundle successful |

## Limitations & Known Issues
1. **Node/TS version warning**: `@typescript-eslint` warns about unsupported TypeScript 5.9.3 (non-blocking)
2. **ESLint config warning**: "Could not find 'eslint' package" due to flat config + ES modules (non-blocking)
3. **No CI/CD pipeline**: GitHub Actions not configured
4. **No marketplace packaging**: `vsce` publish not set up
5. **Provider coverage**: Only 5 AI assistants supported; extensible but not dynamic
6. **Secret detection false positives**: High-entropy heuristic may flag legitimate values
7. **No UI/webview**: Configuration via settings.json only
8. **Single workspace**: Multi-root workspace support untested

## Development Workflow
```bash
cd .env-sanitizer
npm install          # Install deps
npm run compile      # TypeScript compile check
npm run lint         # ESLint (strict)
npm test             # Vitest (54 tests)
npm run build        # esbuild bundle -> out/extension.js
```

## Publishing Checklist (Not Yet Done)
- [ ] Add GitHub Actions CI (lint, test, build)
- [ ] Add `vsce` package/publish script
- [ ] Create `CHANGELOG.md`
- [ ] Add README with usage screenshots
- [ ] Bump version in `package.json`
- [ ] Run `vsce package` and test install
- [ ] Publish to VS Code Marketplace

## Commit History
- **Initial commit** (manual): `feat: initial commit - env sanitizer extension with type-safe provider registry`

## File Structure (Key Files)
```
.env-sanitizer/
├── package.json              # Manifest, scripts, deps
├── tsconfig.json             # Strict TS config
├── eslint.config.js          # Flat ESLint config
├── vitest.config.ts          # Test config
├── .gitignore                # Node, build, IDE artifacts
├── PROJECT_SUMMARY.md        # This file
├── src/
│   └── ... (see Architecture)
└── out/                      # Build output (gitignored)
```