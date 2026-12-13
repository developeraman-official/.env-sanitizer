# .env Sanitizer - Logo Usage Guidelines

## Logo Files

| File | Dimensions | Use Case |
|------|------------|----------|
| `icon.svg` | 128×128 | Primary logo, VS Code Marketplace, README |
| `icon-simple.svg` | 128×128 | Simplified version for small sizes |
| `icon-32.svg` | 32×32 | Favicon, toolbar icons, small UI |
| `icon-512.svg` | 512×512 | High-res displays, marketing, store listings |
| `favicon.svg` | 32×32 | Browser favicon, optimized for small sizes |

## Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Deep Blue | `#0f172a` | Background |
| Blue 700 | `#1e3a8a` | Background gradient start |
| Blue 800 | `#1e40af` | Background gradient end |
| Blue 500 | `#3b82f6` | Shield primary, accents |
| Blue 600 | `#2563eb` | Shield gradient middle |
| Blue 700 | `#1d4ed8` | Shield gradient end |
| Blue 400 | `#60a5fa` | Mesh gradient start |
| Emerald 400 | `#34d399` | Accent gradient start, lock |
| Emerald 500 | `#10b981` | Accent gradient end |
| Red 400 | `#f87171` | Pre-sanitization labels (detailed logo only) |
| Slate 400 | `#94a3b8` | Arrows (detailed logo only) |

## Design Concept

The logo represents the core function of the extension:

1. **Shield** - Protection/security for environment variables
2. **Filter Mesh** - The sanitization/filtering process
3. **Lock** - Security/encryption of secrets
4. **`.env` Text** - Clear identification of the file type protected
5. **Flow Arrows** (detailed version) - Secrets → Filter → Mocked Values

## Usage Rules

### Do ✅
- Use the SVG versions for scalability
- Maintain aspect ratio (1:1)
- Use on dark or light backgrounds (transparent background)
- Use `icon.svg` for VS Code Marketplace (128×128 required)
- Use `favicon.svg` for browser tabs

### Don't ❌
- Stretch or distort the logo
- Change colors
- Add drop shadows, outlines, or effects
- Place on busy backgrounds without clear space
- Use the detailed logo (`icon.svg`) at sizes below 64×64 (use `icon-simple.svg` or `icon-32.svg` instead)

## Clear Space

Maintain clear space equal to the height of the "`.`" in `.env` text around all sides of the logo.

## Minimum Sizes

| Version | Minimum Size |
|---------|--------------|
| `icon.svg` (detailed) | 64×64 px |
| `icon-simple.svg` | 32×32 px |
| `icon-32.svg` / `favicon.svg` | 16×16 px |

## Generating PNGs

For platforms requiring PNG, use the provided script:

```bash
# Install sharp (one-time)
npm install sharp

# Generate all PNG sizes
node scripts/generate-pngs.js
```

This creates: `icon-16.png`, `icon-32.png`, `icon-48.png`, `icon-64.png`, `icon-128.png`, `icon-256.png`, `icon-512.png`, `favicon.png`

## VS Code Marketplace Requirements

- **Icon**: 128×128 PNG or SVG (use `icon.svg`)
- **Badge**: Not required but recommended
- **Screenshots**: 1280×720 or 1920×1080

## Attribution

Logo designed for the .env Sanitizer project (MIT License).