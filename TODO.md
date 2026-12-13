# .env Sanitizer Plugin - TODO

## Project Overview
VS Code compatible plugin that intercepts `.env` file reads by AI providers (Claude, Codex, Copilot, Vecto Coder, OpenCode) and replaces secret values with format-preserving mocks while keeping public URLs and non-sensitive values intact.

---

## Phase 1: Foundation & Documentation ✅
- [x] Create project structure
- [x] Write SPEC.md (this file)
- [x] Write ARCHITECTURE.md
- [x] Write SECURITY.md (threat model)
- [x] Create Vecto Coder skill definition

## Phase 2: Core Library (format-preserving sanitization)
- [ ] `src/core/types.ts` - Type definitions (SecretType, SanitizationRule, MockValue)
- [ ] `src/core/detector.ts` - Secret detection (regex + heuristics for API keys, passwords, emails, tokens, DB URLs, etc.)
- [ ] `src/core/generator.ts` - Format-preserving mock generator
  - [ ] Email: `abdjjdx@gmail.com` → `agsydsdx@gmail.com` (shuffle local part, keep domain)
  - [ ] JWT: preserve header.payload.signature structure
  - [ ] API keys: preserve prefix (sk_, pk_, ghp_, etc.) + length
  - [ ] Passwords: same length, char-class preservation
  - [ ] URLs: keep scheme/host/path, mock query params & fragments
  - [ ] DB URLs: keep scheme, mock credentials, keep host/port/db
  - [ ] Generic: shuffle alphanumerics, preserve special chars positions
- [ ] `src/core/sanitizer.ts` - Main orchestrator: parse .env → detect → replace → output
- [ ] `src/core/parser.ts` - .env parser (handles quotes, multiline, comments, exports)
- [ ] Unit tests for each secret type

## Phase 3: VS Code Extension Host
- [ ] `src/extension/extension.ts` - Activation, command registration
- [ ] `src/extension/provider.ts` - Tree view for sanitized .env preview
- [ ] `src/extension/watcher.ts` - File watcher for auto-reload
- [ ] `src/extension/config.ts` - Settings (enabled providers, custom patterns, allowlist)
- [ ] `package.json` - Extension manifest (contributes: commands, views, configuration)
- [ ] `tsconfig.json`, `esbuild.config.mjs` - Build config
- [ ] README.md with install instructions

## Phase 4: Provider Adapters (Interception Layer)
- [ ] `src/providers/base.ts` - Abstract ProviderAdapter class
- [ ] `src/providers/claude.ts` - Claude Code `permissions.deny` + context hook
- [ ] `src/providers/codex.ts` - OpenAI Codex context filter
- [ ] `src/providers/copilot.ts` - GitHub Copilot context filter
- [ ] `src/providers/vecto.ts` - Vecto Coder context filter
- [ ] `src/providers/opencode.ts` - OpenCode context filter
- [ ] `src/providers/registry.ts` - Adapter registry & auto-detection
- [ ] Integration tests per provider

## Phase 5: Test Fixtures (5 .env files in subdirs)
- [ ] `test/fixtures/project-root/.env` - Basic mixed secrets
- [ ] `test/fixtures/backend/.env` - DB URLs, Redis, JWT secrets
- [ ] `test/fixtures/frontend/.env` - Public URLs, build-time vars, API keys
- [ ] `test/fixtures/infra/.env` - Cloud credentials, Terraform vars
- [ ] `test/fixtures/microservice/.env` - Service mesh, gRPC certs, feature flags

## Phase 6: Test Suite
- [ ] Unit tests: detector, generator, parser, sanitizer
- [ ] Integration tests: full .env → sanitized output per provider
- [ ] Golden file tests: compare output to expected sanitized fixtures
- [ ] Property tests: format preservation invariants
- [ ] Performance tests: large .env files (<100ms)

## Phase 7: Vecto Coder Skill
- [ ] `.vecto/skills/env-sanitizer/SKILL.md` - Skill definition
- [ ] `.vecto/skills/env-sanitizer/scripts/` - Automation scripts
- [ ] Register skill in Vecto Coder

## Phase 8: Packaging & Release
- [ ] VSIX build script
- [ ] GitHub Actions: lint, test, build, publish
- [ ] Marketplace listing assets
- [ ] CHANGELOG.md
- [ ] Initial commit & tag v0.1.0

---

## Acceptance Criteria
1. **Zero real secrets** reach any LLM provider context
2. **Format preservation**: mocked values pass validation in consuming code
3. **Public URLs unchanged**: `https://api.github.com` stays intact
4. **Provider agnostic**: works with all 5 target providers
5. **VS Code native**: installs via marketplace or VSIX
6. **Configurable**: custom patterns, allowlist, per-project settings
7. **Fast**: <50ms sanitization per .env file
8. **Tested**: >90% coverage, property tests for format invariants