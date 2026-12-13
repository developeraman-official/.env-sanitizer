import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isWatch = process.argv.includes('--watch');
const isProduction = !isWatch;

const outDir = join(__dirname, 'dist');
const srcDir = join(__dirname, 'src');

async function buildExtension() {
  // Clean output directory
  if (existsSync(outDir)) {
    rmSync(outDir, { recursive: true });
  }
  mkdirSync(outDir, { recursive: true });

  // Build extension entry point
  await build({
    entryPoints: [join(srcDir, 'extension', 'extension.ts')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    format: 'cjs',
    outfile: join(outDir, 'extension.js'),
    external: ['vscode'],
    sourcemap: isProduction ? false : 'inline',
    minify: isProduction,
    treeShaking: true,
    define: {
      'process.env.NODE_ENV': isProduction ? '"production"' : '"development"'
    },
    alias: {
      '@core': join(srcDir, 'core'),
      '@extension': join(srcDir, 'extension'),
      '@providers': join(srcDir, 'providers'),
      '@utils': join(srcDir, 'utils')
    },
    plugins: [
      // Copy package.json for vsce
      {
        name: 'copy-package',
        setup(build) {
          build.onEnd(() => {
            copyFileSync(
              join(__dirname, 'package.json'),
              join(outDir, 'package.json')
            );
            // Copy README, LICENSE, CHANGELOG if exist
            ['README.md', 'LICENSE', 'CHANGELOG.md'].forEach(f => {
              const src = join(__dirname, f);
              if (existsSync(src)) {
                copyFileSync(src, join(outDir, f));
              }
            });
          });
        }
      }
    ]
  });

  // Build CLI entry point for ci-check
  await build({
    entryPoints: [join(srcDir, 'cli', 'ci-check.ts')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    format: 'cjs',
    outfile: join(outDir, 'cli', 'ci-check.js'),
    sourcemap: isProduction ? false : 'inline',
    minify: isProduction,
    treeShaking: true,
    alias: {
      '@core': join(srcDir, 'core'),
      '@utils': join(srcDir, 'utils')
    }
  });

  console.log(`Build ${isProduction ? 'production' : 'development'} complete`);
}

if (isWatch) {
  const ctx = await build({
    entryPoints: [join(srcDir, 'extension', 'extension.ts')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    format: 'cjs',
    outfile: join(outDir, 'extension.js'),
    external: ['vscode'],
    sourcemap: 'inline',
    minify: false,
    treeShaking: true,
    alias: {
      '@core': join(srcDir, 'core'),
      '@extension': join(srcDir, 'extension'),
      '@providers': join(srcDir, 'providers'),
      '@utils': join(srcDir, 'utils')
    }
  });
  await ctx.watch();
  console.log('Watching for changes...');
} else {
  await buildExtension();
}