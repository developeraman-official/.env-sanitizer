/**
 * CLI entry point for CI checks
 * Usage: npx env-sanitizer ci-check [--strict]
 */

import * as fs from 'fs';
import * as path from 'path';
import { Sanitizer } from '../core/sanitizer';
import { SanitizerConfig } from '../core/types';

interface CliOptions {
  strict: boolean;
  workspaceRoot: string;
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  return {
    strict: args.includes('--strict'),
    workspaceRoot: process.cwd()
  };
}

function findEnvFiles(dir: string): string[] {
  const files: string[] = [];
  
  function walk(currentDir: string): void {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
          walk(fullPath);
        }
      } else if (entry.name.startsWith('.env')) {
        files.push(fullPath);
      }
    }
  }
  
  walk(dir);
  return files;
}

async function main(): Promise<void> {
  const options = parseArgs();
  const sanitizer = new Sanitizer({ seed: 42 } as Partial<SanitizerConfig>);
  
  const envFiles = findEnvFiles(options.workspaceRoot);
  
  if (envFiles.length === 0) {
    console.log('No .env files found. CI check passed.');
    process.exit(0);
  }

  let hasIssues = false;
  const issues: string[] = [];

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
    } catch (err) {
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
  } else {
    console.log('CI CHECK PASSED: No secrets would be exposed');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(2);
});