/**
 * Command implementations for VS Code extension
 */

import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { ParsedEntry, SanitizationStats } from '../core/types';
import { PreviewProvider } from './provider';
import { logger } from '../utils/logger';
import { ConfigManager } from './config';

export class CommandManager {
  private sanitizer: Sanitizer;
  private previewProvider: PreviewProvider;
  private configManager: ConfigManager;

  constructor(sanitizer: Sanitizer, previewProvider: PreviewProvider, configManager: ConfigManager) {
    this.sanitizer = sanitizer;
    this.previewProvider = previewProvider;
    this.configManager = configManager;
  }

  registerCommands(context: vscode.ExtensionContext): void {
    context.subscriptions.push(
      vscode.commands.registerCommand('envSanitizer.preview', () => this.preview()),
      vscode.commands.registerCommand('envSanitizer.audit', () => this.audit()),
      vscode.commands.registerCommand('envSanitizer.toggle', () => this.toggle()),
      vscode.commands.registerCommand('envSanitizer.refresh', () => this.refresh()),
      vscode.commands.registerCommand('envSanitizer.ciCheck', () => this.ciCheck())
    );
  }

  private async preview(): Promise<void> {
    const files = await this.findEnvFiles();
    if (files.size === 0) {
      vscode.window.showInformationMessage('No .env files found in workspace');
      return;
    }

    const results = new Map<string, { original: string; sanitized: string; stats: SanitizationStats }>();

    for (const [path, content] of files) {
      const result = this.sanitizer.sanitize(content);
      results.set(path, {
        original: content,
        sanitized: result.content,
        stats: result.stats
      });
    }

    // Show diff in editor
    await this.showDiff(results);
  }

  private async findEnvFiles(): Promise<Map<string, string>> {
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

  private async showDiff(results: Map<string, { sanitized: string; stats: SanitizationStats }>): Promise<void> {
    for (const [path, { sanitized, stats }] of results) {
      const doc = await vscode.workspace.openTextDocument({
        content: `# Sanitized: ${path}\n# Stats: ${JSON.stringify(stats)}\n\n${sanitized}`,
        language: 'dotenv'
      });
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
    }
  }

  private async audit(): Promise<void> {
  const files = await this.findEnvFiles();
  const findings: Array<{ file: string; key: string; type: string }> = [];

  for (const [path, content] of files) {
      const result = this.sanitizer.sanitize(content);
      for (const [key] of result.secretMap) {
        findings.push({
          file: path,
          key,
          type: 'secret'
        });
      }
  }

    if (findings.length === 0) {
      vscode.window.showInformationMessage('No secrets found in .env files');
      return;
    }

    // Show report
    const report = findings.map(f => `${f.file}: ${f.key} (${f.type})`).join('\n');
    const doc = await vscode.workspace.openTextDocument({
      content: `# Secret Audit Report\n\n${report}\n\nTotal findings: ${findings.length}`,
      language: 'markdown'
    });
    await vscode.window.showTextDocument(doc);
  }

  private async toggle(): Promise<void> {
    const current = this.configManager.getConfig().enabled;
    await this.configManager.set('enabled', !current);
    vscode.window.showInformationMessage(`Env Sanitizer ${!current ? 'enabled' : 'disabled'}`);
  }

  private async refresh(): Promise<void> {
    const files = await this.findEnvFiles();
    const results = new Map<string, ParsedEntry[]>();

    for (const [path, content] of files) {
      const result = this.sanitizer.sanitize(content);
      results.set(path, result.entries);
    }

    this.previewProvider.refresh(results);
    vscode.window.showInformationMessage('Sanitizer refreshed');
  }

  private async ciCheck(): Promise<void> {
    const files = await this.findEnvFiles();
    let hasSecrets = false;
    const issues: string[] = [];

    for (const [path, content] of files) {
      const result = this.sanitizer.sanitize(content);
      if (result.stats.sanitizedCount > 0) {
        hasSecrets = true;
        issues.push(`${path}: ${result.stats.sanitizedCount} secrets would be exposed`);
      }
    }

    if (hasSecrets) {
      const message = `CI Check FAILED: ${issues.join('; ')}`;
      vscode.window.showErrorMessage(message);
      throw new Error(message);
    } else {
      vscode.window.showInformationMessage('CI Check PASSED: No secrets would be exposed');
    }
  }
}