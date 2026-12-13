# Environment File Examples

This directory contains example `.env` files for testing the env-sanitizer extension with various formats and edge cases.

## Files

| File | Purpose |
|------|---------|
| `development.env` | Standard development configuration |
| `production.env` | Production-ready configuration |
| `staging.env` | Staging environment with feature flags |
| `test.env` | Test environment with mocking enabled |
| `edge-cases.env` | Comprehensive edge cases and special formats |

## Usage

```bash
# Test with development config
cp env-examples/development.env .env
npm run test

# Test edge cases
cp env-examples/edge-cases.env .env
npm run test
```

## Formats Covered

- Standard `KEY=value`
- Quoted values (single and double)
- Empty values
- Multiline values
- Inline comments
- Special characters (`!@#$%^&*()_+-=[]{}|;':",./<>?`)
- Unicode (emoji, non-Latin scripts)
- Base64 encoded values
- JSON objects and arrays
- URLs with credentials
- File paths (Unix and Windows)
- IP addresses and CIDR notation
- Port ranges
- Various delimiters (comma, semicolon, pipe)
- Very long values
- Escaped characters