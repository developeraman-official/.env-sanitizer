# .env Sanitizer Plugin - Architecture

## 1. High-Level Components

```
.env-sanitizer/
├── src/
│   ├── core/                    # Provider-agnostic sanitization library
│   │   ├── types.ts             # Type definitions
│   │   ├── parser.ts            # .env file parser
│   │   ├── detector.ts          # Secret detection engine
│   │   ├── generator.ts         # Format-preserving mock generator
│   │   ├── sanitizer.ts         # Main orchestrator
│   │   └── index.ts             # Public API
│   ├── extension/               # VS Code extension host
│   │   ├── extension.ts         # Activation entry point
│   │   ├── provider.ts          # Tree view / preview provider
│   │   ├── watcher.ts           # File system watcher
│   │   ├── config.ts            # Configuration management
│   │   └── commands.ts          # Command implementations
│   ├── providers/               # Provider-specific adapters
│   │   ├── base.ts              # Abstract ProviderAdapter
│   │   ├── claude.ts            # Claude Code adapter
│   │   ├── codex.ts             # Codex adapter
│   │   ├── copilot.ts           # GitHub Copilot adapter
│   │   ├── vecto.ts             # Vecto Coder adapter
│   │   ├── opencode.ts          # OpenCode adapter
│   │   └── registry.ts          # Adapter registry
│   └── utils/                   # Shared utilities
│       ├── crypto.ts            # Seeded PRNG for deterministic mocks
│       ├── patterns.ts          # Regex patterns library
│       └── logger.ts            # Structured logging
├── test/
│   ├── fixtures/                # 5 .env test files in subdirs
│   ├── unit/                    # Unit tests per module
│   ├── integration/             # End-to-end tests
│   ├── property/                # Property-based tests
│   └── golden/                  # Golden file comparisons
├── .vecto/
│   └── skills/
│       └── env-sanitizer/       # Vecto Coder skill
├── package.json
├── tsconfig.json
├── esbuild.config.mjs
├── README.md
├── CHANGELOG.md
├── SPEC.md
├── ARCHITECTURE.md
├── SECURITY.md
└── TODO.md
```

## 2. Core Library Data Flow

```
Raw .env content (string)
        │
        ▼
┌───────────────────┐
│   Parser          │  →  Map<key, {value, rawLine, lineNum, isExport}>
│   - Handles:      │
│     • key=value   │
│     • export key=value
│     • "quoted"    │
│     • 'quoted'    │
│     • multi-line  │
│     • # comments  │
└───────────────────┘
        │
        ▼
┌───────────────────┐
│   Detector        │  →  Map<key, SecretType | null>
│   - Rules engine  │
│   - Priority:     │
│     1. Explicit patterns (API key prefixes)
│     2. Structural (JWT, DB URL, email)
│     3. Heuristic (entropy, char-class diversity)
│   - Allowlist check before marking secret
└───────────────────┘
        │
        ▼
┌───────────────────┐
│   Generator       │  →  Map<key, MockValue>
│   - Per-type      │
│     strategy      │
│   - Seeded PRNG   │
│   - Format        │
│     preservation  │
└───────────────────┘
        │
        ▼
┌───────────────────┐
│   Sanitizer       │  →  SanitizedOutput { lines: string[], mapping: Map<key, original> }
│   - Reconstructs  │
│     .env lines    │
│   - Preserves     │
│     formatting    │
│   - Returns both  │
│     sanitized +   │
│     mapping for   │
│     debugging     │
└───────────────────┘
```

## 3. Type Definitions (src/core/types.ts)

```typescript
// Secret classification
type SecretType =
  | 'email'
  | 'jwt'
  | 'api-key'           // Known prefix: sk_, pk_, ghp_, glpat_, etc.
  | 'bearer-token'
  | 'password'
  | 'db-url'            // postgres://, mysql://, mongodb://, redis://
  | 'aws-key'           // AKIA, ASIA
  | 'private-key'       // PEM format
  | 'ssh-key'           // OPENSSH format
  | 'webhook-secret'    // whsec_, signing_secret
  | 'generic-high-entropy'
  | 'public-url'        // Allowlisted — never sanitized
  | 'non-secret';       // Known safe keys

interface ParsedEntry {
  key: string;
  value: string;
  rawLine: string;      // Original line including comments
  lineNum: number;
  isExport: boolean;
  quoteStyle: 'none' | 'single' | 'double';
}

interface DetectionResult {
  type: SecretType;
  confidence: number;   // 0-1
  metadata?: Record<string, string>; // e.g., {prefix: 'sk_', domain: 'github.com'}
}

interface MockValue {
  value: string;
  type: SecretType;
  preservesFormat: boolean;
}

interface SanitizedOutput {
  content: string;              // Full sanitized .env text
  entries: ParsedEntry[];       // With mocked values
  secretMap: Map<string, string>; // key → original (for debug/audit only)
  stats: {
    total: number;
    sanitized: number;
    preserved: number;
    errors: number;
  };
}
```

## 4. Detector Strategy (src/core/detector.ts)

### Priority-Ordered Rules

```typescript
const DETECTION_RULES: DetectionRule[] = [
  // 1. Explicit prefix patterns (highest confidence)
  { type: 'api-key',      regex: /^(sk_|pk_|rk_|ghp_|gho_|ghu_|ghs_|ghr_|glpat_-|gitea_|vercel_|netlify_|railway_|render_|fly_|supabase_|stripe_|sendgrid_|twilio_|datadog_|newrelic_|sentry_|heroku_|aws_|gcp_|azure_)[a-zA-Z0-9-_]{16,}$/, confidence: 0.99 },
  { type: 'aws-key',      regex: /^(AKIA|ASIA|AROA|AIDA)[A-Z0-9]{16}$/, confidence: 0.99 },
  { type: 'webhook-secret', regex: /^(whsec_|signing_secret_)[a-zA-Z0-9]{16,}$/, confidence: 0.95 },

  // 2. Structural patterns
  { type: 'email',        regex: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, confidence: 0.95 },
  { type: 'jwt',          regex: /^eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/, confidence: 0.98 },
  { type: 'db-url',       regex: /^(postgres|postgresql|mysql|mongodb|redis):\/\/[^:]+:[^@]+@[^/]+\/\w+/, confidence: 0.95 },
  { type: 'private-key',  regex: /^-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/, confidence: 0.99 },
  { type: 'ssh-key',      regex: /^ssh-(rsa|ed25519|ecdsa)-/, confidence: 0.95 },

  // 3. Heuristic: high entropy + mixed char classes
  { type: 'generic-high-entropy', regex: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{16,}$/, confidence: 0.7 },
];

// Allowlist check runs BEFORE detection
const ALLOWLIST_KEY_PATTERNS = [
  /^.*_URL$/i, /^.*_ENDPOINT$/i, /^.*_HOST$/i, /^.*_ORIGIN$/i,
  /^NODE_ENV$/, /^PORT$/, /^LOG_LEVEL$/, /^ENVIRONMENT$/, /^APP_VERSION$/,
];

const ALLOWLIST_DOMAINS = [
  'github.com', 'gitlab.com', 'bitbucket.org', 'npmjs.org', 'docker.io',
  'cloudflare.com', 'vercel.app', 'netlify.app', 'aws.amazon.com',
  'cloud.google.com', 'azure.microsoft.com', 'firebaseio.com',
];
```

## 5. Generator Strategies (src/core/generator.ts)

### Seeded PRNG (Deterministic per Session)

```typescript
class SeededRandom {
  constructor(private seed: number) {}
  next(): number { /* xorshift32 */ }
  nextInt(max: number): number { return Math.floor(this.next() * max); }
  shuffle<T>(arr: T[]): T[] { /* Fisher-Yates */ }
}
```

### Per-Type Generation

| Type | Strategy |
|------|----------|
| **email** | Split at `@`; shuffle local part chars (preserve `.`, `_`, `-`, `+` positions); keep domain |
| **jwt** | Split by `.`; each segment: base64url decode → shuffle bytes → re-encode; preserve `.` positions |
| **api-key** | Keep prefix (up to `_`); shuffle suffix preserving char classes |
| **bearer-token** | Mock token part after `Bearer ` |
| **password** | Same length; each position: if upper→random upper, lower→random lower, digit→random digit, special→random special |
| **db-url** | Parse URL; replace user:pass with `mockuser:mockpass`; keep host, port, path |
| **aws-key** | Keep `AKIA`/`ASIA`; generate valid-format suffix |
| **private-key** | Generate mock PEM with same header/footer, random base64 body |
| **generic-high-entropy** | Shuffle alphanumerics; preserve special char positions |
| **public-url** | Return unchanged |
| **non-secret** | Return unchanged |

## 6. Provider Adapter Interface (src/providers/base.ts)

```typescript
abstract class ProviderAdapter {
  abstract readonly id: string;
  abstract readonly name: string;
  abstract readonly version: string;

  // Called when provider requests file content
  abstract interceptRead(uri: vscode.Uri, content: string): Promise<string>;

  // Called on extension activation
  abstract activate(context: vscode.ExtensionContext): Promise<void>;

  // Called on deactivation
  abstract deactivate(): Promise<void>;

  // Optional: provider-specific config schema
  getConfigSchema(): vscode.WorkspaceConfiguration { /* ... */ }
}
```

### Adapter Registration

```typescript
// src/providers/registry.ts
class AdapterRegistry {
  private adapters = new Map<string, ProviderAdapter>();

  register(adapter: ProviderAdapter): void { /* ... */ }
  get(id: string): ProviderAdapter | undefined { /* ... */ }
  getAll(): ProviderAdapter[] { /* ... */ }
  async interceptAll(uri: vscode.Uri, content: string): Promise<Map<string, string>> { /* ... */ }
}
```

## 7. VS Code Extension Activation Flow

```typescript
// src/extension/extension.ts
export async function activate(context: vscode.ExtensionContext) {
  // 1. Load configuration
  const config = loadConfig();

  // 2. Initialize core sanitizer
  const sanitizer = new Sanitizer(config);

  // 3. Register provider adapters
  const registry = new AdapterRegistry();
  registry.register(new ClaudeAdapter(sanitizer));
  registry.register(new CodexAdapter(sanitizer));
  registry.register(new CopilotAdapter(sanitizer));
  registry.register(new VectoAdapter(sanitizer));
  registry.register(new OpenCodeAdapter(sanitizer));

  // 4. Activate adapters
  await Promise.all(registry.getAll().map(a => a.activate(context)));

  // 5. Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('envSanitizer.preview', previewSanitized),
    vscode.commands.registerCommand('envSanitizer.toggle', toggleEnabled),
    vscode.commands.registerCommand('envSanitizer.refresh', refreshAll)
  );

  // 6. File watcher for .env files
  const watcher = vscode.workspace.createFileSystemWatcher('**/.env*');
  watcher.onDidChange(debounce(() => refreshAll(), 300));
  watcher.onDidCreate(debounce(() => refreshAll(), 300));
  context.subscriptions.push(watcher);

  // 7. Tree view for preview
  vscode.window.registerTreeDataProvider('envSanitizer.preview', new PreviewProvider(sanitizer));
}
```

## 8. Build & Packaging

- **Bundler**: esbuild (fast, single-file output)
- **Target**: Node.js 18+ (VS Code engine)
- **Output**: `dist/extension.js` + `dist/extension.js.map`
- **VSIX**: `@vscode/vsce package`
- **CI**: GitHub Actions → lint → test → build → publish

## 9. Testing Strategy

| Layer | Tool | Focus |
|-------|------|-------|
| Unit | Vitest | Detector, Generator, Parser, Sanitizer |
| Integration | Vitest + VS Code test harness | Full extension activation, provider adapters |
| Property | fast-check | Format preservation invariants |
| Golden | Vitest | Fixture → expected output comparison |
| Performance | Vitest bench | <50ms sanitization |

## 10. Vecto Coder Skill Integration

Skill location: `.vecto/skills/env-sanitizer/`

Provides:
- `sanitize-env` command: run sanitizer on workspace
- `preview-sanitized` command: show diff
- `audit-secrets` command: scan for unsanitized secrets in git history
- Auto-activation on `.env` file open