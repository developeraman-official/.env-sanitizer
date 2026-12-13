"use strict";
/**
 * CLI entry point for CI checks
 * Usage: npx env-sanitizer ci-check [--strict]
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const sanitizer_1 = require("../core/sanitizer");
function parseArgs() {
    const args = process.argv.slice(2);
    return {
        strict: args.includes('--strict'),
        workspaceRoot: process.cwd()
    };
}
function findEnvFiles(dir) {
    const files = [];
    function walk(currentDir) {
        const entries = fs.readdirSync(currentDir, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(currentDir, entry.name);
            if (entry.isDirectory()) {
                if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
                    walk(fullPath);
                }
            }
            else if (entry.name.startsWith('.env')) {
                files.push(fullPath);
            }
        }
    }
    walk(dir);
    return files;
}
async function main() {
    const options = parseArgs();
    const sanitizer = new sanitizer_1.Sanitizer({ seed: 42 });
    const envFiles = findEnvFiles(options.workspaceRoot);
    if (envFiles.length === 0) {
        console.log('No .env files found. CI check passed.');
        process.exit(0);
    }
    let hasIssues = false;
    const issues = [];
    for (const file of envFiles) {
        try {
            const content = fs.readFileSync(file, 'utf8');
            const result = sanitizer.sanitize(content);
            if (result.stats.sanitizedCount > 0) {
                hasIssues = true;
                const relPath = path.relative(options.workspaceRoot, file);
                issues.push(`${relPath}: ${result.stats.sanitizedCount} secrets would be exposed`);
                if (options.strict) {
                    // In strict mode, also warn about potential false positives
                    for (const [type, count] of Object.entries(result.stats.byType)) {
                        if (count > 0 && type !== 'non-secret' && type !== 'public-url') {
                            console.warn(`  WARNING: ${type}: ${count}`);
                        }
                    }
                }
            }
        }
        catch (err) {
            console.error(`Error processing ${file}:`, err);
            process.exit(2);
        }
    }
    if (hasIssues) {
        console.error('CI CHECK FAILED:');
        for (const issue of issues) {
            console.error(`  ${issue}`);
        }
        process.exit(1);
    }
    else {
        console.log('CI CHECK PASSED: No secrets would be exposed');
        process.exit(0);
    }
}
main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(2);
});
//# sourceMappingURL=ci-check.js.map