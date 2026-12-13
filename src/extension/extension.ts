/**
 * VS Code Extension entry point
 */

import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { ParsedEntry } from '../core/types';
import { PreviewProvider } from './provider';
import { EnvFileWatcher } from './watcher';
import { CommandManager } from './commands';
import { ConfigManager } from './config';
import { logger } from '../utils/logger';
import { generateSeed, generateSessionId } from '../utils/crypto';

let sanitizer: Sanitizer;
let previewProvider: PreviewProvider;
let watcher: EnvFileWatcher;
let commandManager: CommandManager;
let configManager: ConfigManager;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  logger.info('Activating env-sanitizer extension');

  // Initialize configuration
  configManager = new ConfigManager();
  logger.setLevel(configManager.getConfig().logLevel);

  // Generate deterministic seed for this session
  const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
  const sessionId = generateSessionId();
  const seed = generateSeed(workspaceRoot, sessionId);

  // Initialize core sanitizer
  sanitizer = new Sanitizer({
    ...configManager.getConfig(),
    seed
  });

  // Initialize UI components
  previewProvider = new PreviewProvider(sanitizer);
  watcher = new EnvFileWatcher(sanitizer, previewProvider);
  commandManager = new CommandManager(sanitizer, previewProvider, configManager);

  // Register tree view
  vscode.window.registerTreeDataProvider('envSanitizer.preview', previewProvider);

  // Register commands
  commandManager.registerCommands(context);

  // Register configuration change listener
  configManager.onChange(() => {
    sanitizer.configure(configManager.getConfig());
    logger.setLevel(configManager.getConfig().logLevel);
    // Refresh all files
    commandManager['refresh']();
  });

  // Initial scan
  await scanWorkspace();

  // Register disposal
  context.subscriptions.push(
    { dispose: () => watcher.dispose() },
    { dispose: () => logger.info('Extension deactivated') }
  );

  logger.info('env-sanitizer extension activated');
}

export function deactivate(): void {
  logger.info('Deactivating env-sanitizer extension');
  watcher?.dispose();
}

async function scanWorkspace(): Promise<void> {
  const files = await findEnvFiles();
  const results = new Map<string, ParsedEntry[]>();

  for (const [path, content] of files) {
    const result = sanitizer.sanitize(content);
    results.set(path, result.entries);
  }

  previewProvider.refresh(results);
  logger.info('Workspace scan complete', { fileCount: files.size });
}

async function findEnvFiles(): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  const uris = await vscode.workspace.findFiles('**/.env*', '**/node_modules/**');

  for (const uri of uris) {
    try {
      const content = await vscode.workspace.fs.readFile(uri);
      files.set(uri.fsPath, Buffer.from(content).toString('utf8'));
    } catch (err) {
      logger.error('Failed to read .env file', { path: uri.fsPath, error: String(err) });
    }
  }

  return files;
}