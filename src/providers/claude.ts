/**
 * Claude Code provider adapter
 * Intercepts context reads via VS Code extension API
 */

import * as vscode from 'vscode';
import { ProviderAdapter } from './base';

export class ClaudeAdapter extends ProviderAdapter {
  readonly id = 'claude';
  readonly name = 'Claude Code';
  readonly version = '1.0.0';

  private disposable: vscode.Disposable | undefined;

  async activate(_context: vscode.ExtensionContext): Promise<void> {
    // Try to hook into Claude Code's context provider
    // This is a placeholder - actual implementation depends on Claude Code's extension API
    this.disposable = vscode.workspace.onDidChangeTextDocument(e => {
      if (this.isEnvFile(e.document.uri)) {
        // Could trigger re-sanitization
      }
    });

    // Register context provider if Claude Code exposes one
    // vscode.extensions.getExtension('anthropic.claude-code')?.exports?.registerContextFilter?.(this.filterContext.bind(this));
  }

  async deactivate(): Promise<void> {
    this.disposable?.dispose();
  }

  handlesProvider(providerId: string): boolean {
    return providerId === 'claude' || providerId === 'claude-code';
  }

  async interceptRead(uri: vscode.Uri, content: string): Promise<string> {
    if (!this.isEnvFile(uri)) {
      return content;
    }
    return this.sanitizeContent(content);
  }

  private isEnvFile(uri: vscode.Uri): boolean {
    return uri.fsPath.endsWith('.env') ||
           uri.fsPath.includes('.env.') ||
           /\.env\.\w+$/.test(uri.fsPath);
  }

  /**
   * Context filter for Claude Code (if API available)
   */
  async filterContext(files: Map<string, string>): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    for (const [path, content] of files) {
      if (this.isEnvFile(vscode.Uri.file(path))) {
        result.set(path, this.sanitizeContent(content));
      } else {
        result.set(path, content);
      }
    }
    return result;
  }
}