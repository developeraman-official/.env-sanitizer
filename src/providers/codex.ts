/**
 * OpenAI Codex provider adapter
 */

import * as vscode from 'vscode';
import { ProviderAdapter } from './base';

export class CodexAdapter extends ProviderAdapter {
  readonly id = 'codex';
  readonly name = 'OpenAI Codex';
  readonly version = '1.0.0';

  private disposable: vscode.Disposable | undefined;

  async activate(_context: vscode.ExtensionContext): Promise<void> {
    // Hook into Codex VS Code extension context API
    // Placeholder for actual Codex extension integration
    this.disposable = vscode.workspace.onDidChangeTextDocument(e => {
      if (this.isEnvFile(e.document.uri)) {
        // Trigger re-sanitization
      }
    });
  }

  async deactivate(): Promise<void> {
    this.disposable?.dispose();
  }

  handlesProvider(providerId: string): boolean {
    return providerId === 'codex' || providerId === 'openai-codex';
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
   * Context filter for Codex (if API available)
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