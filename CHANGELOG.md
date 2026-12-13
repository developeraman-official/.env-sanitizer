# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-12

### Added
- Core sanitization library (parser, detector, generator, sanitizer)
- Format-preserving mock generation for 10+ secret types
- VS Code extension with tree view, commands, file watcher
- Provider adapters for Claude Code, Codex, Copilot, Vecto Coder, OpenCode
- Configuration via VS Code settings
- 5 test fixtures in subdirectories (project-root, backend, frontend, infra, microservice)
- Comprehensive test suite (unit, integration, property-based)
- Vecto Coder skill for personalized workflows
- CI/CD integration (pre-commit, GitHub Actions)
- Security documentation (threat model, guarantees, limitations)

### Security
- Zero secret leakage to LLM providers (verified by tests)
- Format preservation invariants (length, char classes, structure)
- Public URL allowlist (GitHub, Vercel, Netlify, AWS, GCP, Azure, etc.)
- Deterministic PRNG per session
- No network egress, no persistent secret storage

### Performance
- <50ms sanitization per .env file (typical)
- <200ms extension activation
- <10MB idle memory

---

## [Unreleased]

### Planned
- VS Code Marketplace publication
- JetBrains IDE support
- Neovim plugin
- Git history scanner skill (separate)
- Secret rotation reminders
- Team policy sync via settings sync