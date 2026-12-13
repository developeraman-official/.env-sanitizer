/**
 * File system watcher for .env files
 */

import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { PreviewProvider } from './provider';
import { logger } from '../utils/logger';

export class EnvFileWatcher {
  private watcher: vscode.FileSystemWatcher;
  private sanitizer: Sanitizer;
  private previewProvider: PreviewProvider;
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();
  private readonly DEBOUNCE_MS = 300;

  constructor(sanitizer: Sanitizer, previewProvider: PreviewProvider) {
    this.sanitizer = sanitizer;
    this.previewProvider = previewProvider;
    this.watcher = vscode.workspace.createFileSystemWatcher('**/.env*');
    this.registerListeners();
  }

  private registerListeners(): void {
    this.watcher.onDidChange(uri => this.debouncedRefresh(uri));
    this.watcher.onDidCreate(uri => this.debouncedRefresh(uri));
    this.watcher.onDidDelete(uri => this.handleDelete(uri));
  }

  private debouncedRefresh(uri: vscode.Uri): void {
    const key = uri.fsPath;
    const existing = this.debounceTimers.get(key);
    if (existing) {
      clearTimeout(existing);
    }

    const timer = setTimeout(() => {
      this.refreshFile(uri);
      this.debounceTimers.delete(key);
    }, this.DEBOUNCE_MS);

    this.debounceTimers.set(key, timer);
  }

  private async refreshFile(uri: vscode.Uri): Promise<void> {
    try {
      const content = await vscode.workspace.fs.readFile(uri);
      const text = Buffer.from(content).toString('utf8');
      const result = this.sanitizer.sanitize(text);

      const files = new Map<string, ParsedEntry[]>();
      files.set(uri.fsPath, result.entries);
      this.previewProvider.refresh(files);

      logger.debug('Refreshed .env file', { path: uri.fsPath, stats: result.stats });
    } catch (err) {
      logger.error('Failed to refresh .env file', { path: uri.fsPath, error: String(err) });
    }
  }

  private handleDelete(uri: vscode.Uri): void {
    // File deleted - could clear from preview
    logger.info('.env file deleted', { path: uri.fsPath });
  }

  dispose(): void {
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
    this.watcher.dispose();
  }
}

// Need to import ParsedEntry for the refresh method
import { ParsedEntry } from '../core/types';